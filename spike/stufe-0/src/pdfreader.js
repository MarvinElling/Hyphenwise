// Hyphenwise Stufe 0 – kleiner Leser für die PDF-Dateien, die Google Docs exportiert.
// Liefert je Seite die Textzeilen mit der Lage jedes Zeichens. Was er nicht versteht, lässt er aus
// (eine Seite mit unbekanntem Inhalt liefert keine Zeilen), statt zu raten.
(function (root) {
  "use strict";

  // ---------- Grundbausteine ----------

  const WS = new Set([0, 9, 10, 12, 13, 32]);
  const DELIM = new Set("()<>[]{}/%".split("").map((c) => c.charCodeAt(0)));

  /** Zerlegt PDF-Syntax (Objekte oder Inhaltsströme) in Tokens. s ist ein latin1-String. */
  function* tokenize(s, start, end) {
    let i = start || 0;
    const n = end === undefined ? s.length : end;
    while (i < n) {
      const c = s.charCodeAt(i);
      if (WS.has(c)) { i++; continue; }
      if (c === 37) { while (i < n && s[i] !== "\n" && s[i] !== "\r") i++; continue; } // %
      if (c === 47) { // /Name
        let j = i + 1;
        while (j < n && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
        const raw = s.slice(i + 1, j).replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
        yield { t: "name", v: raw, end: j };
        i = j; continue;
      }
      if (c === 40) { // (literal string)
        let depth = 1, j = i + 1, out = "";
        while (j < n && depth > 0) {
          const ch = s[j];
          if (ch === "\\") {
            const nx = s[j + 1];
            const map = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" };
            if (nx in map) { out += map[nx]; j += 2; continue; }
            if (/[0-7]/.test(nx)) { const m = s.slice(j + 1, j + 4).match(/^[0-7]{1,3}/)[0]; out += String.fromCharCode(parseInt(m, 8)); j += 1 + m.length; continue; }
            if (nx === "\r" || nx === "\n") { j += nx === "\r" && s[j + 2] === "\n" ? 3 : 2; continue; }
            j += 1; continue;
          }
          if (ch === "(") depth++;
          if (ch === ")") { depth--; if (depth === 0) break; }
          out += ch; j++;
        }
        yield { t: "str", v: out, end: j + 1 };
        i = j + 1; continue;
      }
      if (c === 60) { // < or <<
        if (s[i + 1] === "<") { yield { t: "<<", end: i + 2 }; i += 2; continue; }
        const j = s.indexOf(">", i);
        let hex = s.slice(i + 1, j).replace(/\s+/g, "");
        if (hex.length % 2) hex += "0";
        let out = "";
        for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
        yield { t: "str", v: out, hex: true, end: j + 1 };
        i = j + 1; continue;
      }
      if (c === 62 && s[i + 1] === ">") { yield { t: ">>", end: i + 2 }; i += 2; continue; }
      if (c === 91) { yield { t: "[", end: i + 1 }; i++; continue; }
      if (c === 93) { yield { t: "]", end: i + 1 }; i++; continue; }
      if (c === 123 || c === 125) { i++; continue; }
      let j = i;
      while (j < n && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
      const word = s.slice(i, j);
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) yield { t: "num", v: parseFloat(word), end: j };
      else yield { t: "op", v: word, end: j };
      i = j;
    }
  }

  /** Liest ein PDF-Objekt (Dict, Array, Zahl, Name, String, Referenz) ab Token-Iterator. */
  function parseObject(it, first) {
    const tok = first || it.next().value;
    if (!tok) return undefined;
    if (tok.t === "<<") {
      const dict = {};
      for (;;) {
        const k = it.next().value;
        if (!k || k.t === ">>") return dict;
        if (k.t !== "name") throw new Error("PDF: Schlüssel erwartet");
        dict[k.v] = parseObject(it);
      }
    }
    if (tok.t === "[") {
      const arr = [];
      for (;;) {
        const x = it.next().value;
        if (!x || x.t === "]") return arr;
        arr.push(parseObject(it, x));
      }
    }
    if (tok.t === "num") return tok.v;
    if (tok.t === "name") return { name: tok.v };
    if (tok.t === "str") return { str: tok.v };
    if (tok.t === "op") {
      if (tok.v === "R") return { ref: true };
      if (tok.v === "true") return true;
      if (tok.v === "false") return false;
      if (tok.v === "null") return null;
    }
    return { op: tok.v };
  }

  /** Wie parseObject, erkennt aber "12 0 R" als Referenz. */
  function parseValue(s, start, end) {
    const toks = [...tokenize(s, start, end)];
    // Referenzen zusammenziehen: num num R -> {ref: num}
    const merged = [];
    for (let k = 0; k < toks.length; k++) {
      if (toks[k].t === "num" && toks[k + 1] && toks[k + 1].t === "num" && toks[k + 2] && toks[k + 2].t === "op" && toks[k + 2].v === "R") {
        merged.push({ t: "ref", v: toks[k].v });
        k += 2;
      } else merged.push(toks[k]);
    }
    let p = 0;
    function read() {
      const tok = merged[p++];
      if (!tok) return undefined;
      if (tok.t === "ref") return { ref: tok.v };
      if (tok.t === "<<") {
        const dict = {};
        while (merged[p] && merged[p].t !== ">>") {
          const k = merged[p++];
          dict[k.v] = read();
        }
        p++;
        return dict;
      }
      if (tok.t === "[") {
        const arr = [];
        while (merged[p] && merged[p].t !== "]") arr.push(read());
        p++;
        return arr;
      }
      if (tok.t === "num") return tok.v;
      if (tok.t === "name") return { name: tok.v };
      if (tok.t === "str") return { str: tok.v };
      return { op: tok.v };
    }
    return read();
  }

  function bytesToLatin1(bytes) {
    let out = "";
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) out += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return out;
  }

  function utf16be(raw) {
    let out = "";
    let k = raw.length >= 2 && raw.charCodeAt(0) === 0xfe && raw.charCodeAt(1) === 0xff ? 2 : 0;
    for (; k + 1 < raw.length; k += 2) out += String.fromCharCode((raw.charCodeAt(k) << 8) | raw.charCodeAt(k + 1));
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

  function indexObjects(s) {
    if (/\/ObjStm\b/.test(s)) throw new Error("PDF: Objektströme werden im Spike nicht unterstützt");
    const objs = new Map();
    const re = /(\d+)\s+0\s+obj\b/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      const start = m.index + m[0].length;
      const end = s.indexOf("endobj", start);
      objs.set(Number(m[1]), { start, end });
      re.lastIndex = end;
    }
    return objs;
  }

  function createDoc(bytes) {
    const s = bytesToLatin1(bytes);
    const objs = indexObjects(s);
    const cache = new Map();
    function get(num) {
      if (cache.has(num)) return cache.get(num);
      const o = objs.get(num);
      if (!o) return undefined;
      const streamAt = s.indexOf("stream", o.start);
      const hasStream = streamAt !== -1 && streamAt < o.end && /^\s*>>\s*$/.test(s.slice(o.start, streamAt).replace(/[\s\S]*>>/, ">>"));
      const val = parseValue(s, o.start, hasStream ? streamAt : o.end);
      if (hasStream && val && typeof val === "object") {
        let dataStart = streamAt + 6;
        if (s[dataStart] === "\r") dataStart++;
        if (s[dataStart] === "\n") dataStart++;
        let len = val.Length;
        if (len && len.ref !== undefined) len = get(len.ref);
        let dataEnd = typeof len === "number" ? dataStart + len : s.lastIndexOf("endstream", o.end);
        val.__stream = bytes.subarray(dataStart, dataEnd);
      }
      cache.set(num, val);
      return val;
    }
    function deref(v) { return v && v.ref !== undefined ? get(v.ref) : v; }
    function catalog() {
      const tr = s.match(/trailer\s*<<[\s\S]*?\/Root\s+(\d+)\s+0\s+R/);
      if (tr) return get(Number(tr[1]));
      for (const num of objs.keys()) { const v = get(num); if (v && v.Type && v.Type.name === "Catalog") return v; }
      throw new Error("PDF: kein Katalog");
    }
    return { get, deref, catalog };
  }

  function pageList(doc) {
    const out = [];
    function walk(node, inherited) {
      node = doc.deref(node);
      const inh = Object.assign({}, inherited);
      for (const key of ["Resources", "MediaBox"]) if (node[key]) inh[key] = node[key];
      if (node.Type && node.Type.name === "Pages") for (const kid of node.Kids) walk(kid, inh);
      else out.push(Object.assign({}, inh, node));
    }
    walk(doc.catalog().Pages, {});
    return out;
  }

  function parseCMap(text) {
    const map = new Map();
    let codeBytes = 2;
    const cs = text.match(/begincodespacerange\s*<([0-9A-Fa-f]+)>/);
    if (cs) codeBytes = cs[1].length / 2;
    const hexToStr = (h) => { let o = ""; for (let k = 0; k < h.length; k += 4) o += String.fromCharCode(parseInt(h.slice(k, k + 4), 16)); return o; };
    for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]*)>/g)) map.set(parseInt(m[1], 16), hexToStr(m[2]));
    }
    for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(<[0-9A-Fa-f]+>|\[[^\]]*\])/g)) {
        const lo = parseInt(m[1], 16), hi = parseInt(m[2], 16);
        if (m[3][0] === "[") {
          const items = [...m[3].matchAll(/<([0-9A-Fa-f]+)>/g)].map((x) => hexToStr(x[1]));
          for (let c = lo; c <= hi; c++) map.set(c, items[c - lo]);
        } else {
          const base = m[3].slice(1, -1);
          const last = parseInt(base.slice(-4), 16);
          for (let c = lo; c <= hi; c++) map.set(c, hexToStr(base.slice(0, -4)) + String.fromCharCode(last + (c - lo)));
        }
      }
    }
    return { map, codeBytes };
  }

  async function loadFont(doc, ref, inflate) {
    const f = doc.deref(ref);
    const font = { name: f.BaseFont ? f.BaseFont.name : "?", widths: new Map(), dw: 1000, codeBytes: 1, toUnicode: null };
    if (f.ToUnicode) {
      const tu = doc.deref(f.ToUnicode);
      const raw = await streamData(tu, inflate);
      const cm = parseCMap(bytesToLatin1(raw));
      font.toUnicode = cm.map;
      font.codeBytes = cm.codeBytes;
    }
    if (f.Subtype && f.Subtype.name === "Type0") {
      font.codeBytes = 2;
      const cid = doc.deref(doc.deref(f.DescendantFonts)[0]);
      if (typeof cid.DW === "number") font.dw = cid.DW;
      const W = doc.deref(cid.W) || [];
      for (let k = 0; k < W.length;) {
        const first = W[k];
        if (Array.isArray(W[k + 1])) { W[k + 1].forEach((w, d) => font.widths.set(first + d, w)); k += 2; }
        else { for (let c = first; c <= W[k + 1]; c++) font.widths.set(c, W[k + 2]); k += 3; }
      }
    } else if (Array.isArray(f.Widths)) {
      const fc = f.FirstChar || 0;
      f.Widths.forEach((w, d) => font.widths.set(fc + d, w));
    }
    return font;
  }

  async function streamData(obj, inflate) {
    let data = obj.__stream;
    const filter = obj.Filter;
    const filters = Array.isArray(filter) ? filter : filter ? [filter] : [];
    for (const fl of filters) {
      if (fl.name !== "FlateDecode") throw new Error("PDF: Filter " + fl.name + " nicht unterstützt");
      data = await inflate(data);
    }
    return data;
  }

  // ---------- Inhaltsstrom ausführen ----------

  async function readPage(doc, page, inflate, fontCache) {
    const res = doc.deref(page.Resources) || {};
    const fontDict = doc.deref(res.Font) || {};
    const fonts = {};
    for (const key of Object.keys(fontDict)) {
      const ref = fontDict[key];
      const id = ref.ref !== undefined ? ref.ref : key;
      if (!fontCache.has(id)) fontCache.set(id, await loadFont(doc, ref, inflate));
      fonts[key] = fontCache.get(id);
    }
    const contents = doc.deref(page.Contents);
    const parts = Array.isArray(contents) ? contents.map((c) => doc.deref(c)) : [contents];
    let text = "";
    for (const part of parts) text += bytesToLatin1(await streamData(part, inflate)) + "\n";

    const mb = doc.deref(page.MediaBox) || [0, 0, 612, 792];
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
      const font = ts.font;
      if (!font) { unsupported = "Text ohne Schrift"; return; }
      const step = font.codeBytes;
      for (let k = 0; k + step - 1 < raw.length; k += step) {
        let code = 0;
        for (let b = 0; b < step; b++) code = (code << 8) | raw.charCodeAt(k + b);
        const w0 = font.widths.has(code) ? font.widths.get(code) : font.dw;
        const trm = mul([ts.size * ts.scale, 0, 0, ts.size, 0, ts.rise], mul(tm, gs.ctm));
        const x = trm[4], y = pageHeight - trm[5];
        let ch = font.toUnicode ? font.toUnicode.get(code) : String.fromCharCode(code);
        if (ch === undefined) ch = "�";
        const span = [...mc].reverse().find((m) => m.actual !== null);
        let actual = false;
        if (span) {
          actual = true;
          if (span.used) ch = ""; else { ch = span.actual; span.used = true; }
        }
        const tx = ((w0 / 1000) * ts.size + ts.charSpacing + (step === 1 && code === 32 ? ts.wordSpacing : 0)) * ts.scale;
        const scaleX = Math.hypot(trm[0], trm[1]) / (ts.size * ts.scale || 1);
        const owner = mc.find((m) => m.mcid !== undefined);
        glyphs.push({ ch, x, y, adv: tx * scaleX, w0, size: ts.size * Math.hypot(trm[2], trm[3]) / (ts.size || 1), font: font.name, actual, code, mcid: owner ? owner.mcid : undefined });
        tm = mul([1, 0, 0, 1, tx, 0], tm);
      }
    }

    const it = tokenize(text);
    for (let tok = it.next(); !tok.done; tok = it.next()) {
      const t = tok.value;
      if (t.t !== "op") {
        if (t.t === "[" || t.t === "<<") operands.push(parseObject(it, t));
        else operands.push(t.t === "num" ? t.v : t.t === "name" ? { name: t.v } : { str: t.v });
        continue;
      }
      const op = t.v;
      const a = operands.splice(0);
      switch (op) {
        case "q": stack.push(gs); gs = { ctm: gs.ctm.slice() }; break;
        case "Q": gs = stack.pop() || gs; break;
        case "cm": gs.ctm = mul(a, gs.ctm); break;
        case "BT": tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); ts = ts || { font: null, size: 0, scale: 1, charSpacing: 0, wordSpacing: 0, leading: 0, rise: 0 }; break;
        case "ET": tm = null; break;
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
          let props = a[1];
          if (props && props.name) { const pr = doc.deref(res.Properties) || {}; props = doc.deref(pr[props.name]); }
          const at = props && props.ActualText ? utf16be(props.ActualText.str) : null;
          mc.push({ actual: at, used: false, mcid: props && typeof props.MCID === "number" ? props.MCID : undefined });
          break;
        }
        case "BMC": mc.push({ actual: null, used: false }); break;
        case "EMC": mc.pop(); break;
        case "BI": unsupported = "Inline-Bild"; break;
        default: break; // Grafikoperatoren sind für Text ohne Belang
      }
      if (unsupported) break;
    }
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
   * @param {(data: Uint8Array) => Uint8Array|Promise<Uint8Array>} inflate  zlib-Entpacker
   */
  async function readDocsPdf(bytes, inflate) {
    const doc = createDoc(bytes);
    const fontCache = new Map();
    const pages = [];
    const list = pageList(doc);
    for (let p = 0; p < list.length; p++) {
      const page = await readPage(doc, list[p], inflate, fontCache);
      pages.push({ index: p, width: page.width, height: page.height, unsupported: page.unsupported, lines: groupLines(page.glyphs, p) });
    }
    const fonts = {};
    for (const f of fontCache.values()) fonts[f.name] = f;
    return { pages, lines: pages.flatMap((pg) => pg.lines), fonts };
  }

  const api = { readDocsPdf, parseCMap, tokenize };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwisePdf = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
