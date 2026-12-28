// Arbeitsunterlagen ausschließlich lokal erzeugen. Enthält Wörterbuchdaten
// und separate, nicht unter MIT stehende Forschungsdaten.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual: same } = require("node:util");
const { load, historical: analyse, check } = require("./score.js");
const { targets } = require("./focus.js");
const { report } = require("./report.js");
const runs = require("./observations.json");
const metrics = require("./metrics.json");

// Nachgelagerte Quellenprüfung der tatsächlich gedruckten Abweichungen.
// Belege im Messbericht. Diese Urteile ändern keine einzige Sollstelle.
const second = new Map([
  ["Duden lässt die Stelle zu", ["de-DE-W1480", "de-DE-W2272"]],
  ["Duden stützt den Wortanfang", ["de-DE-W1250"]],
  ["Konflikt mit dem Grundwort bei Duden", ["de-DE-W1863"]],
  ["Ortsname weicht von Duden ab", ["en-GB-W337"]],
  ["Merriam-Webster belegt die Stelle",
    [63,417,497,868,1164,1200,1726].map(i => "en-US-W"+i)],
  ["Merriam-Webster führt die Stelle nicht",
    [130,199,545,1153,1845].map(i => "en-US-W"+i)],
  ["Alternative bei Merriam-Webster",
    [355,457,692,758,765,811,1017].map(i => "en-US-Z"+i)],
  ["Wortfuge prüfen · US-Gegenprobe",
    [54,111,392,515,625,830,1172].map(i => "en-GB-Z"+i)],
].flatMap(([label, ids]) => ids.map(id => [id, label])));

function cases(dir, locale) {
  const group = runs.filter(r => r.locale === locale);
  const items = analyse(locale, load(dir, locale));
  const result = items.map((item, i) => ({
    ...item, locale, id: locale + "-W" + (i+1), source: locale === "de-DE" ? "Wiktionary" : "Moby",
    actual: group.slice(0,3).map(run => run.skipped.includes(Math.floor(i/40)) ? null : []),
  }));
  group.slice(0,3).forEach((run,k) => {
    for (const [i, offset] of run.hits) result[i].actual[k].push(offset);
  });
  const selected = targets(dir, locale);
  const lookup = new Map(result.map(r => [r.word,r]));
  const marks = new Map(group.slice(3).flatMap(r => r.hits));
  const focused = analyse(locale, selected.map(([w,p]) => [w,[p]]));
  selected.forEach(([word, at],i) => {
    let entry = lookup.get(word);
    if (!entry) {
      // Nur die Fuge ist annotiert. Keine Aussage über die übrigen Positionen.
      entry = { word, reference:[at], offered:focused[i].offered, missing:focused[i].missing,
        extra:[], locale, id:locale + "-Z" + (i+1), source:"LADEC", group:"compound", actual:[] };
      result.push(entry);
    }
    entry.target = at;
    entry.focus = marks.get(i) ?? null;
  });
  for (const entry of result) {
    const positions = [...entry.actual.flat().filter(Number.isInteger)];
    if (entry.focus) positions.push(entry.focus);
    entry.printed = positions.length > 0;
    entry.disputed = positions.some(p => !entry.reference.includes(p));
    if (second.has(entry.id)) {
      check(entry.disputed, "REVIEW");
      entry.second = second.get(entry.id);
    }
    entry.priority = entry.disputed ? 0 : entry.target && entry.focus !== entry.target ? 1 :
      entry.extra.length ? 2 : entry.missing.length ? 3 : 4;
  }
  return result;
}

function blind(items, reader) {
  const rank = item => crypto.createHash("sha256").update(reader + item.id).digest("hex");
  const ordered = items.map(item => [rank(item),item]).sort((a,b) => a[0].localeCompare(b[0]));
  const rows = ordered.map(([,r]) => [r.id, r.locale, r.word, "", "", "", ""]);
  rows.unshift(["ID","Sprache","Wortform","Beispielsatz","Zulässige Teilung(en)","Urteil","Begründung / Quelle"]);
  return "\uFEFF" + rows.map(row => row.join("\t")).join("\r\n") + "\r\n";
}

if (require.main === module) {
  const [dir, dest] = process.argv.slice(2);
  check(dest && same(report(dir), metrics), "BASELINE");
  const items = Object.keys(metrics.results).flatMap(locale => cases(dir,locale));
  check(items.filter(item => item.second).length === second.size, "REVIEW");
  const html = fs.readFileSync(path.join(__dirname, "review.html"),"utf8");
  const json = JSON.stringify(items).replaceAll("<","\\u003c");
  fs.mkdirSync(dest, { recursive:true, mode:0o700 });
  const write = (file, data) => fs.writeFileSync(path.join(dest,file), data, { flag:"wx",mode:0o600 });
  check(html.includes("/*DATA*/[]"), "TEMPLATE");
  write("Pruefbericht.html", html.replace("/*DATA*/[]", () => json));
  for (const reader of ["A","B"]) write("Blindbogen-" + reader + ".tsv", blind(items, reader));
}
module.exports = { cases, blind };
