// Unabhängige Satzbeispiele. Keine Wörter oder Referenzdaten der externen Stichproben.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const { findBreaks } = require("../src/core.js");
const { select } = require("../src/languages.js");
const lexicon = require("../src/wordnet.js");
const build = require("../tools/build-lexicon.js");

function offered(locale, text) {
  return findBreaks(text, select(locale).hyphenator).map(w => w.word);
}

test("Titel schützen den Nachnamen auch nach Initialen, Fachzusätzen und Doppelnamen", () => {
  const examples = {
    "de-DE": ["Herr K. Beispieldorf", "Frau Marie-Luise Beispieldorf", "Dr. med. Neuendorfer", "Prof. Dr.-Ing. Neuendorfer"],
    "en-US": ["Dr. Mary-Beth Winterbottom", "Mrs. T. Winterbottom"],
    "en-GB": ["Dr Mary-Beth Winterbottom", "Mr T. Winterbottom"],
  };
  const failed = [];
  for (const [locale, samples] of Object.entries(examples)) {
    for (const sample of samples) if (offered(locale, sample).length) failed.push(sample);
  }
  assert.deepEqual(failed, []);
});

test("Kurze Vornamen schützen den folgenden Familiennamen im Fließtext", () => {
  const samples = [
    ["de-DE", "Max Mustermann"], ["de-DE", "Erika Mustermann"], ["de-DE", "Anna Schuster"],
    ["de-DE", "Jan Petersen"], ["en-US", "John Smithson"], ["en-GB", "John Smithson"],
  ];
  assert.deepEqual(samples.filter(([locale, sample]) => offered(locale, sample).length), []);
});

test("Namensschutz sperrt keine gewöhnlichen Folgewörter nach Artikeln oder Satzpunkt", () => {
  assert.deepEqual(offered("de-DE", "Ein Handwerker prüft die Verfahren."), ["Handwerker", "Verfahren"]);
  assert.deepEqual(offered("de-DE", "Herr Müller hilft. Datenschutz ist wichtig.").slice(0, 1), ["Datenschutz"]);
  for (const locale of ["en-US", "en-GB"]) {
    assert.ok(offered(locale, "Dr Smith left. Documentation is available.").includes("Documentation"));
  }
});

test("Zusammensetzungen behalten die Wortfuge auch bei getrennt kodierten Umlauten", () => {
  const de = select("de-DE");
  for (const [left, right] of [
    ["Kinder", "garten"], ["Bundes", "regierung"], ["Daten", "verarbeitung"],
    ["Kranken", "versicherung"], ["Arbeits", "gemeinschaft"], ["Schiff", "fahrt"],
    ["Straßen", "verkehr"], ["Müll", "werk"], ["Feuer", "wehr"], ["Garten", "haus"],
  ]) {
    for (const form of ["NFC", "NFD"]) {
      const word = (left + right).normalize(form);
      const joint = left.normalize(form).length;
      assert.ok(de.breaks(word).includes(joint), word);
      for (const p of de.breaks(word)) assert.doesNotMatch(word[p], /\p{M}/u);
    }
  }
});

test("Alle freigegebenen englischen Wortfugen verwenden die Positionen der generierten Quelldatei", () => {
  const entries = lexicon.compounds.split(" ");
  const meta = build.verify();
  assert.throws(() => build.compile(Buffer.from("Ungültige Quelle")));
  assert.equal(lexicon.names.split(" ").length, meta.names);
  assert.equal(entries.length, meta.compounds);
  assert.equal(new Set(entries.map(w => w.replace("-", ""))).size, entries.length);
  for (const locale of ["en-US", "en-GB"]) {
    const h = select(locale).hyphenator;
    for (const entry of entries) {
      assert.match(entry, /^[a-z]{3,}-[a-z]{3,}$/);
      const word = entry.replace("-", ""), joint = entry.indexOf("-");
      assert.equal(h.boundary(word), joint, entry);
      const positions = h.breaks(word);
      assert.ok(positions.includes(joint), entry);
      assert.ok(positions.every(p => Math.abs(p - joint) !== 1), entry);
      assert.deepEqual(positions, [...new Set(positions)].sort((a, b) => a - b));
    }
  }
});

test("Namensindex stimmt mit Anzahl, Reihenfolge und Prüfsumme seines Erzeugers überein", () => {
  const file = require.resolve("../src/names.js"), meta = require("../data/names.lock.json");
  const {given, other} = require(file);
  const groups = [given.split(" "),other.split(" ")];
  assert.equal(groups[0].length,meta.given);
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), meta.sha256);
  assert.equal(groups.flat().length, meta.total);
  assert.equal(new Set(groups.flat()).size,meta.total);
  assert.ok(meta.total <= meta.places + meta.people);
  for (const names of groups)
    assert.ok(names.every((w, i) => /^\p{Lu}\p{Ll}+$/u.test(w) && (i === 0 || w > names[i - 1])));
});
