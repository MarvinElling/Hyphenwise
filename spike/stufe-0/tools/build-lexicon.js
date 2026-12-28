// Erzeugt ein kompaktes Lexikon aus der eigenständigen WordNet-Ausgabe.
// Keine Daten oder Bewertungen aus den Sprachprüfungen einlesen.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
const source = "fea17d2f9656611334eac790e5d69e47645fa180c4aa481fb4cd9b3520754ca2";
const target = path.join(__dirname, "../src/wordnet.js");
const lock = path.join(__dirname, "../data/wordnet.lock.json");

// Produktive Zweitglieder. Eine beliebige Zerlegung in zwei Wörter genügt nicht.
const heads = new Set((
  "air arm ash back bag ball band bank bar base basket bath bean bear bed bell belt bench berry bird blade board "+
  "boat body book boot bowl box boy bread break brush bulb bus cake camp car card case cat chair child city class "+
  "clock cloth coat coffee court craft cream cup day desk dog door drop dust ear end eye face fall farm field finger "+
  "fire fish floor flower food foot frame fruit game garden gate glass ground gun hair hall hand hat head heart hill "+
  "home horse house knife land leaf life light line list lock mail man mark master mill milk moon mouth name night "+
  "note office oil out paper park path pen piece plane plant play point pot room rope sail school shop side sign skin "+
  "snow sound space star stick stone store street step table tea time town tree truck wall water way window wood work "+
  "worm yard blower bridge chain club engine maker keeper place stand track driver fighter worker player writer "+
  "walk watch wheel bottle train wing ray wear key guard string sheet match fly rack"
).split(" "));
const productive = new Set(("room house field bottle bag board paper shop book time town maker keeper player "+
  "foot light fish bird house bed houseboat desk bridge worker writer walker ship blower berry plant knife yard "+
  "coffee ware flower horse butter plate ray basket guard string truck stick stand path ball side lock box wear").split(" "));
const particles = new Set(("bail black blow break brown burn call check clean close cook cop cut drop dug fade fall "+
  "fold hand hang hide hold knock lay leave lock look mix pay print pull put read sell send shake shoot shut spin "+
  "stake strike take throw time try turn walk wash wear white wipe work").split(" "));
const ignore = new Set(("cupboard breakfast nowhere milline outline deadline headline together "+
  "someone goodbye forecast software hardware psychopath shylock ragout").split(" "));

function compile(raw) {
  if (hash(raw)!==source) throw Error("WordNet 3.0 data.noun stimmt nicht mit der freigegebenen Quelle überein");
  const lines=raw.toString("utf8").split("\n"), names=new Set(), nouns=new Map();
  for (const row of lines) {
    if (!/^\d{8} /.test(row)) continue;
    const [header,gloss] = row.split("|");
    const fields = header.split(" ");
    for (let i=0;i<parseInt(fields[3],16);i++) {
      const term=fields[4+i*2];
      if (/^[a-z]{3,24}$/.test(term)) {
        if (!nouns.has(term)) nouns.set(term,new Set());
        for (const part of gloss.toLowerCase().match(/[a-z]+/g)||[]) nouns.get(term).add(part);
      }
      if (fields[1]==="15" || fields[1]==="18") { // noun.location oder noun.person
        for (const part of term.split("_")) if (/^[A-Z][a-z]{5,23}$/.test(part)) names.add(part);
      }
    }
  }
  const known=[...names].filter(w=>!nouns.has(w.toLowerCase())).sort();
  const compounds=[];
  for (const [word,gloss] of nouns) {
    if (ignore.has(word)) continue;
    const candidates=[];
    for (let i=3;i<=word.length-3;i++) {
      if (nouns.has(word.slice(0,i)) && nouns.has(word.slice(i))) candidates.push(i);
    }
    if (candidates.length!==1) continue;
    const i=candidates[0], left=word.slice(0,i), right=word.slice(i);
    if (!heads.has(right)) continue;
    if (right==="out" ? !particles.has(left) :
        !(productive.has(right) || gloss.has(right) || gloss.has(left))) continue;
    compounds.push(left+"-"+right);
  }
  compounds.sort();
  const notice = lines.slice(0,29).map(s=>s.replace(/^\s*\d+\s*/,"").trimEnd()).join("\n");
  const text = "// Generated subset of WordNet 3.0. Modified by Hyphenwise, see tools/build-lexicon.js.\n/*\n"+notice+
    "\n*/\n(function(root){\n  \"use strict\";\n  const data = Object.freeze({\n    names: "+JSON.stringify(known.join(" "))+
    ",\n    compounds: "+JSON.stringify(compounds.join(" "))+
    "\n  });\n  if (typeof module === \"object\" && module.exports) module.exports = data;\n  else root.HyphenwiseWordnet = data;\n})(typeof globalThis !== \"undefined\" ? globalThis : this);\n";
  return { text, meta:{ source, sha256:hash(text), names:known.length, compounds:compounds.length } };
}
function verify() {
  const meta=JSON.parse(fs.readFileSync(lock,"utf8"));
  if(meta.source!==source || hash(fs.readFileSync(target))!==meta.sha256)throw Error("WordNet-Prüfsumme");
  return meta;
}
if(require.main===module) {
  const file=process.argv[2];
  if(file==="--check") console.log(verify());
  else {
    if(!file)throw Error("Pfad zur geprüften data.noun angeben");
    const {text,meta}=compile(fs.readFileSync(file));
    fs.writeFileSync(target,text);
    fs.writeFileSync(lock,JSON.stringify(meta,null,2)+"\n");
    console.log(meta);
  }
}
module.exports={compile,verify};
