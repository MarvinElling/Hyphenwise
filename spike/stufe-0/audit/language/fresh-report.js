// Neun verifizierte, private Läufe. In Git bleiben ausschließlich Zählungen,
// Kennungen und die Prüfsumme der beobachteten Positionspaare.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual:same } = require("node:util");
const { load, measure } = require("./fresh.js");
const recorded = require("./rc1-proposals.json");
const { check } = require("./score.js");

const sources = [
  ["de","de-DE",[[13627,33726,30709],[19087,37064,18200],[20593,32902,21750]]],
  ["us","en-US",[[16656,31767,26897],[18078,28533,21562],[17778,31655,27650]]],
  ["uk","en-GB",[[14575,34287,28131],[20101,33954,20624],[18677,39178,24900]]],
];
const builds = [["base","e4be8830","compact"],["set","e5a33834","compact"],["bal","4ba92182","balanced"]];

function summarize(dir) {
  const runs=[];
  for(const [key,locale,times] of sources) {
    const rows=load(path.join(dir,"stichprobe"),locale);
    for(const [i,[tag,build,profile]] of builds.entries()) {
      const file=path.join(dir,"positionen",key+"-"+tag+"-facts.json");
      const {result:r,hits,proposals}=JSON.parse(fs.readFileSync(file,"utf8"));
      const actual=measure(rows,hits);
      const positions=new Set(proposals.map(p=>p.join("/")));
      const digest = crypto.createHash("sha256").update(JSON.stringify(proposals)).digest("hex");
      check(digest===recorded.proposals[locale][i ? "update" : "base"] && r.locale===locale && r.profile===profile &&
        same(actual,r.actual) && same(r.offers,measure(rows,proposals)) && !r.skipped.length &&
        r.sample===hits.length && r.planned===r.marks && r.marks>=hits.length &&
        new Set(hits.map(p=>p[0])).size===hits.length && hits.every(p=>positions.has(p.join("/"))),"RUN");
      const [gateMs,applyMs,removeMs]=times[i];
      runs.push({build,locale,profile,gateMs,applyMs,removeMs,pages:r.pages,marks:r.marks,sample:hits.length,
        hitsSha256:crypto.createHash("sha256").update(JSON.stringify(hits)).digest("hex"),actual});
    }
  }
  return {version:1,languageSha256:recorded.languageSha256,runs};
}

if (require.main===module) {
  const report=summarize(process.argv[2]);
  if (process.argv[3]==="--check") {
    check(same(report,require("./fresh-runs.json")),"DRIFT");
    console.log("9 Läufe, Positionsprüfsummen und Wortgruppen bestätigt.");
  } else console.log(JSON.stringify(report,null,2));
}
module.exports={summarize};
