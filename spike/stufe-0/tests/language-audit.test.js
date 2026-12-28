"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { load, analyse, paragraphs, counts, percentage } = require("../audit/language/score.js");
const { targets, tally } = require("../audit/language/focus.js");
const { bootstrap, distinct, validateRun } = require("../audit/language/report.js");
const { assigned, classify } = require("../audit/language/live.js");

const engine = breaks => ({ hyphenator: { breaks } });

test("Sollstellen und Kandidaten separat zählen, Randminima und Leermengen beachten", () => {
  const rows = [["abcdefgh", [1,2,4,6,7], "names", "main"], ["abcdef", [], "negative", "holdout"]];
  const items = analyse("en-US", rows, engine(w => w.length === 8 ? [2,3] : []));
  assert.deepEqual(items[0].reference, [2,4]);
  assert.deepEqual(items[0].extra, [3]);
  assert.deepEqual(items[0].missing, [4]);
  assert.deepEqual(counts(items), { words: 2, exact: 1, reference: 2, offered: 2, extra: 1, missing: 1,
    noReference: 1, extraWords: 1, missingWords: 1, precision: 50, recall: 50, exactPct: 50 });
  assert.equal(percentage(0,0), null);
  assert.deepEqual(bootstrap(items, 80), { repetitions: 80, precision: [50,50], recall: [50,50] });
  assert.deepEqual(analyse("de-DE",rows,engine(() => []))[0].reference,[2,4,6]);
  assert.deepEqual(paragraphs(rows), ["abcdefgh abcdef"]);
});

test("Defekte, unsortierte oder doppelte Stellen und fremde Varianten stoppen die Prüfung", () => {
  for (const positions of [[0],[4,2],[4,4],[2.5],[8]]) {
    assert.throws(() => analyse("en-GB", [["abcdefgh",positions]]), /LABEL/);
  }
  assert.throws(() => analyse("en-US", [["abcdefgh",[]]], engine(() => [6])), /CANDIDATE/);
  assert.throws(() => analyse("en-GB", [["a12345",[]]]), /WORD/);
  for (const read of [load, targets]) {
    assert.throws(() => read(__dirname,"../x"), /LOCALE/);
    assert.throws(() => read(__dirname,"__proto__"), /LOCALE/);
  }
});

test("Falsche Prüfsumme blockiert Auswertung vor dem Einlesen der Daten", t => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"hw-audit-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const suffix of ["", "-targets"]) fs.writeFileSync(path.join(dir,"en-GB"+suffix+".json"), "[]\n");
  assert.throws(() => load(dir, "en-GB"), /SAMPLE/);
  assert.throws(() => targets(dir, "en-GB"), /TARGETS/);
});

test("Eine andere Fuge im Zieltest bleibt unbewertet, Mehrfachzählung ist ausgeschlossen", () => {
  const rows = [["Silbentrennung", 6], ["Buchstaben", 5], ["Lernende", 4]];
  const res = tally("de-DE", rows, [[0,6],[1,4]]);
  assert.deepEqual([res.matched, res.alternate, res.unchanged], [1,1,1]);
  assert.throws(() => tally("de-DE", rows, [[0,6],[0,6]]), /HIT/);
  assert.throws(() => tally("de-DE", rows, [[0,1]]), /HIT/);
  assert.throws(() => classify([["Silbentrennung",[6]]],"de-DE",[[0,1]]), /OFFER/);
  assert.deepEqual(distinct([[0,6],[0,6],[1,6],[0,3]]), [[0,6],[1,6],[0,3]]);
});

test("Die Positionszuordnung berücksichtigt frühere Striche, Füllzeichen und Kontrolltext", () => {
  const name = "hyphenwise.v1.test";
  // Vor dem Einfügen bei 3 (Kontrolle), 10+2+3, 10+2+6+1+2+4 und 46 (Kontrolle).
  const namedRanges = [3,16,27,49].map((p,i) => ({ name, namedRangeId: String(i),
    ranges: [{ startIndex:p, endIndex:p+1, tabId:"x" }] }));
  const data = { documentStyle:{}, body:{content:[{}]}, namedRanges: { [name]: {namedRanges} } };
  const doc = { documentId:"copy",tabs:[{ tabId:"x",documentTab:data }] };
  const rows = [["abcdef"],["ghijkl"]];
  const plan = { base:10, end:28, planned:new Set([5,15]) };
  assert.deepEqual(assigned(rows,doc,plan,["a ","b "]),[[0,3],[1,4]]);
  plan.planned.delete(15);
  assert.throws(() => assigned(rows,doc,plan,["a ","b "]), /UNPLANNED/);
});

test("Messreihen enthalten keine Striche in ausgesparten Absätzen oder in der falschen Hälfte", () => {
  const run = { locale:"de-DE", scenario:"wide", profile:"balanced", skipped:[1],
    hits:[[0,2],[81,4]], planned:3, verified:2 };
  validateRun(run);
  for (const overrides of [{hits:[[40,3]]}, {hits:[[0,3],[0,4]]}, {verified:1},
    {scenario:"b",profile:"compact"}, {profile:"compact"}, {skipped:[2,2]}]) {
    assert.throws(() => validateRun({...run,...overrides}));
  }
});

test("Archiv der 15 realen Läufe bleibt mit Messbericht und Stichprobengrößen konsistent", () => {
  const metrics = require("../audit/language/metrics.json");
  const raw = fs.readFileSync(require.resolve("../audit/language/observations.json"));
  assert.equal(crypto.createHash("sha256").update(raw).digest("hex"), metrics.observationsSha256);
  const runs = JSON.parse(raw);
  assert.equal(runs.length, 15);
  runs.forEach(validateRun);
  for (const [locale, data] of Object.entries(metrics.results)) {
    const group = runs.filter(r => r.locale === locale);
    assert.deepEqual(group.map(r => r.scenario), ["wide","narrow","compact","a","b"]);
    assert.ok(group.every(r => r.pdfRestoredBytewise && r.ms.remove > 0));
    assert.equal(group.reduce((sum,r) => sum+r.verified,0), data.combined.verified);
    assert.equal(group.reduce((sum,r) => sum+r.hits.length,0), data.combined.sample);
    assert.equal(data.all.words, 2400);
    assert.equal(data.holdout.words, 480);
    assert.equal(data.all.reference-data.all.missing, data.all.offered-data.all.extra);
    assert.equal(data.focus.matched + data.focus.alternate + data.focus.unchanged, 1200);
    assert.ok(data.combined.wordsWithMark >= 1000);
  }
});
