"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {count, confirm, inspect} = require("../audit/language/name-live.js");
const archive = require("../audit/language/name-runs.json");

test("Die Zuordnung zählt Wörter je Gruppe und verwirft ungültige oder doppelte Treffer", async()=>{
  const rows=[["Testwort","control"],["Müller","surname"]];
  assert.deepEqual(count(rows,[[0,2],[0,4],[1,3]]),{surname:1,initial:0,given:0,place:0,control:1});
  for (const hit of [[-1,2],[2,2],[1,1],[1,5],[0,3.5],["0",2]]) assert.throws(()=>count(rows,[hit]));
  assert.throws(()=>count(rows,[[0,3],[0,3]]));
  assert.throws(()=>count([["Testwort","constructor"]],[[0,2]]));
  await assert.rejects(inspect(__dirname,"en","missing"),/LOCALE/);
});

test("Vier dokumentierte PDF-Prüfungen mit und ohne Zusatzliste sind getrennt nachprüfbar",()=>{
  assert.equal(archive.runs.length,4);
  const languages = new Set();
  for (const run of archive.runs) {
    confirm(run);
    languages.add(run.locale);
    assert.equal(run.rows,Object.values(archive.cases).reduce((a,b)=>a+b,0));
    assert.equal(run.skipped,0);
    assert.equal(run.actual.initial,0);
    assert.equal(run.offers.initial,0);
    assert.equal(run.marks,run.verifiedLineEnds);
    assert.equal(run.sample,Object.values(run.actual).reduce((a,b)=>a+b,0));
    for (const key of Object.keys(archive.cases)) {
      assert.ok(run.actual[key]<=run.offers[key] && run.offers[key]<=archive.cases[key]);
    }
    assert.ok(run.textMatches && run.tabsRestored && run.pdfRestored);
    assert.match(run.hitsSha256,/^[a-f\d]{64}$/);
    assert.throws(()=>confirm({...run,hitsSha256:""}),/RESULT/);
    assert.throws(()=>confirm(run,{...archive,languageSha256:""}),/VERSION/);
  }
  assert.deepEqual([...languages].sort(),["de-DE","en-GB","en-US"]);
  const [base,extra]=archive.runs.filter(r=>r.locale==="de-DE");
  assert.ok(extra.protected>0 && extra.actual.surname<base.actual.surname);
  assert.equal(base.sample-extra.sample,extra.protected);
  assert.equal(base.actual.control-extra.actual.control,1);
});
