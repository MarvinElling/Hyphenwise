// Prüft die Wahl der Trennstellen an den echten Exporten der Testdokumente 2 und 3 (vor und nach dem Setzen):
// Breitenrechnung an der Trennstelle und Ausnutzung der Zeilen. Die Striche in Testdokument 2 setzte noch der
// Planer vom 07.12.2026; für den Vergleich der Breiten ist das ohne Belang.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const base = path.join(__dirname, "..");
const { libs } = require(path.join(base, "rest", "flow-run.js"));
const { buildSnapshot } = require(path.join(base, "rest", "rest-snapshot.js"));
const { Align, Layout, Core, Planner, Pdf } = libs;
const Patterns = libs.Languages.get("de-DE");
const RUNS = { "testdoc2": 415, "testdoc3": 410 }; // Laufordner und Zahl der gesetzten Striche

const fileOf = (run, name) => path.join(base, "runs", run, name);
const readPdf = (run, name) => Pdf.readDocsPdf(new Uint8Array(fs.readFileSync(fileOf(run, name))), libs.inflate);

/** Absätze eines Dokumentstands aus documents.get und der Dokumentindex, an dem jeder beginnt. */
function paragraphsOf(run, name) {
  const doc = JSON.parse(fs.readFileSync(fileOf(run, name), "utf8"));
  const { snapshot, startIndex } = buildSnapshot(doc.content || doc);
  return { paragraphs: snapshot.paragraphs, startIndex };
}

const alignAll = (paragraphs, pdf) => Align.alignParagraphs(paragraphs.map((p) => ({ id: "k" + p.key, text: p.alignText })), pdf.lines);

function context(pdf) {
  return {
    hyphenator: Core.createHyphenator(Patterns.patterns, { leftMin: Patterns.leftMin, rightMin: Patterns.rightMin }),
    scales: Layout.calibrate(pdf.lines),
    pdfFonts: pdf.fonts,
  };
}

for (const [run, hyphens] of Object.entries(RUNS)) test(`Die berechnete Breite an einer Trennstelle ist nie kleiner als die gemessene (${run})`, async () => {
  const { paragraphs: before, startIndex } = paragraphsOf(run, "doc-0.json");
  const { paragraphs: after } = paragraphsOf(run, "doc-1-gesetzt.json");
  const placed = JSON.parse(fs.readFileSync(fileOf(run, "set-requests.json"), "utf8")).map((r) => r.insertText.location.index);
  const pdf1 = await readPdf(run, "export-1.pdf"), pdf2 = await readPdf(run, "export-2.pdf");
  const ctx = context(pdf1);
  const al1 = alignAll(before, pdf1), al2 = alignAll(after, pdf2);
  let checked = 0;
  const tooSmall = [];
  before.forEach((p, k) => {
    const q = after[k];
    const at = placed.map((i) => i - startIndex[k]).filter((i) => i > 0 && i < p.text.length).sort((a, b) => a - b);
    if (!at.length) return;
    const m1 = Layout.measure(p.text, al1.get("k" + p.key), ctx.scales, ctx.pdfFonts);
    const m2 = Layout.measure(q.text, al2.get("k" + q.key), ctx.scales, ctx.pdfFonts);
    at.forEach((i, n) => {
      const j = i + n; // Stelle des Strichs im gesetzten Text
      assert.strictEqual(q.text[j], "-");
      const real = m2.widths[j - 1] + m2.widths[j] - m1.widths[i - 1]; // Strich und geänderter Abstand davor
      const calc = Layout.splitWidth(m1, i, ctx.pdfFonts, ctx.scales);
      checked++;
      if (calc < real - 0.005) tooSmall.push(p.text.slice(i - 3, i) + "|" + p.text.slice(i, i + 2) + " " + (real - calc).toFixed(4));
    });
  });
  assert.strictEqual(checked, hyphens);
  assert.deepStrictEqual(tooSmall, []);
});

