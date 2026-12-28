"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHyphenator, findBreaks } = require("../src/core.js");
const { choose, penalty } = require("../src/typography.js");

test("Lange Punktfolgen und Importreste überspringen, Satzzeichen und Originaloffsets beibehalten", () => {
  const seen = [];
  const h = { breaks(word) { seen.push(word); return [3]; } };
  const text = ".".repeat(50000) + "A " + "x".repeat(9000) + " „Beispiel…“)]}>?!";
  const start = text.indexOf("Beispiel");
  assert.deepEqual(findBreaks(text, h), [{ start, word: "Beispiel", breaks: [start + 3] }]);
  assert.deepEqual(seen, ["Beispiel"]);
  const huge = "ab".repeat(10000);
  assert.deepEqual(createHyphenator("a1b").breaks(huge), []);
  assert.equal(penalty(huge, 500, "de-DE"), Infinity);
  assert.deepEqual(findBreaks("Verfahren ".repeat(7000), h), []);
  assert.deepEqual(seen, ["Beispiel"]);
});

function dense(repeats) {
  const text = "Die Verwaltung prüft die neuen Verfahren zum Datenschutz mit einer Beispieldatei. ".repeat(repeats).trim();
  const words = [...text.matchAll(/\S+/g)].map(({ 0: word, index: start }) => ({
    word, start, breaks: [3, 5, 7].filter(p => p <= word.length - 3).map(p => start + p),
  }));
  const lines = Array.from({ length: repeats * 2 }, (_, i) => ({ line: { page: Math.floor(i / 40) } }));
  return { text, words, widths: new Array(text.length).fill(1), widthFor: () => 50,
    markWidth: () => 1, safety: 0, locale: "de-DE", alignment: "JUSTIFY", lines };
}

test("Ein Absatz mit zu vielen Pfaden gibt keinen Teilplan zurück und verbraucht kein Budget des Folgeabsatzes", () => {
  const regular = dense(25);
  const before = choose(regular);
  assert.equal(before.length, 17);
  const pathological = dense(275);
  assert.equal(pathological.lines.length, 550);
  assert.deepEqual(choose(pathological), []);
  assert.deepEqual(choose(regular), before);
});

test("Ein 64-Seiten-Dokument mit normalen Absätzen bleibt vollständig planbar", () => {
  const input = dense(10);
  const before = choose(input);
  assert.ok(before.length > 0);
  for (let page = 0; page < 64; page++) {
    const lines = input.lines.map(() => ({ line: { page } }));
    assert.deepEqual(choose({ ...input, lines }), before);
  }
});

test("Überlappende sehr breite Zeilen begrenzen die Sucharbeit ohne zeitabhängigen Test", () => {
  const prefix = "Das ", word = "a".repeat(250);
  function run(repeats) {
    const text = prefix + word + " " + "Wort ".repeat(repeats).trim();
    const breaks = Array.from({ length: 245 }, (_, i) => i + prefix.length + 3);
    let examined = 0;
    const result = choose({
      text, widths: new Array(text.length).fill(1), words: [{ word, start: prefix.length, breaks }],
      widthFor(i) { examined++; return i ? 22000 : 252; },
      markWidth: () => 1, safety: 0, locale: "de-DE", alignment: "JUSTIFY",
      lines: [0, 0, 0, 0].map(page => ({ line: { page } })),
    });
    return { result, examined };
  }
  const short = run(50), long = run(4800);
  assert.deepEqual(short.result, [250]);
  assert.deepEqual(long.result, []);
  assert.ok(long.examined < short.examined);
});
