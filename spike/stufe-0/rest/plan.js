// Erprobung über REST: plant Trennstriche für ein Testdokument und erzeugt die Schreibanfragen.
// Aufruf: node rest/plan.js <export.pdf> <paragraphs.json> <out-dir>
// paragraphs.json: [{id, text, startIndex, rightEdge}] – text exakt wie im Dokument (Fußnotenzeichen als Ziffer).
"use strict";
const fs = require("node:fs");
const zlib = require("node:zlib");
const path = require("node:path");
const src = path.join(__dirname, "..", "src");
const { readDocsPdf } = require(path.join(src, "pdfreader.js"));
const { alignParagraphs } = require(path.join(src, "align.js"));
const L = require(path.join(src, "layout.js"));
const P = require(path.join(src, "planner.js"));
const C = require(path.join(src, "core.js"));
const de = require(path.join(src, "patterns-de-1996.js"));

async function main() {
  const [pdfPath, parPath, outDir] = process.argv.slice(2);
  const t0 = Date.now();
  const pdf = await readDocsPdf(new Uint8Array(fs.readFileSync(pdfPath)), (d) => new Uint8Array(zlib.inflateSync(d)));
  const tRead = Date.now() - t0;
  const paragraphs = JSON.parse(fs.readFileSync(parPath, "utf8"));
  const align = alignParagraphs(paragraphs, pdf.lines);
  const ctx = {
    hyphenator: C.createHyphenator(de.patterns, { leftMin: de.leftMin, rightMin: de.rightMin }),
    scales: L.calibrate(pdf.lines),
    pdfFonts: pdf.fonts,
  };
  const results = [];
  const requests = [];
  for (const p of paragraphs) {
    if (!p.text.trim()) continue;
    const match = align.get(p.id);
    if (!match) { results.push({ id: p.id, status: "nicht-zugeordnet" }); continue; }
    const r = P.planParagraph({ text: p.text, match, rightEdge: p.rightEdge }, ctx);
    const entry = { id: p.id, status: r.status, lines: match.lines.length };
    if (r.status === "geplant") {
      Object.assign(entry, { hyphens: r.hyphens, predicted: r.predicted, finalText: r.finalText, linesAfter: r.linesAfter, ideal: r.ideal, startIndex: p.startIndex });
      for (const h of r.hyphens) requests.push({ index: p.startIndex + h });
    }
    if (r.status !== "geplant" && r.observed) Object.assign(entry, { observed: r.observed, predicted: r.predicted, bounds: r.bounds });
    results.push(entry);
  }
  requests.sort((a, b) => b.index - a.index);
  const batch = requests.map((r) => ({ insertText: { location: { index: r.index }, text: "-" } }));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "plan.json"), JSON.stringify({ scales: ctx.scales, results }, null, 1));
  fs.writeFileSync(path.join(outDir, "set-requests.json"), JSON.stringify(batch));
  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(JSON.stringify({
    readMs: tRead, totalMs: Date.now() - t0, pages: pdf.pages.length, lines: pdf.lines.length,
    paragraphs: results.length, geplant: count("geplant"), keine: count("keine-trennung"),
    nachbauWeichtAb: count("nachbau-weicht-ab"), nichtZugeordnet: count("nicht-zugeordnet"),
    hyphens: requests.length, ideal: results.reduce((s, r) => s + (r.ideal || 0), 0), scales: ctx.scales,
  }));
  for (const r of results) if (r.status !== "geplant") console.log(r.id, r.status, r.observed ? "obs " + r.observed + " pred " + r.predicted : "");
}
main().catch((e) => { console.error(e); process.exit(1); });
