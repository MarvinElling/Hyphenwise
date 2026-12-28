// Schriften wie Lora zeichnen „fl“ oder „fi“ als ein einziges Zeichen (Ligatur). Im PDF steht der Text
// dann als ActualText daneben. Prüft das Lesen und die Breitenrechnung, auch für Trennstellen mitten in
// der Ligatur („Auf-lage“).
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const src = path.join(__dirname, "..", "src");
const { readDocsPdf } = require(path.join(src, "pdfreader.js"));
const L = require(path.join(src, "layout.js"));

/** Kleinstes PDF mit einer Schrift (Codes 1 bis 4) und einem Inhaltsstrom. */
function tinyPdf(content) {
  const cmap = "1 begincodespacerange <0000> <FFFF> endcodespacerange 4 beginbfchar <0001> <0041> <0002> <FB02> <0003> <0061> <0004> <00AD> endbfchar";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 7 0 R >>",
    "<< /Type /Font /Subtype /Type0 /BaseFont /AAAAAA+Probe /DescendantFonts [5 0 R] /ToUnicode 6 0 R >>",
    "<< /Type /Font /Subtype /CIDFontType2 /DW 1000 /W [1 [600 637 500 0]] >>",
    `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  const text = "%PDF-1.4\n" + objects.map((o, i) => `${i + 1} 0 obj\n${o}\nendobj\n`).join("") + "trailer << /Root 1 0 R >>\n";
  return Uint8Array.from(text, (ch) => ch.charCodeAt(0));
}

test("Ersatztext wird mit und ohne UTF-16-Kennung richtig gelesen", async () => {
  const span = (actual, code) => `/Span << /ActualText ${actual} >> BDC <${code}> Tj EMC `;
  const pdf = await readDocsPdf(tinyPdf("BT /F1 10 Tf <0001> Tj " + span("(fl)", "0002") + "<0003> Tj " + span("<FEFF00AD>", "0004") + "<0003> Tj " + span("<FEFF0066006C>", "0002") + "ET"), (d) => d);
  assert.deepStrictEqual(pdf.lines[0].items.map((g) => g.ch), ["A", "fl", "a", "­", "a", "fl"]);
  assert.strictEqual(pdf.lines[0].text, "Afla­afl");
});

const UNITS = { A: 600, u: 500, f: 338, l: 272, i: 281, a: 500, g: 500, e: 480, n: 520, o: 510, r: 400, m: 800, S: 550, c: 450, h: 520, "-": 489, " ": 250, fl: 637, ffi: 950 };
const FONT = "AAAAAA+Probe", KEY = FONT + "@10.00";

/** Schrift, in der das PDF nur die genannten Zeichen enthält. */
function fontsWith(chars) {
  const list = [...chars];
  return { [FONT]: { toUnicode: new Map(list.map((ch, i) => [i, ch])), widths: new Map(list.map((ch, i) => [i, UNITS[ch]])) } };
}

/** Eine PDF-Zeile aus Zeichen und Ligaturen; kern verschiebt das nächste Zeichen (pt), scale ist der Maßstab. */
function lineOf(glyphs, kern = {}, scale = 1) {
  let x = 70;
  const items = glyphs.map((ch, i) => {
    const g = { ch, x, y: 100, w0: UNITS[ch], size: 10, font: FONT, actual: ch.length > 1 };
    x += (UNITS[ch] / 100) * scale + (kern[i] || 0);
    return g;
  });
  return { items, text: glyphs.join("") };
}

const sum = (w, from, to) => w.slice(from, to).reduce((a, b) => a + b, 0);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} statt ${b}`);

test("Trennung mitten in einer Ligatur: beide Zeilen rechnen mit den einzelnen Buchstaben", () => {
  const text = "Auflage";
  const line = lineOf(["A", "u", "fl", "a", "g", "e"], { 2: -0.1 }); // „fl“ und „a“ rücken zusammen
  const pdfFonts = fontsWith("Auflge-");
  const m = L.measure(text, { lines: [{ line, start: 0, end: 7, skip: 0 }] }, 1, pdfFonts);
  near(sum(m.widths, 0, 7), 6 + 5 + 6.37 - 0.1 + 5 + 5 + 4.8, "ganzes Wort wie gezeichnet");
  near(sum(m.widths, 0, 3) + L.splitWidth(m, 3, pdfFonts, 1), 6 + 5 + 3.38 + 4.89, "„Auf-“");
  near(sum(m.widths, 3, 7), 2.72 - 0.1 + 5 + 5 + 4.8, "„lage“");
  near(sum(m.widths, 0, 4) + L.splitWidth(m, 4, pdfFonts, 1), 6 + 5 + 6.37 + 4.89, "hinter der Ligatur ohne Unterschneidung");
});

