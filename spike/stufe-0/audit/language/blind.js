// Zwei getrennte Urteile über die neue Stichprobe. Kein Netzwerk und kein
// Zugriff auf die Antworten der Engine bei Vorbereitung oder Auswertung.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { load } = require("./fresh.js");
const locales = ["de-DE","en-US","en-GB"];
const columns = ["ID","Language","Prefix","Word","Verdict","Allowed","Preferred","Notes"];
const hash = text => crypto.createHash("sha256").update(text).digest("hex");
const id = (locale,word) => "W"+hash(locale+"/"+word).slice(0,16);
const cue = prefix => prefix.replace(/^[0-9._ ]+/,"").trimEnd();
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);

function requireValid(value,code) {
  if (!value) throw Error(code);
}
function form(rows,locale,reader) {
  requireValid(locales.includes(locale) && ["A","B"].includes(reader),"FORM");
  const values = rows.map(([word,,,prefix]) => {
    requireValid(/^\p{L}+$/u.test(word) && ["","Stadt","city of","Dr."].includes(cue(prefix)),"DATA");
    return [id(locale,word),locale,cue(prefix),word,"","","",""];
  });
  const rank = item => hash(reader+":"+item[0]);
  values.sort((a,b)=>rank(a)<rank(b)?-1:rank(a)>rank(b)?1:0);
  return "\uFEFF"+[columns,...values].map(line=>line.join("\t")).join("\r\n")+"\r\n";
}
function positions(word,entry) {
  if (!entry) return [];
  requireValid(/^\p{L}+(?:-\p{L}+)+$/u.test(entry) && entry.replaceAll("-","")===word,"POSITION");
  let length=0;
  return entry.split("-").slice(0,-1).map(part=>length+=part.length);
}
function read(rows,locale,content) {
  const lines=content.replace(/^\uFEFF/,"").replace(/\r\n/g,"\n").split("\n");
  if (lines.at(-1)==="") lines.pop();
  requireValid(same(lines.shift().split("\t"),columns) && lines.length===rows.length,"SIZE");
  const answers=new Map();
  for(const line of lines) {
    const record=line.normalize("NFC").split("\t");
    const [key,lang,prefix,word,verdict,allowed,preferred]=record;
    requireValid(record.length===8 && lang===locale && !answers.has(key),"FIELDS");
    requireValid(["split","keep","unsure"].includes(verdict),"INCOMPLETE");
    const breaks=positions(word,allowed), best=positions(word,preferred);
    requireValid((verdict==="split")===!!breaks.length && best.every(p=>breaks.includes(p)),"VERDICT");
    answers.set(key,{prefix,word,verdict,breaks,best});
  }
  return rows.map(([word,,,prefix])=>{
    const key=id(locale,word), answer=answers.get(key);
    requireValid(answer && answer.word===word && answer.prefix===cue(prefix),"IDENTITY");
    return {key,...answer};
  });
}
function compare(rows,locale,first,second) {
  const a=read(rows,locale,first),b=read(rows,locale,second);
  const out={locale,forms:a.length,verdictAgreements:0,uncertain:0,bothSplit:0,
    sameAllowed:0,samePreferred:0,confirmed:0,review:[]};
  const counts=[{},{}];
  for(let i=0;i<a.length;i++){
    const left=a[i],right=b[i];
    for(const [side,v] of [left.verdict,right.verdict].entries()){
      counts[side][v]=(counts[side][v]||0)+1;
    }
    const match=left.verdict===right.verdict;
    if(match) out.verdictAgreements++;
    if(left.verdict==="unsure" || right.verdict==="unsure") out.uncertain++;
    if(match && left.verdict==="split") {
      out.bothSplit++;
      if(same(left.breaks,right.breaks)) out.sameAllowed++;
      if(left.best.length && same(left.best,right.best)) out.samePreferred++;
    }
    if(match && left.verdict!=="unsure" && same(left.breaks,right.breaks) && same(left.best,right.best)) out.confirmed++;
    else out.review.push(left.key);
  }
  const total=a.length**2;
  const chance=Object.keys(counts[0]).reduce((sum,key)=>sum+counts[0][key]*(counts[1][key]||0),0);
  out.kappa=chance===total?null:(out.verdictAgreements*a.length-chance)/(total-chance);
  return out;
}
if(require.main===module) {
  const [dir,action,folder,locale]=process.argv.slice(2);
  if(action==="--prepare" && folder && !locale) {
    const inputs=locales.map(lang=>[lang,load(dir,lang)]);
    fs.mkdirSync(folder,{mode:0o700});
    for(const reader of ["A","B"]) {
      const out=path.join(folder,reader);
      fs.mkdirSync(out,{mode:0o700});
      for (const [lang,rows] of inputs) fs.writeFileSync(path.join(out,lang+".tsv"),
        form(rows,lang,reader),{flag:"wx",mode:0o600});
    }
  } else if(action==="--compare" && folder && locales.includes(locale)) {
    const data=["A","B"].map(reader=>{
      const f=path.join(folder,reader,locale+".tsv");
      requireValid(fs.statSync(f).size<8000000,"INPUT");
      return fs.readFileSync(f,"utf8");
    });
    console.log(JSON.stringify(compare(load(dir,locale),locale,...data),null,2));
  } else throw Error("Use SAMPLE --prepare NEW_FOLDER or SAMPLE --compare FOLDER LOCALE");
}
module.exports={form,read,compare};
