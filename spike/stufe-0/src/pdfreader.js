// Hyphenwise Stufe 0 – kleiner Leser für die PDF-Dateien, die Google Docs exportiert.
// Liefert je Seite die Textzeilen mit der Lage jedes Zeichens. Bei beschädigter Struktur oder
// überschrittenen Grenzen wird der gesamte Export verworfen, bevor ein Trennplan entstehen kann.
(function (root) {
  "use strict";

  // ---------- Grundbausteine ----------

  const WS = new Set([0, 9, 10, 12, 13, 32]);
  const DELIM = new Set("()<>[]{}/%".split("").map((c) => c.charCodeAt(0)));
  const MIB = 1024 * 1024;
  const MAX_DEPTH = 64;
  const MAX_STREAM = 16 * MIB;
  const refId = Symbol("ref");

  // Ein PDF darf auf denselben Strom oder dieselbe Tabelle mehrfach verweisen. Die Budgets
  // zählen deshalb die tatsächlich geleistete Arbeit aller Seiten und eingebetteten Schriften.
  function budget() {
    return {
      encoded: 64 * MIB, decoded: 64 * MIB, streams: 16384, objectTokens: 1500000, contentTokens: 8000000,
      mappings: 500000, glyphs: 1000000, chars: 2000000,
    };
  }

  function check(valid) {
    if (!valid) throw new Error("HW_PDF");
  }

  /** Zerlegt PDF-Syntax (Objekte oder Inhaltsströme) in Tokens. s ist ein latin1-String. */
  function* tokenize(s, start, end, remaining) {
    let i = start === undefined ? 0 : start;
    let tokens = 0;
    const n = end === undefined ? s.length : end;
    check(Number.isSafeInteger(i) && Number.isSafeInteger(n) && i >= 0 && i <= n && n <= s.length);
    while (i < n) {
      const c = s.charCodeAt(i);
      if (WS.has(c)) { i++; continue; }
      if (c === 37) { while (i < n && s[i] !== "\n" && s[i] !== "\r") i++; continue; } // %
      if (remaining) check(++tokens <= 1000000 && --remaining.contentTokens >= 0);
      if (c === 47) { // /Name
        let j = i + 1;
        while (j < n && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
        check(j - i <= 4096);
        const raw = s.slice(i + 1, j).replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
        yield { t: "name", v: raw, end: j };
        i = j; continue;
      }
      if (c === 40) { // (literal string)
        let depth = 1, j = i + 1, out = "";
        while (j < n && depth > 0) {
          check(j - i <= MIB && depth <= MAX_DEPTH);
          const ch = s[j];
          if (ch === "\\") {
            check(j + 1 < n);
            const nx = s[j + 1];
            const map = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" };
            if (nx in map) { out += map[nx]; j += 2; continue; }
            if (/[0-7]/.test(nx)) { const m = s.slice(j + 1, Math.min(n, j + 4)).match(/^[0-7]{1,3}/)[0]; out += String.fromCharCode(parseInt(m, 8)); j += 1 + m.length; continue; }
            if (nx === "\r" || nx === "\n") { j += nx === "\r" && s[j + 2] === "\n" ? 3 : 2; continue; }
            j += 1; continue;
          }
          if (ch === "(") depth++;
          if (ch === ")") { depth--; if (depth === 0) break; }
          out += ch; j++;
        }
        check(depth === 0);
        yield { t: "str", v: out, end: j + 1 };
        i = j + 1; continue;
      }
      if (c === 60) { // < or <<
        if (i + 1 < n && s[i + 1] === "<") { yield { t: "<<", end: i + 2 }; i += 2; continue; }
        const j = s.indexOf(">", i);
        check(j > i && j < n && j - i <= 2 * MIB);
        let hex = s.slice(i + 1, j).replace(/[\x00\t\n\f\r ]+/g, "");
        check(!/[^0-9a-f]/i.test(hex));
        if (hex.length % 2) hex += "0";
        let out = "";
        for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
        yield { t: "str", v: out, hex: true, end: j + 1 };
        i = j + 1; continue;
      }
      if (c === 62 && i + 1 < n && s[i + 1] === ">") { yield { t: ">>", end: i + 2 }; i += 2; continue; }
      if (c === 91) { yield { t: "[", end: i + 1 }; i++; continue; }
      if (c === 93) { yield { t: "]", end: i + 1 }; i++; continue; }
      let j = i;
      while (j < n && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
      check(j > i && j - i <= 256);
      const word = s.slice(i, j);
      if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(word)) yield { t: "num", v: Number(word), end: j };
      else yield { t: "op", v: word, end: j };
      i = j;
    }
  }

  /** Liest ein PDF-Objekt (Dict, Array, Zahl, Name, String, Referenz) ab Token-Iterator. */
  function parseObject(it, first, depth = 0) {
    const tok = first || it.next().value;
    check(tok && depth <= MAX_DEPTH);
    if (tok.t === "<<") {
      const dict = Object.create(null);
      for (;;) {
        const k = it.next().value;
        if (k && k.t === ">>") return dict;
        check(k && k.t === "name" && !(k.v in dict));
        dict[k.v] = parseObject(it, undefined, depth + 1);
      }
    }
    if (tok.t === "[") {
      const arr = [];
      for (;;) {
        const x = it.next().value;
        check(x && arr.length <= 100000);
        if (x.t === "]") return arr;
        arr.push(parseObject(it, x, depth + 1));
      }
    }
    if (tok.t === "num") return tok.v;
    if (tok.t === "ref") return { [refId]: tok.v };
    if (tok.t === "name") return { name: tok.v };
    if (tok.t === "str") return { str: tok.v };
    if (tok.t === "op") {
      if (tok.v === "true") return true;
      if (tok.v === "false") return false;
      if (tok.v === "null") return null;
    }
    throw new Error("HW_PDF");
  }

  /** Wie parseObject, erkennt aber "12 0 R" als Referenz. */
  function parseValue(s, start, end, remaining) {
    const merged = [];
    for (const tok of tokenize(s, start, end)) {
      check(--remaining.objectTokens >= 0 && merged.length < 200000);
      if (tok.t === "op" && tok.v === "R") {
        const generation = merged.pop(), id = merged.pop();
        check(generation && generation.t === "num" && generation.v === 0);
        check(id && id.t === "num" && Number.isSafeInteger(id.v) && id.v > 0);
        merged.push({ t: "ref", v: id.v });
      } else merged.push(tok);
    }
    const it = merged.values();
    const value = parseObject(it);
    check(it.next().done);
    return value;
  }

  function bytesToLatin1(bytes) {
    let out = "";
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) out += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return out;
  }

  /** Textangabe im PDF: mit Kennung FE FF in UTF-16, sonst ein Byte je Zeichen („fl“ bei Ligaturen). */
  function textString(raw) {
    if (!raw.startsWith("\u00FE\u00FF")) return raw;
    check(raw.length % 2 === 0);
    let out = "";
    for (let k = 2; k + 1 < raw.length; k += 2) out += String.fromCharCode((raw.charCodeAt(k) << 8) | raw.charCodeAt(k + 1));
    return out;
  }

  function mul(m, n) { // m × n, Matrizen als [a b c d e f]
    return [
      m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
      m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
      m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5],
    ];
  }

  // ---------- Dokumentstruktur ----------

  const streamBytes = Symbol("stream");
  function indexObjects(s, trailer, xref, size) {
    const objs = new Map();
    if (xref >= 0) {
      // Die von Docs erzeugte klassische xref-Tabelle liefert Bytepositionen. So bleiben
      // Zeichenfolgen wie „endobj“ im Dokumenttext und in Binärströmen normale Nutzdaten.
      const end = /^startxref\s+(\d{1,10})\s+%%EOF\s*$/.exec(s.slice(xref));
      check(end && Number.isSafeInteger(size) && size > 1 && size <= 100001);
      const at = Number(end[1]);
      const header = /^xref\s+0\s+(\d+)\s+/.exec(s.slice(at, trailer));
      check(header && Number(header[1]) === size);
      const entry = /(\d{10}) (\d{5}) ([fn])\s+/y;
      entry.lastIndex = at + header[0].length;
      const offsets = [];
      for (let id = 0; id < size; id++) {
        const m = entry.exec(s);
        check(m && entry.lastIndex <= trailer);
        if (m[3] === "f") continue;
        check(id > 0 && m[2] === "00000" && Number(m[1]) < at);
        offsets.push({ id, pos: Number(m[1]) });
      }
      check(entry.lastIndex === trailer);
      offsets.sort((a, b) => a.pos - b.pos);
      for (let k = 0; k < offsets.length; k++) {
        const { id, pos } = offsets[k];
        const obj = s.slice(pos, offsets[k + 1]?.pos ?? at);
        const head = /^(\d{1,10})\s+0\s+obj\b/.exec(obj);
        const endAt = obj.lastIndexOf("endobj");
        check(head && Number(head[1]) === id && endAt > head[0].length && /^\s*$/.test(obj.slice(endAt + 6)));
        objs.set(id, { start: pos + head[0].length, end: pos + endAt });
      }
      return objs;
    }

    // Kleine synthetische Beispiele ohne xref. Fehlende Abschlüsse dürfen den Suchindex
    // auch hier niemals rückwärts versetzen.
    check(size === undefined && !/\bxref\b/.test(s));
    const re = /\b(\d{1,10})\s+0\s+obj\b/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      const start = m.index + m[0].length;
      const end = s.indexOf("endobj", start);
      const id = Number(m[1]);
      check(end > start && id > 0 && !objs.has(id) && objs.size < 100000);
      objs.set(id, { start, end });
      re.lastIndex = end + 6;
    }
    return objs;
  }

  function createDoc(bytes) {
    check(bytes instanceof Uint8Array && bytes.length <= 32 * MIB);
    const remaining = budget();
    const s = bytesToLatin1(bytes);
    check(/^%PDF-\d\.\d\b/.test(s));
    const trailer = s.lastIndexOf("trailer"), xref = s.lastIndexOf("startxref");
    check(trailer >= 0 && (xref < 0 || xref > trailer));
    const info = parseValue(s, trailer + 7, xref < 0 ? s.length : xref, remaining);
    check(info && !info.Encrypt && !info.Prev && !info.XRefStm);
    const objs = indexObjects(s, trailer, xref, info.Size);
    const cache = new Map(), loading = new Set();
    function get(num, depth = 0) {
      if (cache.has(num)) return cache.get(num);
      const o = objs.get(num);
      check(o && depth <= MAX_DEPTH && !loading.has(num));
      loading.add(num);
      const stream = />>[\x00\t\n\f\r ]*stream(?:\r\n|\n|\r)/.exec(s.slice(o.start, o.end));
      const val = parseValue(s, o.start, stream ? o.start + stream.index + 2 : o.end, remaining);
      if (stream) {
        const dataStart = o.start + stream.index + stream[0].length;
        let len = val.Length;
        if (len && len[refId] !== undefined) len = get(len[refId], depth + 1);
        check(Number.isSafeInteger(len) && len >= 0 && len <= o.end - dataStart);
        const dataEnd = dataStart + len;
        check(/^[\r\n]*endstream\s*$/.test(s.slice(dataEnd, o.end)));
        val[streamBytes] = bytes.subarray(dataStart, dataEnd);
      }
      cache.set(num, val);
      loading.delete(num);
      return val;
    }
    function deref(v) { return v && v[refId] !== undefined ? get(v[refId]) : v; }
    function catalog() {
      const root = deref(info.Root);
      check(root && root.Type && root.Type.name === "Catalog");
      return root;
    }
    return { deref, catalog, remaining };
  }

  function pageList(doc) {
    const out = [];
    const visited = new Set();
    function walk(node, inherited, depth = 0) {
      node = doc.deref(node);
      check(node && node.Type && depth <= MAX_DEPTH && !visited.has(node));
      visited.add(node);
      const inh = Object.assign(Object.create(null), inherited);
      for (const key of ["Resources", "MediaBox"]) if (node[key]) inh[key] = node[key];
      if (node.Type.name === "Pages") {
        const before = out.length, kids = doc.deref(node.Kids);
        check(Array.isArray(kids) && kids.length > 0 && kids.length <= 1000);
        for (const kid of kids) walk(kid, inh, depth + 1);
        check(doc.deref(node.Count) === out.length - before);
      } else {
        check(node.Type.name === "Page" && out.length < 1000);
        out.push(Object.assign(inh, node));
      }
    }
    walk(doc.catalog().Pages, {});
    return out;
  }

  // Docs verwendet ein oder zwei Bytes pro Quellcode. Die Bereiche müssen vor dem
  // Durchlaufen geprüft sein, auch wenn ein einzelnes Token Milliarden Codes angibt.
  function parseCMap(text, remaining = budget()) {
    check(text.length <= MAX_STREAM);
    const map = new Map();
    const it = tokenize(text, 0, text.length, remaining);
    let codeBytes = 0;
    function code(token) {
      check(token && token.hex && (token.v.length === 1 || token.v.length === 2));
      if (!codeBytes) codeBytes = token.v.length;
      check(token.v.length === codeBytes);
      return codeBytes === 1 ? token.v.charCodeAt(0) : token.v.charCodeAt(0) * 256 + token.v.charCodeAt(1);
    }
    function unicode(token) {
      check(token && token.hex && token.v.length % 2 === 0 && token.v.length <= 256);
      let out = "";
      for (let i = 0; i < token.v.length; i += 2) out += String.fromCharCode(token.v.charCodeAt(i) * 256 + token.v.charCodeAt(i + 1));
      return out;
    }
    function put(id, value) {
      check(!map.has(id));
      map.set(id, value);
    }
    // Ein Durchlauf mit dem Tokenizer vermeidet wiederholte Volltextsuchen bei einem
    // fehlenden Blockende. Kommentare und Zeilenumbrüche bleiben erlaubt.
    let expected;
    for (const tok of it) {
      if (tok.t !== "op" || !["begincodespacerange", "beginbfchar", "beginbfrange"].includes(tok.v)) {
        expected = tok.t === "num" ? tok.v : undefined;
        continue;
      }
      const end = "end" + tok.v.slice(5);
      let count = 0;
      for (;;) {
        const first = it.next().value;
        if (first && first.t === "op" && first.v === end) break;
        const lo = code(first);
        const hi = tok.v === "beginbfchar" ? lo : code(it.next().value);
        check(hi >= lo && ++count <= 65536);
        if (tok.v === "begincodespacerange") continue;
        check((remaining.mappings -= hi - lo + 1) >= 0);
        const dst = it.next().value;
        if (dst && dst.t === "[" && tok.v === "beginbfrange") {
          for (let c = lo; c <= hi; c++) put(c, unicode(it.next().value));
          check(it.next().value?.t === "]");
        } else {
          const base = unicode(dst);
          if (lo === hi) put(lo, base);
          else {
            const last = base.charCodeAt(base.length - 1), prefix = base.slice(0, -1);
            check(last + hi - lo <= 65535);
            for (let c = lo; c <= hi; c++) put(c, prefix + String.fromCharCode(last + c - lo));
          }
        }
      }
      check(expected === undefined || count === expected);
      expected = undefined;
    }
    check(codeBytes > 0);
    return { map, codeBytes };
  }

  async function loadFont(doc, ref, inflate) {
    const f = doc.deref(ref);
    check(f && f.Type && f.Type.name === "Font");
    const font = { name: f.BaseFont ? f.BaseFont.name : "?", widths: new Map(), dw: 1000, codeBytes: 1, toUnicode: null };
    function widths(first, last, value) {
      check(Number.isSafeInteger(first) && Number.isSafeInteger(last) && first >= 0 && first <= last && last <= 65535);
      check((doc.remaining.mappings -= last - first + 1) >= 0);
      for (let c = first; c <= last; c++) {
        const width = Array.isArray(value) ? value[c - first] : value;
        check(Number.isFinite(width));
        font.widths.set(c, width);
      }
    }
    if (f.ToUnicode) {
      const tu = doc.deref(f.ToUnicode);
      const raw = await streamData(tu, inflate, doc.remaining);
      const cm = parseCMap(bytesToLatin1(raw), doc.remaining);
      font.toUnicode = cm.map;
      font.codeBytes = cm.codeBytes;
    }
    if (f.Subtype && f.Subtype.name === "Type0") {
      check(!font.toUnicode || font.codeBytes === 2);
      font.codeBytes = 2;
      const cid = doc.deref(doc.deref(f.DescendantFonts)[0]);
      if (typeof cid.DW === "number") font.dw = cid.DW;
      const W = doc.deref(cid.W) || [];
      check(Array.isArray(W));
      for (let k = 0; k < W.length;) {
        const first = W[k], next = W[k + 1];
        if (Array.isArray(next)) { widths(first, first + next.length - 1, next); k += 2; }
        else { widths(first, next, W[k + 2]); k += 3; }
      }
    } else if (f.Widths) {
      const fc = f.FirstChar || 0;
      const values = doc.deref(f.Widths);
      check(Array.isArray(values));
      widths(fc, fc + values.length - 1, values);
    }
    return font;
  }

  async function streamData(obj, inflate, remaining) {
    check(obj && obj[streamBytes] && --remaining.streams >= 0);
    let data = obj[streamBytes];
    check((remaining.encoded -= data.length) >= 0);
    const filter = obj.Filter;
    const filters = Array.isArray(filter) ? filter : filter ? [filter] : [];
    check(filters.length <= 4);
    if (!filters.length) {
      check(data.length <= MAX_STREAM && (remaining.decoded -= data.length) >= 0);
    }
    for (const fl of filters) {
      const maxOutputLength = Math.min(MAX_STREAM, remaining.decoded);
      check(fl && fl.name === "FlateDecode" && maxOutputLength > 0);
      data = await inflate(data, { maxOutputLength });
      check(data instanceof Uint8Array && data.length <= maxOutputLength);
      remaining.decoded -= data.length;
    }
    return data;
  }

  // ---------- Inhaltsstrom ausführen ----------

  async function readPage(doc, page, inflate, fontCache) {
    const res = doc.deref(page.Resources) || {};
    const fontDict = doc.deref(res.Font) || {};
    const fonts = Object.create(null);
    const keys = Object.keys(fontDict);
    check(keys.length <= 1024);
    for (const key of keys) {
      const ref = fontDict[key];
      const font = doc.deref(ref);
      if (!fontCache.has(font)) {
        check(fontCache.size < 4096);
        fontCache.set(font, await loadFont(doc, ref, inflate));
      }
      fonts[key] = fontCache.get(font);
    }
    const contents = doc.deref(page.Contents);
    const parts = Array.isArray(contents) ? contents : contents === undefined ? [] : [contents];
    check(parts.length <= 1024);
    let text = "";
    for (const part of parts) {
      const raw = await streamData(doc.deref(part), inflate, doc.remaining);
      check(text.length + raw.length <= MAX_STREAM);
      text += bytesToLatin1(raw) + "\n";
    }

    const mb = doc.deref(page.MediaBox);
    check(Array.isArray(mb) && mb.length === 4 && mb.every(Number.isFinite) && mb[3] > mb[1] && mb[2] > mb[0]);
    const pageHeight = mb[3] - mb[1];
    const glyphs = [];
    const stack = [];
    let gs = { ctm: [1, 0, 0, 1, 0, 0] };
    let ts = null;
    let tm = null, tlm = null;
    const mc = []; // markierte Inhalte: {actual: string|null, used: boolean}
    const operands = [];
    let unsupported = null;

    function show(raw) {
      check(ts && tm && typeof raw === "string");
      const font = ts.font;
      if (!font) { unsupported = "Text ohne Schrift"; return; }
      const step = font.codeBytes;
      check(raw.length % step === 0 && (doc.remaining.glyphs -= raw.length / step) >= 0);
      const span = mc.slice().reverse().find((m) => m.actual !== null);
      const owner = mc.find((m) => m.mcid !== undefined);
      for (let k = 0; k + step - 1 < raw.length; k += step) {
        let code = 0;
        for (let b = 0; b < step; b++) code = (code << 8) | raw.charCodeAt(k + b);
        const w0 = font.widths.has(code) ? font.widths.get(code) : font.dw;
        const trm = mul([ts.size * ts.scale, 0, 0, ts.size, 0, ts.rise], mul(tm, gs.ctm));
        const x = trm[4], y = pageHeight - trm[5];
        let ch = font.toUnicode ? font.toUnicode.get(code) : String.fromCharCode(code);
        if (ch === undefined) ch = "�";
        let actual = false;
        if (span) {
          actual = true;
          if (span.used) ch = ""; else { ch = span.actual; span.used = true; }
        }
        const tx = ((w0 / 1000) * ts.size + ts.charSpacing + (step === 1 && code === 32 ? ts.wordSpacing : 0)) * ts.scale;
        const scaleX = Math.hypot(trm[0], trm[1]) / (ts.size * ts.scale || 1);
        const adv = tx * scaleX, size = ts.size * Math.hypot(trm[2], trm[3]) / (ts.size || 1);
        check(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(size) && Number.isFinite(adv));
        check((doc.remaining.chars -= ch.length) >= 0);
        glyphs.push({ ch, x, y, adv, w0, size, font: font.name, actual, code, mcid: owner ? owner.mcid : undefined });
        tm = mul([1, 0, 0, 1, tx, 0], tm);
      }
    }

    const it = tokenize(text, 0, text.length, doc.remaining);
    for (let tok = it.next(); !tok.done; tok = it.next()) {
      const t = tok.value;
      if (t.t !== "op") {
        check(operands.length < 4096);
        operands.push(parseObject(it, t));
        continue;
      }
      const op = t.v;
      const a = operands.splice(0);
      switch (op) {
        case "q": check(stack.length < MAX_DEPTH); stack.push(gs); gs = { ctm: gs.ctm.slice() }; break;
        case "Q": check(stack.length > 0); gs = stack.pop(); break;
        case "cm": gs.ctm = mul(a, gs.ctm); break;
        case "BT": check(!tm); tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); ts = ts || { font: null, size: 0, scale: 1, charSpacing: 0, wordSpacing: 0, leading: 0, rise: 0 }; break;
        case "ET": check(tm); tm = null; break;
        case "Tf": ts.font = fonts[a[0].name] || null; ts.size = a[1]; break;
        case "Tm": tm = a.slice(0, 6); tlm = tm.slice(); break;
        case "Td": tlm = mul([1, 0, 0, 1, a[0], a[1]], tlm); tm = tlm.slice(); break;
        case "TD": ts.leading = -a[1]; tlm = mul([1, 0, 0, 1, a[0], a[1]], tlm); tm = tlm.slice(); break;
        case "T*": tlm = mul([1, 0, 0, 1, 0, -ts.leading], tlm); tm = tlm.slice(); break;
        case "TL": ts.leading = a[0]; break;
        case "Tc": ts.charSpacing = a[0]; break;
        case "Tw": ts.wordSpacing = a[0]; break;
        case "Tz": ts.scale = a[0] / 100; break;
        case "Ts": ts.rise = a[0]; break;
        case "Tr": break;
        case "Tj": show(a[0].str); break;
        case "'": tlm = mul([1, 0, 0, 1, 0, -ts.leading], tlm); tm = tlm.slice(); show(a[0].str); break;
        case '"': ts.wordSpacing = a[0]; ts.charSpacing = a[1]; tlm = mul([1, 0, 0, 1, 0, -ts.leading], tlm); tm = tlm.slice(); show(a[2].str); break;
        case "TJ":
          for (const el of a[0]) {
            if (typeof el === "number") tm = mul([1, 0, 0, 1, (-el / 1000) * ts.size * ts.scale, 0], tm);
            else show(el.str);
          }
          break;
        case "BDC": {
          check(mc.length < MAX_DEPTH);
          let props = a[1];
          if (props && props.name) { const pr = doc.deref(res.Properties) || {}; props = doc.deref(pr[props.name]); }
          if (props && props.ActualText) check((doc.remaining.decoded -= props.ActualText.str.length) >= 0);
          const at = props && props.ActualText ? textString(props.ActualText.str) : null;
          mc.push({ actual: at, used: false, mcid: props && typeof props.MCID === "number" ? props.MCID : undefined });
          break;
        }
        case "BMC": check(mc.length < MAX_DEPTH); mc.push({ actual: null, used: false }); break;
        case "EMC": check(mc.length > 0); mc.pop(); break;
        case "BI": unsupported = "Inline-Bild"; break;
        default: break; // Grafikoperatoren sind für Text ohne Belang
      }
      if (unsupported) break;
    }
    check(unsupported || (!tm && !stack.length && !mc.length && !operands.length));
    return { glyphs: unsupported ? [] : glyphs, width: mb[2] - mb[0], height: pageHeight, unsupported };
  }

  /**
   * Gruppiert Zeichen in Zeilen. Neue Zeile, wenn ein neuer Absatz beginnt (markierter Inhalt mit
   * anderer MCID, etwa die nächste Tabellenzelle auf gleicher Höhe), wenn der Text nach links zurückläuft
   * oder wenn die Grundlinie springt. Hoch- und tiefgestellte Zeichen (Fußnotenzeichen) bleiben in der Zeile.
   */
  function groupLines(glyphs, pageIndex) {
    const lines = [];
    let cur = null;
    for (const g of glyphs) {
      const tol = Math.max(1, g.size * 0.3);
      let same = !!cur && g.mcid === cur.mcid;
      if (same) {
        const dy = Math.abs(g.y - cur.y);
        const forward = g.x >= cur.lastX - 1;
        same = forward && (dy <= tol || dy <= 0.6 * Math.max(g.size, cur.size));
      }
      if (!same) {
        cur = { page: pageIndex, y: g.y, items: [], lastX: g.x, mcid: g.mcid, size: g.size };
        lines.push(cur);
      }
      cur.items.push(g);
      cur.lastX = g.x;
    }
    for (const line of lines) {
      line.text = line.items.map((g) => g.ch).join("");
      line.x0 = line.items[0].x;
      const last = line.items[line.items.length - 1];
      line.x1 = last.x + last.adv;
      delete line.lastX;
      delete line.size;
    }
    return lines;
  }

  /**
   * Liest ein PDF aus Google Docs.
   * @param {Uint8Array} bytes
   * @param {(data: Uint8Array, options: {maxOutputLength: number}) => Uint8Array|Promise<Uint8Array>} inflate  zlib-Entpacker
   */
  async function readDocsPdf(bytes, inflate) {
    try {
      const doc = createDoc(bytes);
      const fontCache = new Map();
      const pages = [];
      const list = pageList(doc);
      for (let p = 0; p < list.length; p++) {
        const page = await readPage(doc, list[p], inflate, fontCache);
        pages.push({ index: p, width: page.width, height: page.height, unsupported: page.unsupported, lines: groupLines(page.glyphs, p) });
      }
      const fonts = Object.create(null);
      for (const f of fontCache.values()) fonts[f.name] = f;
      return { pages, lines: pages.flatMap((pg) => pg.lines), fonts };
    } catch {
      // Auch Decoderfehler dürfen keinen Dokumentinhalt oder externe Fehlermeldungen ausgeben.
      throw new Error("HW_PDF");
    }
  }

  const api = { readDocsPdf, parseCMap, tokenize };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwisePdf = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
