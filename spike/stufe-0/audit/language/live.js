// Zuordnung der eigenen Markierungen über die tatsächlich gelesenen Docs-Indizes.
// Die erwarteten Stellen stammen erst im letzten Schritt aus der Stichprobe.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { load, analyse, paragraphs, check, percentage } = require("./score.js");
const { libs } = require("../../rest/flow-run.js");
const { buildSnapshot } = require("../../src/docs-snapshot.js");
const { createFlow } = require("../../addon/flow.js");
const { verify, verifyMarkedPdf, singleTab, markedOffsets } = require("../roundtrip.js");

async function preview(rows, locale, profile, before, pdf, parts = paragraphs(rows), protectedWords = "", capitals = false) {
  check(["balanced", "compact"].includes(profile), "PROFILE");
  const { snapshot, startIndex } = buildSnapshot(singleTab(before));
  check(parts.length && rows.length % parts.length === 0 && new Set(parts).size === parts.length, "PARTS");
  const position = snapshot.paragraphs.findIndex(p => p.text === parts[0]);
  check(position >= 0 && parts.every((text, i) => text === snapshot.paragraphs[position + i]?.text), "INPUT");
  const base = startIndex[position], end = startIndex[position + parts.length];
  check(end === base + parts.join("\n").length + 1, "INDICES");
  const pass = new Set(), planned = new Set();
  const map = new Map(parts.map((text, i) => [text, i]));
  const Planner = { ...libs.Planner, planParagraph(p, ctx) {
    const plan = libs.Planner.planParagraph(p, ctx);
    const i = map.get(p.text);
    if (i !== undefined && ["keine-trennung", "geplant"].includes(plan.status)) {
      pass.add(i);
      for (const offset of plan.hyphens || []) planned.add(startIndex[position+i] - base + offset);
    }
    return plan;
  } };
  const flow = createFlow({
    getSnapshot: async () => snapshot, countLeftovers: async () => ({ ranges: 0 }),
    exportPdf: async () => ({ base64: pdf.toString("base64") }),
  }, { ...libs, Planner });
  flow.configure(locale, protectedWords, profile, capitals);
  const result = await flow.runGate();
  check(result.ok && result.writes === 0, "REPLAY");
  const skipped = parts.map((_, i) => i).filter(i => !pass.has(i));
  return { base, end, planned, skipped, plannedTotal: result.hyphensPlanned,
    evaluated: rows.length - rows.length / parts.length * skipped.length };
}

function assigned(rows, applied, plan, prefixes = [], ending = "") {
  const relative = [...markedOffsets(applied)].sort((a,b) => a-b).map((p,i) => p-i)
    .filter(p => p >= plan.base && p < plan.end).map(p => p - plan.base);
  const result = [], starts = [];
  let i = 0, start = 0;
  for (const [word] of rows) {
    start += (prefixes[starts.length] || "").length;
    starts.push(start);
    start += word.length + ending.length + 1;
  }
  for (const offset of relative) {
    while (i+1 < rows.length && starts[i+1] <= offset) i++;
    const index = offset - starts[i];
    check(plan.planned.has(offset) && index > 0 && index < rows[i][0].length, "UNPLANNED");
    result.push([i, index]);
  }
  return result;
}

// Unabhängige Kontrolle der echten Wortfragmente durch Poppler. Die Testkopie
// verwendet A4, 72 pt Ränder und einen eigenen Einzug im Probenbereich.
function checkText(file, rows, hits, prefixes = [], ending = "") {
  const marked = new Map();
  for (const [i, offset] of hits) {
    if (!marked.has(i)) marked.set(i, []);
    marked.get(i).push(offset);
  }
  const lines = execFileSync("pdftotext",
    ["-layout", "-x", "67", "-y", "66", "-W", "380", "-H", "710", path.resolve(file), "-"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const clean = s => s.replace(/-[ \t]*\r?\n\s*/g, "-").replace(/\s+/g, " ").trim();
  const target = rows.map(([word], i) => {
    for (const at of (marked.get(i) || []).slice().reverse()) word = word.slice(0,at) + "-" + word.slice(at);
    return (prefixes[i] || "") + word + ending;
  }).join(" ");
  check(clean(lines).includes(target), "PDF_TEXT");
  check(clean(lines.replace(/-(?![ \t]*\r?\n)/g, "!")).includes(target), "PDF_MIDDLE");
}

function classifyCases(cases, hits) {
  const score = pairs => {
    const extra = pairs.filter(([i, pos]) => !cases[i].reference.includes(pos));
    return { marks: pairs.length, distinct: new Set(pairs.map(([i]) => i)).size,
      extra: extra.length, confirmedPct: percentage(pairs.length - extra.length, pairs.length) };
  };
  for (const [i, pos] of hits) check(Number.isInteger(i) && cases[i]?.offered.includes(pos), "OFFER");
  return { ...score(hits), holdout: score(hits.filter(([i]) => cases[i].split === "holdout")),
    names: score(hits.filter(([i]) => cases[i].group === "names")),
    regional: score(hits.filter(([i]) => cases[i].group === "regional")) };
}

function classify(rows, locale, hits) {
  return classifyCases(analyse(locale, rows), hits);
}

async function main() {
  const [dir, locale, profile, input, set, restored, hitsFile] = process.argv.slice(2);
  const read = prefix => JSON.parse(fs.readFileSync(prefix + ".json", "utf8"));
  const rows = load(dir, locale);
  const before = read(input);
  const plan = await preview(rows, locale, profile, before, fs.readFileSync(input + ".pdf"));
  const result = { locale, profile, evaluated: plan.evaluated, skipped: plan.skipped, plannedTotal: plan.plannedTotal };
  if (set) {
    const applied = read(set);
    const { marks } = verify(before, applied, read(restored));
    await verifyMarkedPdf(applied, fs.readFileSync(set + ".pdf"));
    const hits = assigned(rows, applied, plan);
    checkText(set + ".pdf", rows, hits);
    Object.assign(result, { marksTotal: marks, sample: classify(rows, locale, hits) });
    if (hitsFile) fs.writeFileSync(hitsFile, JSON.stringify(hits) + "\n", { flag: "wx" });
  }
  console.log(JSON.stringify(result));
}

if (require.main === module) main().catch(e => {
  console.error("Vergleich fehlgeschlagen", /^[A-Z_]{1,25}$/.test(e.message) ? e.message : "INPUT");
  process.exitCode = 1;
});
module.exports = { assigned, classify, classifyCases, checkText, preview };
