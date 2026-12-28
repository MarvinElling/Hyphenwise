// Optionaler Extremfall: alle Vorschläge übernommen, auch mehrdeutige Wörter.
// Die Vergleichsläufe benutzen die identischen Eingangs-PDFs. Hier wird nur die
// Übereinstimmung der beobachteten Striche mit den eingefrorenen Daten geprüft.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual:same } = require("node:util");
const { load, measure } = require("./fresh.js");
const { check } = require("./score.js");
const recorded = require("./rc1-proposals.json");
const meta = require("../../data/names.lock.json").review;

const sources = [
  ["de","de-DE",52,16282,16802,32927,28719],
  ["us","en-US",10,18286,15234,41143,30600],
  ["uk","en-GB",8,15744,11970,30582,39263],
];
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function summarize(dir) {
  const raw = fs.readFileSync(path.join(__dirname,"../../data/surnames.txt"));
  check(hash(raw)===meta.sha256,"INDEX");
  const names = new Set(raw.toString().trimEnd().split("\n"));
  const baseline = require("./fresh-runs.json");
  const runs=[];
  for(const [key,locale,count,firstMs,gateMs,applyMs,removeMs] of sources) {
    const rows = load(path.join(dir,"stichprobe"),locale);
    const read = tag => JSON.parse(fs.readFileSync(path.join(dir,"positionen",key+"-"+tag+"-facts.json")));
    const before = read("bal"), {result:r,hits,proposals} = read("review");
    const reference=baseline.runs.find(x=>x.locale===locale && x.profile==="balanced");
    check(reference && hash(JSON.stringify(before.hits))===reference.hitsSha256,"BASE");
    const categories={person:0,place:0,compound:0,control:0};
    const expected=before.hits.filter(([i])=>{
      const [word,type]=rows[i];
      if (!names.has(word.normalize("NFC"))) return true;
      categories[type]++;
      return false;
    });
    check(r.locale===locale && r.profile==="reviewed" && r.review.selected===count &&
      same(r.review.categories,categories) && expected.length+count===reference.sample &&
      r.review.before===reference.marks && r.marks+count===reference.marks &&
      r.planned===r.marks && r.sample===hits.length && !r.skipped.length &&
      hash(JSON.stringify(proposals))===recorded.proposals[locale].update &&
      same(expected,hits) && same(r.actual,measure(rows,hits)),"REVIEW");
    runs.push({locale,firstMs,gateMs,applyMs,removeMs,pages:r.pages,marks:r.marks,sample:hits.length,
      hitsSha256:hash(JSON.stringify(hits)),review:r.review,actual:r.actual});
  }
  return {version:1,build:"cfc24b88",languageSha256:recorded.languageSha256,indexSha256:meta.sha256,runs};
}
if(require.main===module){
  const report=summarize(process.argv[2]);
  if(process.argv[3]==="--check"){
    check(same(report,require("./review-runs.json")),"DRIFT");
    console.log("3 Läufe mit zusätzlicher Namensprüfung bestätigt.");
  }else console.log(JSON.stringify(report,null,2));
}
module.exports={summarize};
