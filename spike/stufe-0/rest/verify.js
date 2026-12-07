// Erprobung über REST: prüft nach dem Setzen am neuen Export und erzeugt Rücknahme-Anfragen.
// Aufruf: node rest/verify.js <export.pdf> <paragraphs.json> <plan.json> <out-dir>
// Die Absatztexte im Dokument sind nach dem Setzen die finalText-Fassungen aus dem Plan.
"use strict";
const fs = require("node:fs");
const zlib = require("node:zlib");
const path = require("node:path");
const src = path.join(__dirname, "..", "src");
const { readDocsPdf } = require(path.join(src, "pdfreader.js"));
const { alignParagraphs, lineBreaks } = require(path.join(src, "align.js"));
const P = require(path.join(src, "planner.js"));

async function main() {
  const [pdfPath, parPath, planPath, outDir] = process.argv.slice(2);
  const pdf = await readDocsPdf(new Uint8Array(fs.readFileSync(pdfPath)), (d) => new Uint8Array(zlib.inflateSync(d)));
  const paragraphs = JSON.parse(fs.readFileSync(parPath, "utf8"));
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  const byId = new Map(plan.results.map((r) => [r.id, r]));
  // Absatztexte im aktuellen Zustand: geplante Absätze tragen ihre Striche
  const current = paragraphs.map((p) => {
    const r = byId.get(p.id);
    return { id: p.id, text: r && r.finalText ? r.finalText : p.text };
  });
  const align = alignParagraphs(current, pdf.lines);
  const report = [];
  const removals = [];
  let hyphensOk = 0, hyphensBad = 0, midLine = 0, loneFragment = 0;
  for (const r of plan.results) {
    if (!r.finalText) continue;
    const match = align.get(r.id);
    const v = P.verify(r, match);
    // Strich, dessen Wortteil allein in einer Zeile steht: Zeile besteht nur aus dem Wortteil
    if (match) {
      const br = [0, ...lineBreaks(match), r.finalText.length];
      for (let k = 0; k + 1 < br.length; k++) {
        const line = r.finalText.slice(br[k], br[k + 1]);
        if (/-$/.test(line) && !/\s/.test(line.trim())) loneFragment++;
      }
    }
    hyphensOk += v.keep.length;
    hyphensBad += v.drop.length;
    midLine += v.midLine.length;
    report.push({ id: r.id, ok: v.ok, keep: v.keep.length, drop: v.drop.length, midLine: v.midLine.length, observed: v.observed, predicted: v.ok ? undefined : r.predicted });
    for (const h of v.drop) removals.push(r.startIndex + h);
  }
  // Dokumentindex eines Strichs heute: Originalindex + Zahl aller gesetzten Striche davor
  const allOrig = plan.results.filter((r) => r.hyphens).flatMap((r) => r.hyphens.map((h) => r.startIndex + h)).sort((a, b) => a - b);
  const now = (x) => x + allOrig.filter((y) => y < x).length;
  for (let k = 0; k < removals.length; k++) removals[k] = now(removals[k]);
  removals.sort((a, b) => b - a);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "verify.json"), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(outDir, "rollback-requests.json"), JSON.stringify(removals.map((i) => ({ deleteContentRange: { range: { startIndex: i, endIndex: i + 1 } } }))));
  console.log(JSON.stringify({ paragraphs: report.length, ok: report.filter((x) => x.ok).length, hyphensOk, hyphensBad, midLine, loneFragment, unmatched: report.filter((x) => x.observed === undefined && !x.ok).length }));
  for (const x of report) if (!x.ok) console.log(JSON.stringify(x));
}
main().catch((e) => { console.error(e); process.exit(1); });
