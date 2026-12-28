"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { evaluate } = require("../audit/language/independent-rc3.js");
const { measure } = require("../audit/language/independent-uk-layout.js");
const followup = require("../audit/language/independent-followup.js");
const { count, predicted, confirm } = require("../audit/language/context-live.js");
const archive = require("../audit/language/context-runs.json");

test("Gegenprobe mit 447 vorab festgelegten Namenszeilen und 249 UK-Wörtern",()=>{
  const results=evaluate(path.resolve(__dirname,".."),{check:true});
  assert.equal(results.digest,"2019634c601c12195515a50bffe3ff9206b54bfef6cb2d1f413258fba7563329");
  for(const [locale,result] of Object.entries(results.contexts)) {
    assert.ok(result.names.now>=(locale==="de-DE"?29:31));
    assert.ok(result.controls.now>=result.controls.rc2);
  }
  assert.equal(results.british.words,249);
  assert.deepEqual(results.british.removed,[]);
});

test("Neue Satzpaare prüfen immer die markierte Stelle und die Sprachvariante",()=>{
  const result=followup.evaluate(path.resolve(__dirname,".."));
  assert.equal(result.digest,"c6c44b21b25d55e46c7d106687c25e77f85eb90c39466bd4a01479e51fe459f1");
  for (const [locale,{current}] of Object.entries(result.locales)) {
    assert.equal(current.controlsOffered,16);
    assert.ok(current.bothCorrect>=(locale==="de-DE"?13:16));
  }
});

test("Alternative UK-Stellen ergeben bei 120 Breiten pro Wort höchstens eine Trennung",()=>{
  const data=measure(path.resolve(__dirname,".."));
  for (const profile of ["balanced","compact"]) {
    assert.equal(data[profile].scenarios,1440);
    assert.ok(data[profile].split>0);
  }
});

test("Zuordnung und Grenzen der gemessenen Trennstellen",()=>{
  const rows=[["effective","focus",5,"0001. "],["research","modern",3,"0002. "]];
  for(const hits of [[[0,1]],[[2,2]],[[0,5],[0,6]],[[1,7]],[[0,3.5]]])
    assert.throws(()=>count(rows,hits), /HIT/);
  const hits=count(rows,[[0,5],[1,2]]);
  assert.deepEqual(hits.byGroup,{focus:1,focusExact:1,modern:1});
  assert.throws(()=>predicted(rows,{planned:new Set([1])}),/OUTSIDE_WORD/);
  assert.throws(()=>confirm({...archive.runs[0],pages:0}),/RESULT/);
  assert.throws(()=>confirm(archive.runs[0],{...archive,languageSha256:""}),/VERSION/);
});

test("Sechs Live-Läufe sind vollständig und trennen Standard und Zusatzschutz",()=>{
  assert.equal(archive.runs.length,6);
  for(const locale of ["de-DE","en-GB","en-US"]) {
    const pair = archive.runs.filter(run=>run.locale===locale);
    assert.deepEqual(pair.map(r=>r.capitals),[false,true]);
    const [normal, strict]=pair;
    assert.deepEqual(normal.previous,strict.previous);
    for(const run of pair) {
      confirm(run);
      assert.equal(run.rows,412);
      assert.equal(run.current.skipped,0);
      assert.equal(run.previous.skipped,0);
      assert.equal(run.actual.hitsSha256,run.current.hitsSha256);
      assert.equal(run.current.planned,run.verifiedLineEnds);
      assert.equal(run.marks,run.verifiedLineEnds);
      assert.ok(run.textMatches && run.tabsRestored && run.pdfRestored);
      const groups=run.actual.byGroup;
      for(const name of ["anchor","earlier","later","credit","pairedName"])assert.ok(!groups[name]);
      assert.equal(run.actual.sample,Object.entries(groups)
        .reduce((n,[k,v])=>k.endsWith("Exact")?n:n+v,0));
    }
    for (const name of ["alone","control"]) {
      assert.ok(normal.actual.byGroup[name]>0);
      assert.equal(normal.actual.byGroup[name],normal.previous.byGroup[name]);
      assert.ok(!strict.actual.byGroup[name]);
    }
    for(const name of ["modern","focus","modernExact","focusExact"])
      assert.equal(normal.actual.byGroup[name],strict.actual.byGroup[name]);
    assert.ok(!strict.actual.byGroup.pairedControl);
  }
});
