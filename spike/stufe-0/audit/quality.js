// Von den Mustern unabhängige Erwartung. Punkte außerhalb der Randminima
// werden in keinem der beiden Nenner gezählt. Ausgabe enthält nur Testwörter.
"use strict";
const assert = require("node:assert/strict");
const data = require("../data/quality.json");
const languages = require("../src/languages.js");

function score(locale, engine = languages.select(locale)) {
  const { leftMin, rightMin } = languages.get(locale);
  const seen = new Set();
  const result = {};
  assert.equal(data.format, 1);
  for (const group of ["critical", "sample", "transfer"]) {
    const row = { words: 0, allowed: 0, offered: 0, falseBreaks: [], missed: [] };
    const entries = [data[locale.split("-")[0]]?.[group], data[locale][group]].filter(Boolean).join(" ");
    for (const label of entries.split(/\s+/)) {
      assert.match(label, /^\p{L}+(?:-\p{L}+)*$/u);
      const word = label.replaceAll("-", "");
      const key = word.toLowerCase();
      assert.ok(!seen.has(key), "Doppelter Fall " + key);
      seen.add(key);
      const expected = new Set();
      let pos = 0;
      for (const ch of label) {
        if (ch !== "-") pos++;
        else if (pos >= leftMin && pos <= word.length - rightMin) expected.add(pos);
      }
      const actual = engine.breaks(word);
      const describe = index => word.slice(0, index) + "-" + word.slice(index);
      row.words++;
      row.allowed += expected.size;
      row.offered += actual.length;
      for (const p of actual) if (!expected.has(p)) row.falseBreaks.push(describe(p));
      for (const p of expected) if (!actual.includes(p)) row.missed.push(describe(p));
    }
    result[group] = row;
  }
  return result;
}
if (require.main === module) {
  for (const locale of languages.locales) console.log(locale, score(locale));
}
module.exports = { score };
