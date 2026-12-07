// Hyphenwise Stufe 0 – Wegwerf-Kern (Liang-Trennmuster).
// Läuft unverändert in Node (Tests) und im Browser (Seitenleiste des Add-ons).
(function (root) {
  "use strict";

  /**
   * Baut einen Trenner aus einer Musterliste im TeX-Format ("ab3a .ab5erk ...").
   * @param {string} patternText  Muster, durch Leerraum getrennt
   * @param {{leftMin?: number, rightMin?: number, minWordLength?: number, alphabet?: string}} [options]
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

    /**
     * Trennstellen eines Wortes: Positionen p, an denen zwischen word[p-1] und word[p] getrennt werden darf.
     * @param {string} word
     * @returns {number[]}
     */
    function breaks(word) {
      const lower = word.toLowerCase();
      if (lower.length !== word.length) return [];
      if (word.length < opts.minWordLength) return [];
      for (const ch of lower) if (!alphabet.has(ch)) return [];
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
      for (let p = opts.leftMin; p <= word.length - opts.rightMin; p++) {
        if (points[p + 1] % 2 === 1) result.push(p);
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
  const TRAILING = /[.,;:!?„“”"‚‘’'»«)\]}>…]+$/;
  const LETTERS = /^\p{L}+$/u;

  /**
   * Findet trennbare Wörter in einem Absatztext. Übersprungen werden Wörter mit Ziffern, Bindestrich,
   * schon vorhandenem weichen Trennstrich oder anderen Zeichen als Buchstaben (Adressen, Formeln).
   * @param {string} text
   * @param {{breaks: (w: string) => number[]}} hyphenator
   * @returns {{start: number, word: string, breaks: number[]}[]}  breaks absolut im Absatztext
   */
  function findBreaks(text, hyphenator) {
    const out = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      let token = m[0];
      let start = m.index;
      if (token.includes("\u00AD")) continue;
      const lead = token.match(LEADING);
      if (lead) {
        token = token.slice(lead[0].length);
        start += lead[0].length;
      }
      const trail = token.match(TRAILING);
      if (trail) token = token.slice(0, token.length - trail[0].length);
      if (!token || !LETTERS.test(token)) continue;
      const b = hyphenator.breaks(token);
      if (b.length) out.push({ start, word: token, breaks: b.map((p) => start + p) });
    }
    return out;
  }

  const api = { createHyphenator, findBreaks };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
