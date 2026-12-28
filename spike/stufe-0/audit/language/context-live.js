// Compare the previous and current planner on the exact same private Docs
// snapshot. Count only the supplied rows, independently check the final PDF.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual:same } = require("node:util");
const {check} = require("./score.js");
const {line} = require("./fresh.js");
const {preview,assigned,checkText} = require("./live.js");
const {verify,verifyMarkedPdf} = require("../roundtrip.js");
const {baseline} = require("./modern-report.js");
const {languageDigest} = require("./regression.js");
const hashes = { de:"6350f6080bf29dbab63f4928b03825b11929ab8778a8cd691b66e3764110f9c0",
  en:"f3a9dc6046f276ca2f3522e8cc51c80a9c62a62cf68b9ae16926cd0e28cf647a" };
const hash = data=>crypto.createHash("sha256").update(data).digest("hex");
function count(rows,hits) {
  const byGroup = {}, seen=new Set();
  for (const [i,at] of hits) {
    check(Number.isInteger(i) && rows[i] && !seen.has(i) && Number.isInteger(at) && at>=2 &&
      at<=rows[i][0].length-2,"HIT");
    seen.add(i);
    const [,group,target]=rows[i];
    check(["earlier","later","anchor","credit","alone","control","modern","focus","pairedName","pairedControl"].includes(group),"GROUP");
    byGroup[group]=(byGroup[group]||0)+1;
    if (["modern","focus"].includes(group) && at===target) byGroup[group+"Exact"]=(byGroup[group+"Exact"]||0)+1;
  }
  return {sample:hits.length,byGroup,hitsSha256:hash(JSON.stringify(hits))};
}
function predicted(rows,plan) {
  let start=0;
  const hits=[];
  for(const [i,row] of rows.entries()) {
    const [word,,,prefix]=row;
    for(let p=1;p<word.length;p++) if(plan.planned.has(start+prefix.length+p)) hits.push([i,p]);
    start+=line(row).length+1;
  }
  check(hits.length===plan.planned.size,"OUTSIDE_WORD");
  return {planned:plan.plannedTotal,skipped:plan.skipped.length,...count(rows,hits)};
}
async function inspect(dir,root,locale,input,set,clean,capitals=false) {
  check(["de-DE","en-US","en-GB"].includes(locale),"LOCALE");
  const lang=locale.slice(0,2);
  const bytes=fs.readFileSync(path.join(dir,lang+"-rows.json"));
  check(hash(bytes)===hashes[lang],"ROWS");
  const rows=JSON.parse(bytes), parts=rows.map(line);
  const read=stem=>JSON.parse(fs.readFileSync(stem+".json"));
  const pdf=stem=>fs.readFileSync(stem+".pdf");
  const before=read(input), source=pdf(input);
  const old=baseline(root).select(locale);
  const names=new Set(fs.readFileSync(path.join(__dirname,"../../data/surnames.txt"),"utf8").split("\n"));
  const isolated={};
  for (const [w,group] of rows) {
    if (["modern","focus","control","pairedControl"].includes(group)) continue;
    check(!names.has(w) && !old.hyphenator.isName(w),"KNOWN_NAME");
    if (old.breaks(w).length) isolated[group]=(isolated[group]||0)+1;
  }
  const last=require(path.resolve(root,"audit/language/live.js"));
  const args=[rows,locale,"balanced",before,source,parts];
  const previous=predicted(rows,await last.preview(...args));
  const plan=await preview(...args,"",capitals);
  const result={locale,capitals,rows:rows.length,isolated,previous,current:predicted(rows,plan)};
  for(const group of ["anchor","earlier","later","credit","pairedName",...(capitals?["alone","control","pairedControl"]:[])])
    check(!result.current.byGroup[group],"PROTECTION");
  if(set) {
    const applied=read(set);
    const hits=assigned(rows,applied,plan,rows.map(r=>r[3])," ok.");
    checkText(set+".pdf",rows,hits,rows.map(r=>r[3])," ok.");
    Object.assign(result,await verifyMarkedPdf(applied,pdf(set)),{actual:count(rows,hits)});
    if (clean) {
      Object.assign(result,verify(before,applied,read(clean)));
      check(source.equals(pdf(clean)), "PDF_ROLLBACK");
      result.pdfRestored = true;
    }
  }
  return result;
}
function confirm(result,archive=require("./context-runs.json")) {
  check(archive.languageSha256===languageDigest() && archive.profile==="balanced","VERSION");
  const matches=archive.runs.filter(r=>r.locale===result.locale && r.capitals===result.capitals);
  check(matches.length===1 && same(result,matches[0]),"RESULT");
}
if(require.main===module) {
  const args=process.argv.slice(2);
  const [dir,root,locale,input,set,clean]=args.filter(a=>!a.startsWith("--"));
  inspect(dir,root,locale,input,set,clean,args.includes("--capitals")).then(r=>{
    if(args.includes("--check"))confirm(r);
    console.log(JSON.stringify(r));
  }).catch(e=>{console.error("Prüfung fehlgeschlagen",/^[A-Z_]{1,25}$/.test(e.message)?e.message:"INPUT");process.exitCode=1;});
}
module.exports={inspect,confirm,count,predicted};
