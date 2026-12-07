// Zuordnung über Seitenwechsel: Fußnoten und Fußzeile stehen im PDF am Seitenende, die Kopfzeile oben.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const A = require(path.join(__dirname, "..", "src", "align.js"));

const line = (page, text) => ({ page, text, items: [] });
const T = "Die Behörde prüft den Antrag innerhalb von vier Wochen und teilt das Ergebnis schriftlich mit.";

test("Absatz über einen Seitenwechsel mit zweizeiliger Fußnote, Seitenzahl und Kopfzeile", () => {
  const lines = [
    line(0, "Die Behörde prüft den Antrag innerhalb "),
    line(0, "1 Eine Fußnote, die über "),
    line(0, "zwei Zeilen läuft."),
    line(0, "Seite 1"),
    line(1, "Kopfzeile"),
    line(1, "von vier Wochen und teilt das Ergebnis "),
    line(1, "schriftlich mit. "),
  ];
  const m = A.alignParagraphs([{ id: "a", text: T }], lines).get("a");
  assert.ok(m, "Absatz zugeordnet");
  assert.deepStrictEqual(m.lines.map((l) => l.line.text), [lines[0].text, lines[5].text, lines[6].text]);
});

test("Mitten auf einer Seite darf keine fremde Zeile übersprungen werden", () => {
  const lines = [
    line(0, "Die Behörde prüft den Antrag innerhalb "),
    line(0, "eine fremde Zeile "),
    line(0, "von vier Wochen und teilt das Ergebnis "),
    line(0, "schriftlich mit. "),
  ];
  assert.strictEqual(A.alignParagraphs([{ id: "a", text: T }], lines).get("a"), undefined);
});