test("Steht der Ersatztext für zwei gezeichnete Zeichen, zählt für jeden Buchstaben seine Breite laut Schrift", () => {
  const pdfFonts = fontsWith("Auflge-");
  // Breiten der beiden gezeichneten Zeichen und Maßstab, mit dem Docs die Schrift setzt
  for (const [w1, w2, scale] of [[338, 272, 1], [0, 610, 1], [338, 272, 0.98]]) {
    const line = lineOf(["A", "u", "f", "l", "a", "g", "e"], {}, scale);
    Object.assign(line.items[2], { ch: "fl", w0: w1, actual: true });
    Object.assign(line.items[3], { ch: "", w0: w2 });
    const scales = { [KEY]: scale };
    const m = L.measure("Auflage", { lines: [{ line, start: 0, end: 7, skip: 0 }] }, scales, pdfFonts);
    near(sum(m.widths, 0, 3) + L.splitWidth(m, 3, pdfFonts, scales), (6 + 5 + 3.38 + 4.89) * scale, "„Auf-“");
    near(sum(m.widths, 3, 7), (2.72 + 5 + 5 + 4.8) * scale, "„lage“");
  }
});

test("Der Planer setzt einen Strich mitten in eine Ligatur", () => {
  const { planParagraph } = require(path.join(src, "planner.js"));
  const { createHyphenator } = require(path.join(src, "core.js"));
  const de = require(path.join(src, "patterns-de-1996.js"));
  const ctx = { hyphenator: createHyphenator(de.patterns, { leftMin: de.leftMin, rightMin: de.rightMin }), scales: 1, pdfFonts: fontsWith("Auflagen- ") };
  const match = { lines: [
    { line: lineOf(["n", "e", "u", "n", " "]), start: 0, end: 5, skip: 0 },
    { line: lineOf(["A", "u", "fl", "a", "g", "e", "n"]), start: 5, end: 13, skip: 0 },
  ] };
  // „neun Auf-“ ist 41,97 pt breit, „neun Aufla-“ 49,96 pt
  const r = planParagraph({ text: "neun Auflagen", match, rightEdge: 70 + 42.1 }, ctx);
  assert.strictEqual(r.status, "geplant");
  assert.strictEqual(r.finalText, "neun Auf-lagen");
});

test("Keine Trennung in einer Ligatur, deren Teile das PDF nicht einzeln kennt", () => {
  const m1 = L.measure("Auflage", { lines: [{ line: lineOf(["A", "u", "fl", "a", "g", "e"]), start: 0, end: 7, skip: 0 }] }, 1, fontsWith("Auage-"));
  near(sum(m1.widths, 0, 7), 6 + 5 + 6.37 + 5 + 5 + 4.8, "Breite bleibt die gezeichnete");
  assert.strictEqual(L.splitWidth(m1, 3, fontsWith("Auage-"), 1), null);
  near(L.splitWidth(m1, 4, fontsWith("Auage-"), 1), 4.89, "hinter der Ligatur");
  // drei Buchstaben: Der Rest könnte selbst wieder eine Ligatur werden, seine Breite ist nicht bekannt
  const all = fontsWith("Schinformae-fl");
  const m2 = L.measure("Schiffinfo", { lines: [{ line: lineOf(["S", "c", "h", "i", "ffi", "n", "f", "o"]), start: 0, end: 10, skip: 0 }] }, 1, all);
  assert.deepStrictEqual([5, 6].map((p) => L.splitWidth(m2, p, all, 1)), [null, null]);
  near(L.splitWidth(m2, 7, all, 1), 4.89, "hinter „ffi“");
});

test("Ein Zeichen ohne eigenen Text zählt zur Breite des Zeichens davor", () => {
  const line = lineOf(["A", "u", "a", "g"]);
  Object.assign(line.items[2], { ch: "" }); // „u“ ist aus zwei Zeichen zusammengesetzt, etwa mit Akzent
  const m = L.measure("Aug", { lines: [{ line, start: 0, end: 3, skip: 0 }] }, 1, fontsWith("Aug-"));
  assert.deepStrictEqual([...m.widths].map((w) => w.toFixed(2)), ["6.00", "10.00", "5.00"]);
  near(m.natural[1], 10, "Breite laut Schrift");
});

test("Absatzende hinter einer Zeile mit Ligatur schreibt nicht über den Text hinaus", () => {
  const line = lineOf(["A", "u", "fl", "a", "g", "e", " "]); // Docs zeichnet das Absatzende als Leerzeichen
  const m = L.measure("Auflage", { lines: [{ line, start: 0, end: 7, skip: 0 }] }, 1, fontsWith("Auflge-"));
  assert.strictEqual(m.ok, true);
  assert.strictEqual(m.fonts.length, 7);
  assert.ok(m.fonts.every((f) => f === KEY));
});