for (const run of Object.keys(RUNS)) test(`Keine Zeile lässt eine spätere Trennstelle aus, die noch gepasst hätte (${run})`, async () => {
  const { paragraphs } = paragraphsOf(run, "doc-0.json");
  const pdf = await readPdf(run, "export-1.pdf");
  const ctx = context(pdf);
  const al = alignAll(paragraphs, pdf);
  const ROOM = 0.05; // so viel Luft darf der Planer für sich behalten (pt)
  let lines = 0;
  const missed = [];
  for (const p of paragraphs) {
    if (p.skip || !p.text.trim()) continue;
    const match = al.get("k" + p.key);
    const plan = Planner.planParagraph({ text: p.text, match, rightEdge: p.rightEdge }, ctx);
    const meas = Layout.measure(p.text, match, ctx.scales, ctx.pdfFonts);
    const split = (at) => Layout.splitWidth(meas, at, ctx.pdfFonts, ctx.scales);
    const fin = Planner.buildVirtual(p.text, meas.widths, plan.hyphens || [], "-", split);
    const starts = [0, ...(plan.predicted || plan.observed)].map((b) => fin.toOrig[b]);
    const cands = Core.findBreaks(p.text, ctx.hyphenator).flatMap((w) => w.breaks);
    for (let k = 0; k + 1 < starts.length; k++) {
      const edge = match.lines[Math.min(k, 1, match.lines.length - 1)];
      const avail = p.rightEdge - edge.line.items[edge.skip].x;
      const wordEnd = p.text.indexOf(" ", starts[k + 1]);
      lines++;
      for (const at of cands) {
        if (at <= starts[k + 1] || (wordEnd >= 0 && at > wordEnd)) continue;
        let w = split(at);
        for (let i = starts[k]; i < at; i++) w += meas.widths[i];
        if (w + ROOM <= avail) missed.push(p.text.slice(starts[k + 1] - 4, at) + "- (" + (avail - w).toFixed(3) + " pt frei)");
      }
    }
  }
  assert.ok(lines > 700);
  assert.deepStrictEqual(missed, []);
});

/** Absatz aus lauter gleich breiten Zeichen (5 pt) in einer Spalte, umbrochen wie Docs es täte. */
function column(text, width) {
  const starts = [0, ...Layout.greedy(text, new Array(text.length).fill(5), () => width).breaks, text.length];
  const lines = starts.slice(0, -1).map((start, n) => {
    const part = text.slice(start, starts[n + 1]);
    const items = [...part].map((ch, i) => ({ ch, x: 70 + 5 * i, y: 100 + 14 * n, w0: 500, size: 10, font: "Probe" }));
    return { line: { items, text: part }, start, end: starts[n + 1], skip: 0 };
  });
  return { text, match: { lines }, rightEdge: 70 + width };
}

test("In einer schmalen Spalte steht kein Wortteil mit seinem Strich allein in der Zeile", () => {
  const ctx = {
    hyphenator: Core.createHyphenator(Patterns.patterns, { leftMin: Patterns.leftMin, rightMin: Patterns.rightMin }),
    scales: 1,
    pdfFonts: { Probe: { toUnicode: new Map([[1, "-"]]), widths: new Map([[1, 300]]) } }, // Strich 3 pt breit
  };
  const plan = (text, width) => Planner.planParagraph(column(text, width), ctx);
  // „Arzneimittel-Herstel-“ (103 pt) passt in 110 pt, stünde aber allein
  const alone = plan("Arzneimittel-Herstellungsbetriebe und Apotheken", 110);
  assert.strictEqual(alone.status, "keine-trennung");
  assert.strictEqual(alone.ideal, 0); // die Idealzahl zählt nur, was erlaubt ist
  assert.strictEqual(plan("Die Arzneimittel-Herstellungsbetriebe", 130).finalText, "Die Arzneimittel-Herstel-lungsbetriebe");
  // Ein Wort, das breiter ist als die Spalte, bricht Docs mitten im Wort um: hier genau an der Trennstelle
  // „Arzneimittelüberwachungs|verordnung“ (120 pt; mit Strich 123 pt, mit dem nächsten Buchstaben 125 pt)
  assert.strictEqual(plan("Arzneimittelüberwachungsverordnung", 124).status, "keine-trennung");
  assert.strictEqual(Planner.loneWord("der Zulassungs-", 0, 15), false);
  assert.strictEqual(Planner.loneWord("der Zulassungs-", 4, 15), true);
});
