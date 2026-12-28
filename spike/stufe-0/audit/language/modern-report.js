// Word coverage of attested UK breaks. A printed break is positive evidence
// only. Other possible breaks are neither required nor counted as errors.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {execFileSync} = require("node:child_process");
const {isDeepStrictEqual:same} = require("node:util");
const {check} = require("./score.js");
const {languageDigest} = require("./regression.js");
const lock = require("./uk-modern-lock.json");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function baseline(root) {
  const folder = path.resolve(root, "src");
  check(languageDigest(folder)===require("./name-rc2.json").languageSha256,"BASELINE");
  return require(path.join(folder, "languages.js"));
}
function evaluate(rows, oldGB, newGB, us) {
  const words = new Set(rows.map(r=>r[0]));
  const results = rows.map(([w,p]) => [w,p,oldGB.breaks(w).includes(p),newGB.breaks(w).includes(p),us.breaks(w).includes(p)]);
  function metrics(data) {
    return { pairs:data.length, before:data.filter(r=>r[2]).length, after:data.filter(r=>r[3]).length,
      gained:data.filter(r=>!r[2] && r[3]).length, lost:data.filter(r=>r[2] && !r[3]).length };
  }
  const offered = h => [...words].reduce((n,w)=>n+h.breaks(w).length,0);
  return {words:words.size,...metrics(results),absentInUS:metrics(results.filter(r=>!r[4])),
    offeredBefore:offered(oldGB), offeredAfter:offered(newGB), decisionsSha256:hash(JSON.stringify(results))};
}
function vocabulary(dir, previous, current) {
  const raw = fs.readFileSync(path.join(dir,"british-english-large"));
  check(hash(raw)==="02f04d6521570c597c9a23f9c661d298892b325ae052e9c500eb85bcc35da6b5","SOURCE");
  const words = new Set(raw.toString().split(/\r?\n/).filter(w=>/^[a-z]{6,}$/.test(w)));
  const [oldGB,newGB,oldUS,newUS]=["en-GB","en-US"].flatMap(l=>[previous.select(l),current.select(l)]);
  const added=[];
  let changed=0,usChanges=0,lost=0,adjacent=0;
  for (const w of words) {
    const a=oldGB.breaks(w), b=newGB.breaks(w);
    if (!same(oldUS.breaks(w),newUS.breaks(w))) usChanges++;
    if (same(a,b)) continue;
    changed++;
    lost+=a.filter(p=>!b.includes(p)).length;
    for (const p of b.filter(x=>!a.includes(x))) {
      check(p>=2 && w.length-p>=3,"MARGIN");
      added.push([w,p]);
      if (a.some(i=>Math.abs(p-i)===1)) adjacent++;
    }
  }
  // Moby is a cross-check on a subset, not a British reference.
  const cross = JSON.parse(execFileSync("python3",["-B","-c",[
    "from uk_print import Path, checked, SOURCES, ZipFile, BytesIO, moby_index, json",
    "import sys",
    "with ZipFile(BytesIO(checked(Path(sys.argv[1])/'files.zip',SOURCES['files.zip']))) as f:",
    "    table=moby_index(f.read('mhyph.txt'))",
    "hits=[p in table[w] for w,p in json.load(sys.stdin) if w in table]",
    "print(json.dumps(dict(comparable=len(hits), supported=sum(hits))))",
  ].join("\n"),path.resolve(dir)],{cwd:__dirname,input:JSON.stringify(added)}));
  return {words:words.size,changed,added:added.length,lost,adjacent,usChanges,moby:cross,changesSha256:hash(JSON.stringify(added))};
}
function report(dir,root,refs) {
  const previous=baseline(root), current=require("../../src/languages.js");
  const result={languageSha256:languageDigest()};
  for (const part of ["dev","test"]) {
    const bytes=fs.readFileSync(path.join(dir,part+".json"));
    check(hash(bytes)===lock[part].sha256,"DATA");
    const rows=JSON.parse(bytes);
    const summary=evaluate(rows,previous.select("en-GB"),current.select("en-GB"),current.select("en-US"));
    check(summary.words===lock[part].words && summary.pairs===lock[part].pairs,"SIZE");
    result[part]=summary;
  }
  result.vocabulary=vocabulary(refs,previous,current);
  return result;
}
if (require.main===module) {
  const [dir,root,refs,mode]=process.argv.slice(2);
  const result=report(dir,root,refs);
  if (mode==="--check") check(same(result,require("./uk-modern-results.json")),"REGRESSION");
  console.log(JSON.stringify(result,null,2));
}
module.exports={baseline,evaluate,report};
