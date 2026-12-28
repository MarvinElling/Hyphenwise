// Alternative britische Trennstellen im echten Satzplaner.
// Synthetische Spalten, einheitliche Schriftbreite, keine PDF- oder Docs-Messung.
// Aus spike/stufe-0: node audit/language/independent-uk-layout.js
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");

function measure(root) {
  const load = name => require(path.resolve(root, "src", name + ".js"));
  const planner = load("planner"), layout = load("layout");
  const pack = load("languages").select("en-GB");
  const words = ["effective", "effectiveness", "responsibility", "respective",
    "defensible", "responsible", "solemnness", "solemnnesses",
    "accessible", "possible", "information", "environment"];
  const results = {};
  for (const profile of ["balanced", "compact"]) {
    const ctx = {
      profile, locale: "en-GB", hyphenator: pack.hyphenator, scales: 1,
      pdfFonts: { Mono: { toUnicode: new Map([[1, "-"]]), widths: new Map([[1, 300]]) } },
    };
    const seen = {};
    let scenarios = 0, split = 0;
    for (const word of words) {
      const prefix = "The text is ";
      const text = prefix + word + " in the next line with the rest of the text.";
      const positions = new Set(), allowed = pack.breaks(word);
      for (let width = 48; width <= 167; width++) {
        const original = layout.greedy(text, new Array(text.length).fill(5), () => width);
        const ends = [0, ...original.breaks, text.length];
        const lines = ends.slice(0, -1).map((start, i) => {
          const part = text.slice(start, ends[i + 1]);
          const items = [...part].map((ch, j) => ({
            ch, x: 45 + 5 * j, y: 50 + 13 * i, w0: 500, font: "Mono", size: 10,
          }));
          return { start, end: ends[i + 1], skip: 0, line: { page: 0, text: part, items } };
        });
        const plan = planner.planParagraph({
          text, match: { lines }, alignment: "JUSTIFY", rightEdge: 45 + width,
        }, ctx);
        const target = (plan.hyphens || []).map(p => p - prefix.length)
          .filter(at => at > 0 && at < word.length);
        const label = [profile, word, width].join(" ");
        scenarios++;
        assert(target.length <= 1, label);
        if (target.length) {
          split++;
          const at = target[0];
          assert(at >= 2 && at <= word.length - 3 && allowed.includes(at), label);
          if (word.startsWith("solemnness")) assert.notEqual(at, 5, label);
          positions.add(at);
        }
      }
      seen[word] = [...positions].sort((a, b) => a - b);
    }
    assert.equal(scenarios, 1440);
    for (const word of words) assert(seen[word].length, word);
    results[profile] = { scenarios, split, seen };
  }
  return results;
}

if (require.main === module) {
  const root = process.argv[2] || path.resolve(__dirname, "../..");
  console.log(JSON.stringify(measure(root), null, 2));
}
module.exports = { measure };
