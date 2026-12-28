// Read-only verification of the private, revision-bound Docs experiment.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {check} = require("./score.js");
const {line, offered} = require("./fresh.js");
const {preview, assigned, checkText} = require("./live.js");
const {verify, verifyMarkedPdf} = require("../roundtrip.js");
const {isDeepStrictEqual:same} = require("node:util");
const {languageDigest} = require("./regression.js");

const inputs = {
  de:"4e8183c813bcada5c31dbb4c588cd5628392ac04467e9923918c335dabe67274",
  en:"8a389a863a0eec96b6ab4fa91e17dd6919475d00289a34f9914b6697da2a2f5f"
};
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function count(rows,hits) {
  const cases = new Set(), positions = new Set();
  for (const [i,at] of hits) {
    check(Number.isInteger(i) && rows[i] && Number.isInteger(at) && at>=2 && at<=rows[i][0].length-2,"HIT");
    check(!positions.has(i+"/"+at),"DUPLICATE");
    positions.add(i+"/"+at);
    cases.add(i);
  }
  const tally = {surname:0,initial:0,given:0,place:0,control:0};
  for (const i of cases) {
    const group=rows[i][1];
    check(Object.hasOwn(tally,group),"GROUP");
    tally[group]++;
  }
  return tally;
}
async function inspect(dir,locale,input,set,clean,review=false) {
  check(["de-DE","en-US","en-GB"].includes(locale),"LOCALE");
  const lang = locale.slice(0,2);
  const bytes = fs.readFileSync(path.join(dir,lang+"-rows.json"));
  check(hash(bytes)===inputs[lang],"ROWS");
  const rows=JSON.parse(bytes), parts=rows.map(line);
  const read=stem=>JSON.parse(fs.readFileSync(stem+".json"));
  const pdf=stem=>fs.readFileSync(stem+".pdf");
  const before=read(input), baseline=pdf(input);
  let plan=await preview(rows,locale,"balanced",before,baseline,parts);
  const offers=offered(rows,locale);
  const result={locale,rows:rows.length,offers:count(rows,offers)};
  if(review) {
    // Limit this replay to the 400 test lines. Unrelated text is excluded.
    const family=new Set(fs.readFileSync(path.join(__dirname,"../../data/surnames.txt"),"utf8").trimEnd().split("\n"));
    const selected=new Set();
    let start=0;
    rows.forEach(([word,,,prefix],i)=>{
      if(family.has(word) && [...word].some((_,j)=>plan.planned.has(start+prefix.length+j))) selected.add(word);
      start+=parts[i].length+1;
    });
    result.protected=selected.size;
    plan=await preview(rows,locale,"balanced",before,baseline,parts,[...selected].join("\n"));
  }
  Object.assign(result,{planned:plan.plannedTotal,skipped:plan.skipped.length,samplePlanned:plan.planned.size});
  if (set) {
    const applied=read(set);
    const valid=await verifyMarkedPdf(applied,pdf(set));
    const prefixes=rows.map(r=>r[3]);
    const hits=assigned(rows,applied,plan,prefixes," ok.");
    checkText(set+".pdf",rows,hits,prefixes," ok.");
    const available=new Set(offers.map(pair=>pair.join("/")));
    check(hits.every(pair=>available.has(pair.join("/"))),"OFFER");
    Object.assign(result,{...valid,sample:hits.length,actual:count(rows,hits),hitsSha256:hash(JSON.stringify(hits))});
    check(result.actual.initial===0,"INITIAL");
    if (clean) {
      Object.assign(result,verify(before,applied,read(clean)));
      check(baseline.equals(pdf(clean)), "PDF_ROLLBACK");
      result.pdfRestored = true;
    }
  }
  return result;
}
function confirm(run, archive = require("./name-runs.json")) {
  check(archive.languageSha256===require("./name-rc2.json").languageSha256 && archive.profile==="balanced","VERSION");
  const matches=archive.runs.filter(r=>r.locale===run.locale && ("protected" in r)===("protected" in run));
  check(matches.length===1 && same(matches[0],run),"RESULT");
}
if(require.main===module) {
  const args=process.argv.slice(2);
  const compare=args.at(-1)==="--check";
  if(compare)args.pop();
  const [dir,locale,input,set,clean,mode] = args;
  inspect(dir,locale,input,set,clean,mode==="review").then(r=>{
    check(args.length<=6 && (!mode || mode==="review"),"MODE");
    if(compare) {
      check(languageDigest()===require("./name-rc2.json").languageSha256,"VERSION");
      confirm(r);
    }
    console.log(JSON.stringify(r));
  }).catch(e=>{
    console.error("Vergleich fehlgeschlagen", /^[A-Z_]{1,25}$/.test(e.message)?e.message:"INPUT");
    process.exitCode=1;
  });
}
module.exports={inspect, count, confirm};
