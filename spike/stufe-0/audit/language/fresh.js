// Blind gezogene Zeilen für die Gegenprobe. Enthält weder Dokumentdaten noch Wörter.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { check } = require("./score.js");
const { preview, assigned, checkText } = require("./live.js");
const { verify, verifyMarkedPdf } = require("../roundtrip.js");
const core = require("../../src/core.js");
const languages = require("../../src/languages.js");
const hashes = {
  "de-DE":"4a954d6699ff70fda453bbee6d3533e8b4392695be074f7082aefb11c3adb3d9",
  "en-US":"e60172df47c086ae6f8982ba92b6439ed6644db42ae631fc1185b7ce12d87426",
  "en-GB":"b19c2e54041b181fb034108081a7111b5ff81a086745f401eddeb185bdcd82dc",
};
function load(dir, locale) {
  check(Object.hasOwn(hashes, locale),"LOCALE");
  const raw = fs.readFileSync(path.join(dir,locale+".json"));
  check(crypto.createHash("sha256").update(raw).digest("hex") === hashes[locale],"DATA");
  const rows = JSON.parse(raw);
  check(rows.length === 1200 && new Set(rows.map(r => r[0].toLowerCase())).size === 1200,"SIZE");
  return rows;
}
const line = ([word,,,prefix]) => prefix+word+" ok.";
function measure(rows, hits) {
  const values = { compound:{ total:0,exact:0,adjacent:0,other:0,whole:0 },
    person:{total:0,split:0,withCue:0},place:{total:0,split:0,withCue:0},
    control:{total:0,split:0,unlisted:0} };
  const maps = rows.map(()=>[]);
  for (const [i,p] of hits) {
    check(Number.isInteger(i) && Number.isInteger(p) && p>=2 && rows[i] && p<=rows[i][0].length-2 &&
      !maps[i].includes(p),"HIT");
    maps[i].push(p);
  }
  rows.forEach(([,group,at,prefix,ref],i)=>{
    const a=maps[i], v=values[group];
    v.total++;
    if (group==="compound") {
      if (a.includes(at)) v.exact++;
      if (a.some(p=>Math.abs(p-at)===1)) v.adjacent++;
      if (a.some(p=>Math.abs(p-at)>1)) v.other++;
      if (!a.length) v.whole++;
    } else if (a.length) {
      v.split++;
      if (group==="control") v.unlisted+=a.filter(p=>!ref.includes(p)).length;
      else if (/Dr\. |Stadt |city of /.test(prefix)) v.withCue++;
    }
  });
  return values;
}
function offered(rows, locale) {
  const h=languages.select(locale).hyphenator;
  return rows.flatMap((r,i)=>core.findBreaks(line(r),h)
    .flatMap(w=>w.breaks.map(p=>[i,p-r[3].length])));
}
async function main(){
  const [dir,locale,profile,input,set,clean,file]=process.argv.slice(2);
  const rows=load(dir,locale);
  const parts=rows.map(line);
  if(profile==="--text")return process.stdout.write(parts.join("\n")+"\n");
  const proposals=offered(rows,locale);
  const result={locale,offers:measure(rows,proposals)};
  if(input) {
    const read=stem=>JSON.parse(fs.readFileSync(stem+".json"));
    const before=read(input);
    const pdfInput=fs.readFileSync(input+".pdf");
    let plan=await preview(rows,locale,profile==="reviewed"?"balanced":profile,before,pdfInput,parts);
    if (profile==="reviewed"){
      const family=new Set(fs.readFileSync(path.join(__dirname,"../../data/surnames.txt"),"utf8").trimEnd().split("\n"));
      // Gleiche freiwillige Auswahl wie im Zusatztest. Erst im Nachhinein
      // die Wortklassen auswerten. Kein Zugriff auf die Soll-Trennstelle.
      const selected=[], categories={person:0,place:0,compound:0,control:0};
      let start=0;
      rows.forEach(([word,group,,prefix],i)=>{
        if(family.has(word.normalize("NFC"))&&[...word].some((_,j)=>plan.planned.has(start+prefix.length+j))) {
          selected.push(word);
          categories[group]++;
        }
        start+=parts[i].length+1;
      });
      result.review={before:plan.plannedTotal,selected:selected.length,categories};
      plan=await preview(rows,locale,"balanced",before,pdfInput,parts,selected.join("\n"));
    }
    Object.assign(result,{profile,planned:plan.plannedTotal,skipped:plan.skipped});
    if(set){
      const applied=read(set);
      const {marks}=verify(before,applied,read(clean));
      const pdf=await verifyMarkedPdf(applied,fs.readFileSync(set+".pdf"));
      const prefixes=rows.map(r=>r[3]);
      const hits=assigned(rows,applied,plan,prefixes," ok.");
      checkText(set+".pdf",rows,hits,prefixes," ok.");
      const available=new Set(proposals.map(pair=>pair.join("/")));
      check(hits.every(pair=>available.has(pair.join("/"))),"OFFER");
      Object.assign(result,{marks,pages:pdf.pages,sample:hits.length,actual:measure(rows,hits)});
      if (file) fs.writeFileSync(file,JSON.stringify({result,hits,proposals})+"\n",{flag:"wx"});
    }
  }
  console.log(JSON.stringify(result));
}
if(require.main===module)main().catch(e=>{
  console.error("Vergleich fehlgeschlagen", /^[A-Z_]{1,25}$/.test(e.message)?e.message:"INPUT");
  process.exitCode=1;
});
module.exports={load,line,measure,offered};
