// Gezielte Zeilenenden. Eine einzelne belegte Stelle erlaubt nur einen
// Treffertest. Weitere mögliche Stellen sind keine Negativbeispiele.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { analyse, check, percentage } = require("./score.js");
const { preview, assigned, checkText } = require("./live.js");
const { verify, verifyMarkedPdf } = require("../roundtrip.js");

const hashes = {
  "de-DE": "bca83eb54547bc638be7125e075fd9e64efb73c257f5b0a21304d764d2a03563",
  "en-US": "ca689a006daaef8508c89669046f13c5e1956f3f6b000f7ed556a654c8c85938",
  "en-GB": "151a5d9963c87600b3afbdc7e32a9e40ec375db6aa18d97b4382c5d3a1b70cc5",
};

function targets(dir, locale) {
  check(Object.hasOwn(hashes, locale), "LOCALE");
  const raw = fs.readFileSync(path.join(dir, locale + "-targets.json"));
  check(crypto.createHash("sha256").update(raw).digest("hex") === hashes[locale], "TARGETS");
  const rows = JSON.parse(raw);
  check(rows.length === 1200 && new Set(rows.map(r => r[0].toLowerCase())).size === 1200, "SIZE");
  rows.forEach(([word, at, label], i) => {
    check(Number.isInteger(at) && at >= 3 && at <= word.length - 3 &&
      /^\d{4}_+\.*$/.test(label) && Number(label.slice(0,4)) === i+1, "TARGET");
  });
  return rows;
}

function targetRows(rows) {
  return rows.map(([word, at]) => [word, [at]]);
}

function tallyCases(cases, hits) {
  check(cases.every(c => c.reference.length === 1), "TARGET");
  const offered = cases.filter(c => !c.missing.length).length;
  const seen = new Set();
  let matched = 0;
  for (const [i, offset] of hits) {
    check(Number.isInteger(i) && !seen.has(i) && cases[i]?.offered.includes(offset), "HIT");
    seen.add(i);
    if (offset === cases[i].reference[0]) matched++;
  }
  return { words: cases.length, offered, offeredPct: percentage(offered, cases.length),
    matched, matchedPct: percentage(matched, cases.length), alternate: hits.length - matched,
    unchanged: cases.length - hits.length, offeredUnused: offered - matched };
}

function tally(locale, rows, hits) {
  return tallyCases(analyse(locale, targetRows(rows)), hits);
}

async function main() {
  const [dir, locale, half, input, set, restored, hitsFile] = process.argv.slice(2);
  check(["a", "b"].includes(half), "HALF");
  const start = half === "a" ? 0 : 600;
  const rows = targets(dir, locale).slice(start, start+600);
  const prefixes = rows.map(r => r[2] + " ");
  const parts = rows.map(([word], i) => prefixes[i] + word);
  if (!input) return process.stdout.write(parts.join("\n") + "\n");
  const read = prefix => JSON.parse(fs.readFileSync(prefix + ".json", "utf8"));
  const before = read(input);
  const plan = await preview(rows, locale, "compact", before, fs.readFileSync(input + ".pdf"), parts);
  const result = { locale, half, evaluated: plan.evaluated, skipped: plan.skipped, plannedTotal: plan.plannedTotal };
  if (set) {
    const applied = read(set);
    const { marks } = verify(before, applied, read(restored));
    await verifyMarkedPdf(applied, fs.readFileSync(set + ".pdf"));
    const hits = assigned(rows, applied, plan, prefixes);
    checkText(set + ".pdf", rows, hits, prefixes);
    Object.assign(result, { marksTotal: marks, sample: tally(locale, rows, hits) });
    if (hitsFile) fs.writeFileSync(hitsFile, JSON.stringify(hits.map(([i, p]) => [i+start, p])) + "\n", { flag: "wx" });
  }
  console.log(JSON.stringify(result));
}

if (require.main === module) main().catch(e => {
  console.error("Vergleich fehlgeschlagen", /^[A-Z_]{1,25}$/.test(e.message) ? e.message : "INPUT");
  process.exitCode = 1;
});
module.exports = { targets, targetRows, tally, tallyCases };
