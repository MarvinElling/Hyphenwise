"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHyphenator, findBreaks } = require("../src/core.js");
const de = require("../src/patterns-de-1996.js");

const h = createHyphenator(de.patterns, { leftMin: de.leftMin, rightMin: de.rightMin });

// Erwartete Ausgaben: unabhängig nachgerechnet in der Gegenprüfung vom 06.12.2026 (refute.json, B6).
const expected = {
  Wachstube: "Wachstu-be",
  Urinstinkt: "Ur-instinkt",
  Staubecken: "Staubecken",
  Druckerzeugnis: "Druckerzeug-nis",
  Musikerleben: "Mu-sikerle-ben",
  Talentwässerung: "Tal-entwäs-se-rung",
  Analphabet: "An-alpha-bet",
  Blumentopferde: "Blu-men-topf-er-de",
  Arzneimittelüberwachung: "Arz-nei-mit-tel-über-wa-chung",
};

test("Kern trennt wie die unabhängige Nachrechnung", () => {
  for (const [word, want] of Object.entries(expected)) {
    assert.equal(h.hyphenate(word, "-"), want, word);
  }
});

test("Beispiel aus dem Plan", () => {
  assert.deepEqual(h.breaks("Arzneimittel"), [3, 6, 9]);
});

test("Kurze Wörter und fremde Zeichen bleiben ungetrennt", () => {
  assert.deepEqual(h.breaks("Haus"), []);
  assert.deepEqual(h.breaks("Straße1"), []);
  assert.deepEqual(h.breaks("Ελληνικά"), []);
});

test("findBreaks überspringt Bindestriche, Ziffern, Adressen und vorhandene weiche Trennstriche", () => {
  const text = "„Arzneimittel“, Qualitäts-Sicherung, Version2024, info@beispiel.de, Ver\u00ADantwortung und Herstellungsbetriebe.";
  const words = findBreaks(text, h).map((w) => w.word);
  assert.deepEqual(words, ["Arzneimittel", "Herstellungsbetriebe"]);
  const first = findBreaks(text, h)[0];
  assert.equal(text.slice(first.start, first.start + first.word.length), "Arzneimittel");
  assert.deepEqual(first.breaks, [first.start + 3, first.start + 6, first.start + 9]);
});
