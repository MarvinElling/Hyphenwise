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

test("findBreaks überspringt Ziffern, Adressen und vorhandene weiche Trennstriche", () => {
  const text = "„Arzneimittel“, Version2024, info@beispiel.de, Ver\u00ADantwortung und Herstellungsbetriebe.";
  const words = findBreaks(text, h).map((w) => w.word);
  assert.deepEqual(words, ["Arzneimittel", "Herstellungsbetriebe"]);
  const first = findBreaks(text, h)[0];
  assert.equal(text.slice(first.start, first.start + first.word.length), "Arzneimittel");
  assert.deepEqual(first.breaks, [first.start + 3, first.start + 6, first.start + 9]);
});

/** Text mit "|" an allen Trennstellen, die findBreaks meldet. */
function marked(text) {
  const at = new Set(findBreaks(text, h).flatMap((w) => w.breaks));
  return [...text].map((ch, i) => (at.has(i) ? "|" : "") + ch).join("");
}

test("Wörter mit Bindestrich: lange Teile werden wie ein eigenes Wort getrennt", () => {
  assert.equal(marked("Arzneimittel-Herstellungsbetriebe"), "Arz|nei|mit|tel-Her|stel|lungs|be|trie|be");
  assert.equal(marked("Dokumentations- und Berichtspflichten"), "Do|ku|men|ta|ti|ons- und Be|richts|pflich|ten");
  assert.equal(marked("GMP-Verordnung"), "GMP-Ver|ord|nung"); // genau 10 Buchstaben
});

test("Wörter mit Bindestrich: Teile unter 10 Buchstaben bleiben ganz", () => {
  for (const t of ["Change-Control-Verfahren", "Service-Center", "Online-Beratung", "Betriebs- und", "und -anlagen"]) {
    assert.equal(marked(t), t);
  }
  assert.equal(marked("Beratung und Verfahren"), "Be|ra|tung und Ver|fah|ren"); // ohne Bindestrich wie bisher
});

test("Wörter mit Bindestrich: neben dem eigenen Strich bleiben mindestens 3 Buchstaben stehen", () => {
  assert.equal(marked("(Kfz-Zulassungsstellen),"), "(Kfz-Zulas|sungs|stel|len),"); // nicht „Kfz-Zu-“
  assert.equal(marked("Maßnahmen und -anordnungen"), "Maß|nah|men und -anord|nun|gen"); // nicht „-an-“
  assert.equal(marked("Medizinprodukte-Hersteller"), "Me|di|zin|pro|dukte-Her|stel|ler"); // nicht „te-Hersteller“
});

test("Wörter mit Bindestrich: Ziffern, Adressen und doppelte Striche bleiben ganz ungetrennt", () => {
  for (const t of ["COVID-19-Schutzmaßnahmen", "www.mein-beispielbetrieb.de", "info@beispielbetrieb-nord.de", "Anlage--Beispielbetrieb", "und/oder-Verknüpfung"]) {
    assert.deepEqual(findBreaks(t, h), [], t);
  }
});

test("Abkürzungen und Namen mit Großbuchstaben im Wort bleiben ungetrennt", () => {
  assert.deepEqual(findBreaks("EUDAMED INTERPOL PharmaZentrum", h), []);
  assert.equal(marked("EUDAMED-Registrierung"), "EUDAMED-Regis|trie|rung");
});
