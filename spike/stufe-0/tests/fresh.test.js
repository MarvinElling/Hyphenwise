"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { measure, offered } = require("../audit/language/fresh.js");
const archived = require("../audit/language/rc1-proposals.json");
const report = require("../audit/language/fresh-runs.json");

test("Die neue Stichprobe trennt Fugen, Namenskontext und Kontrollwörter",()=>{
  const rows=[
    ["Gartenhaus","compound",6,"0001. ",6],["Wetter","person",3,"0002. Dr. ",null],
    ["Beispielstadt","place",5,"0003. Stadt ",null],["Verfahren","control",3,"0004. ",[3,6]],
  ];
  const actual=measure(rows,offered(rows,"de-DE"));
  assert.equal(actual.compound.exact,1);
  assert.equal(actual.person.split+actual.place.split,0);
  assert.equal(actual.control.split,1);
  assert.equal(actual.control.unlisted,0);
  assert.equal(measure(rows,[[1,3]]).person.withCue,1);
  for(const hits of [[[4,4]],[[0,3],[0,3]],[[2,1]],[[2,14]]])assert.throws(()=>measure(rows,hits),/HIT/);
});

test("Die neun Live-Läufe sind vollständig und stammen aus der dokumentierten Sprachversion",()=>{
  assert.equal(report.languageSha256,archived.languageSha256);
  assert.equal(archived.languageSha256,"b04147ecb95bf1985b726a0ec8b61e7de413c7ad0c045e9078930a52725ffba7");
  assert.equal(report.runs.length,9);
  for(const locale of ["de-DE","en-US","en-GB"]) {
    const runs=report.runs.filter(r=>r.locale===locale);
    assert.deepEqual(runs.map(r=>r.profile),["compact","compact","balanced"]);
    for(const [i,r] of runs.entries()){
      const {compound:c,person:p,place:l,control:w}=r.actual;
      assert.deepEqual([c.total,p.total,l.total,w.total],[400,200,200,400]);
      assert.equal(c.exact+c.adjacent+c.other+c.whole,c.total);
      assert.equal(r.sample,400-c.whole+p.split+l.split+w.split);
      assert.ok(r.marks>=r.sample && r.gateMs>0 && r.applyMs>0 && r.removeMs>0);
      assert.match(r.hitsSha256,/^[a-f0-9]{64}$/);
      if(i)assert.equal(p.withCue+l.withCue,0);
    }
  }
});

test("Freiwilliger Namensabgleich dokumentiert Treffer und verlorene reguläre Trennungen getrennt",()=>{
  const review = require("../audit/language/review-runs.json");
  assert.equal(review.languageSha256,archived.languageSha256);
  assert.equal(review.indexSha256,require("../data/names.lock.json").review.sha256);
  assert.deepEqual(review.runs.map(r=>r.locale),["de-DE","en-US","en-GB"]);
  for(const run of review.runs){
    const base=report.runs.find(r=>r.locale===run.locale && r.profile==="balanced");
    const {selected,categories}=run.review;
    assert.equal(selected,Object.values(categories).reduce((a,b)=>a+b,0));
    assert.equal(base.sample-run.sample,selected);
    assert.equal(base.marks-run.marks,selected);
    for(const key of ["person","place","control"]){
      assert.equal(run.actual[key].split+categories[key],base.actual[key].split);
    }
    assert.equal(run.actual.compound.whole,base.actual.compound.whole+categories.compound);
    assert.ok(run.actual.control.unlisted<=base.actual.control.unlisted);
  }
  assert.equal(review.runs.reduce((n,r)=>n+r.marks,0),2298);
});
