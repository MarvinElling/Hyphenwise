// Hyphenwise – Liang-Trennmuster und TeX-Ausnahmen.
// Läuft unverändert in Node (Tests) und im Browser (Seitenleiste des Add-ons).
(function (root) {
  "use strict";

  // Grenzen pro Wort und Absatz, nicht pro Dokument. Sehr lange Zeichenfolgen aus
  // Importen (z. B. Binärdaten) sind keine verlässlichen Trennkandidaten.
  const MAX_WORD = 256;
  const MAX_PARAGRAPH = 65536;

  /**
   * Baut einen Trenner aus einer Musterliste im TeX-Format ("ab3a .ab5erk ...").
   * @param {string} patternText  Muster, durch Leerraum getrennt
   * @param {{leftMin?: number, rightMin?: number, minWordLength?: number, alphabet?: string, exceptions?: string[]}} [options]
   */
  function createHyphenator(patternText, options) {
    const opts = Object.assign({ leftMin: 2, rightMin: 2, minWordLength: 6, alphabet: "" }, options);
    const table = new Map();
    let maxLen = 0;
    const alphabet = new Set(opts.alphabet);
    for (const pattern of patternText.split(/\s+/)) {
      if (!pattern) continue;
      const letters = pattern.replace(/\d/g, "");
      const values = new Array(letters.length + 1).fill(0);
      let pos = 0;
      for (const ch of pattern) {
        if (ch >= "0" && ch <= "9") values[pos] = Number(ch);
        else pos += 1;
      }
      table.set(letters, values);
      if (letters.length > maxLen) maxLen = letters.length;
      if (!opts.alphabet) for (const ch of letters) if (ch !== ".") alphabet.add(ch);
    }

    const exceptions = new Map();
    for (const entry of opts.exceptions || []) {
      const positions = [];
      let word = "";
      for (const c of entry) {
        if (c === "-") positions.push(word.length);
        else word += c;
      }
      exceptions.set(word, positions); // Auch [] sperrt alle Muster für dieses Wort.
    }

    /**
     * Trennstellen eines Wortes: Positionen p, an denen zwischen word[p-1] und word[p] getrennt werden darf.
     * @param {string} word
     * @returns {number[]}
     */
    function breaks(word) {
      // Die Pakete kennen nur einzelne lateinische Buchstaben im BMP.
      // Bei NFD die UTF-16-Grenzen im Original merken, nie den Dokumenttext ändern.
      if (word.length > MAX_WORD) return [];
      let lower = word.toLowerCase(), offsets;
      if (lower.length !== word.length) return [];
      if (/\p{M}/u.test(word)) {
        lower = "";
        offsets = [0];
        for (const m of word.matchAll(/\p{L}\p{M}*/gu)) {
          if (m.index !== offsets.at(-1)) return [];
          const c = m[0].normalize("NFC").toLowerCase();
          if (c.length !== 1) return [];
          lower += c;
          offsets.push(m.index + m[0].length);
        }
        if (offsets.at(-1) !== word.length) return [];
      }
      if (lower.length < opts.minWordLength) return [];
      for (const ch of lower) if (!alphabet.has(ch)) return [];
      const original = p => offsets ? offsets[p] : p;
      if (exceptions.has(lower)) return exceptions.get(lower)
        .filter(p => p >= opts.leftMin && p <= lower.length - opts.rightMin).map(original);
      const w = "." + lower + ".";
      const points = new Array(w.length + 1).fill(0);
      for (let i = 0; i < w.length; i++) {
        for (let j = i + 1; j <= Math.min(w.length, i + maxLen); j++) {
          const values = table.get(w.slice(i, j));
          if (!values) continue;
          for (let k = 0; k < values.length; k++) {
            if (values[k] > points[i + k]) points[i + k] = values[k];
          }
        }
      }
      const result = [];
      for (let p = opts.leftMin; p <= lower.length - opts.rightMin; p++) {
        if (points[p + 1] % 2 === 1) result.push(original(p));
      }
      return result;
    }

    /** @param {string} word @param {string} mark */
    function hyphenate(word, mark) {
      const b = breaks(word);
      let out = "";
      let last = 0;
      for (const p of b) {
        out += word.slice(last, p) + mark;
        last = p;
      }
      return out + word.slice(last);
    }

    return { breaks, hyphenate, options: opts };
  }

  const LEADING = /^[„“”"‚‘’'»«(\[{<¿¡]+/;
  const TRAILING = new Set(".,;:!?„“”\"‚‘’'»«)]}>…");
  const WORD = /^-?\p{L}[\p{L}\p{M}]*(?:-\p{L}[\p{L}\p{M}]*)*-?$/u;
  const INNER_CAPITAL = /[\p{L}\p{M}]\p{Lu}/u; // Abkürzungen („EUDAMED“) und Namen („BioNTech“)
  // In Wörtern mit eigenem Bindestrich werden nur Teile ab dieser Länge getrennt. Kürzere lassen kaum Lücken
  // und sind oft englisch („Change-Control“).
  const LONG_PART = 10;
  const BESIDE_HYPHEN = 3; // so viele Buchstaben bleiben neben dem eigenen Strich stehen (nicht „Kfz-Zu-“)

  /**
   * Findet trennbare Wörter in einem Absatztext. Übersprungen werden Wörter mit Ziffern, schon vorhandenem
   * weichen Trennstrich oder anderen Zeichen als Buchstaben und Bindestrichen (Adressen, Formeln). In einem
   * Wort mit Bindestrich werden lange Teile wie eigene Wörter getrennt. Wörter und Teile mit Großbuchstaben
   * nach dem ersten Buchstaben bleiben ganz.
   * @param {string} text
   * @param {{breaks: (w: string) => number[], protects?: (token: string) => boolean}} hyphenator
   * @returns {{start: number, word: string, breaks: number[]}[]}  breaks absolut im Absatztext
   */
  function findBreaks(text, hyphenator) {
    if (text.length > MAX_PARAGRAPH) return [];
    if (hyphenator.forText && /\s/u.test(text)) hyphenator = hyphenator.forText(text);
    const out = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      let token = m[0];
      let start = m.index;
      if (token.length > 1024 || token.includes("\u00AD")) continue;
      const lead = token.match(LEADING);
      if (lead) {
        token = token.slice(lead[0].length);
        start += lead[0].length;
      }
      // Rückwärts genau einmal prüfen. Eine Suche nach einem Suffix mit [.…]+$
      // vergleicht dieselbe lange Punktfolge vor einer Ziffer immer wieder.
      let end = token.length;
      while (end && TRAILING.has(token[end - 1])) end--;
      if (end < token.length) token = token.slice(0, end);
      if (!WORD.test(token) || hyphenator.protects?.(token) || hyphenator.isName?.(token, text, start)) continue;
      const hyphenated = token.includes("-");
      for (const part of token.matchAll(/[\p{L}\p{M}]+/gu)) {
        const word = part[0], from = part.index, at = start + from;
        if (word.length > MAX_WORD || INNER_CAPITAL.test(word) || (hyphenated && word.normalize("NFC").length < LONG_PART)) continue;
        if (hyphenated && hyphenator.isName?.(word,text,start+from)) continue;
        const b = hyphenator.breaks(word).filter(p => !hyphenated ||
          ((token[from - 1] !== "-" || word.slice(0, p).normalize("NFC").length >= BESIDE_HYPHEN) &&
          (token[from + word.length] !== "-" || word.slice(p).normalize("NFC").length >= BESIDE_HYPHEN)));
        if (b.length) {
          const item = { start: at, word, breaks: b.map((p) => at + p) };
          const joint = hyphenator.boundary?.(word);
          if (b.includes(joint)) item.boundary = at + joint;
          out.push(item);
        }
      }
    }
    return out;
  }

  const api = { createHyphenator, findBreaks };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
