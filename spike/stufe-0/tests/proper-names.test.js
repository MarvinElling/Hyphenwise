"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/core.js");
const languages = require("../src/languages.js");
const { isName, ambiguousName } = require("../src/structure.js");
const { measure, read } = require("../audit/language/name-report.js");
const { languageDigest } = require("../audit/language/regression.js");
const previous = require("../audit/language/name-rc1.json");
const current = require("../audit/language/name-current.json");

function checkWord(locale, raw, target, protect) {
  for (const form of ["NFC", "NFD"]) {
    const text = raw.normalize(form), word = target.normalize(form), index = text.lastIndexOf(word);
    assert.ok(index >= 0);
    assert.equal(isName(locale,word,text,index), protect, raw);
    const found = core.findBreaks(text, languages.select(locale).hyphenator);
    if (protect) assert.ok(!found.some(t=>t.start>=index && t.start<index+word.length), raw);
    else assert.ok(found.some(t=>t.start===index),raw);
  }
}

test("Vornamen mit Partikel am Wortende, Initialen und Namenszusätze", () => {
  for (const prefix of ["Alexander", "Lena", "Ida", "Linda", "Klaus", "Jörg", "Marie-Luise",
    "Ute von der", "Frau van den", "Frau Dr. habil.", "Herr Dipl.-Ing.", "J.-P.", "A.", "A. B.", "A.B."]) {
    checkWord("de-DE",prefix+" Müller","Müller",true);
  }
  checkWord("de-DE","Fischer, Johannes","Fischer",true);
  checkWord("de-DE","Richter, Claudia","Richter",true);
  checkWord("de-DE","Richter, J.","Richter",true);
  checkWord("de-DE","A.\u00a0Müller","Müller",true);
  checkWord("de-DE","Familie von der Vogelweide","Vogelweide",true);
  for(const locale of ["en-US","en-GB"]) {
    for(const text of ["Linda Smithson","D. Smithson","Smithson, Michael","Alice Smithson"])
      checkWord(locale,text,"Smithson",true);
  }
});

test("Deutsche Artikel und Abkürzungen machen ein Folgewort nicht zum Namen",()=>{
  for (const [prefix, w] of [["Stadt der","Zukunft"],["Stadt der","Geschichte"],["Die Familie der","Kinder"],
    ["z. B.","Verfahren"], ["i. d. R.","Verwaltung"], ["u. U.","Änderungen"], ["Am","Sonntag"],
    ["Mit viel","Wissen"],["Frau Sommer und im","Sommer"],["Claudia\n","Fischer"]])
    checkWord("de-DE",prefix+" "+w,w,false);
  assert.equal(ambiguousName("de-DE","Mu\u0308ller"),true);
  assert.equal(ambiguousName("de-DE","Hyphenwise"),false);
});

test("Firmen, Doppelnamen, Ortsvarianten und die eigene Projektbezeichnung",()=>{
  for (const t of ["Müller-Lüdenscheidt","Fischer-Hoffenthaler","Kühlungsborn","Ludwigshafen",
    "Meißen","Meissen","Saarland","Kissingen","Fallingbostel","Hyphenwise","Microsoft","Siemens"])
    checkWord("de-DE",t,t,true);
  checkWord("de-DE","Beispielwerke GmbH","Beispielwerke",true);
  checkWord("de-DE","Beispielwerke GmbHaus","Beispielwerke",false);
  for (const locale of ["en-US","en-GB"]) {
    checkWord(locale,"Hyphenwise","Hyphenwise",true);
    checkWord(locale,"Exampleworks, Inc.","Exampleworks",true);
  }
});

test("Englische Überschriften unterscheiden Eigennamen von normalen Substantiven",()=>{
  for(const locale of ["en-US","en-GB"]) {
    for (const [prefix,w] of [["Privacy and","Security"],["The Guide to","Performance"],
        ["Terms and","Conditions"],["Science and","Technology"],["Research and","Development"]]) {
      checkWord(locale,prefix+" "+w,w,false);
    }
    checkWord(locale,"We invited Winterbottom","Winterbottom",true);
  }
});

test("Zuschreibungen und mehrdeutige englische Vornamen schützen Familiennamen",()=>{
  for(const locale of ["en-US","en-GB"]) {
    for (const [prefix, w] of [["Written by","Winterbottom"],["Edited by","Winterbottom"],
      ["According to","Shackleton"],["We heard from","Higginbotham"],["Mark","Winterbottom"],
      ["Bill","Shackleton"],["Grace","Winterbottom"]]) checkWord(locale,prefix+" "+w,w,true);
    checkWord(locale,"Will Technology","Technology",false);
    checkWord(locale,"Mark Attendance","Attendance",false);
    checkWord(locale,"Bill Payment","Payment",false);
    checkWord(locale,"Winterbottom, Bill","Winterbottom",true);
    checkWord(locale,"Shackleton, Mark","Shackleton",true);
  }
});

test("Ortsangaben nach Komma und gewöhnliche Bindestrichkomposita bleiben trennbar",()=>{
  for (const w of ["Hauptverwaltung","Vertretung"]) checkWord("de-DE",w+", München",w,false);
  for (const w of ["Sommer-Ferienprogramm","Winter-Schlussverkauf"])
    checkWord("de-DE",w,w.split("-")[1],false);
  for (const [prefix,w] of [["Die","Reisen"],["Beim","Niesen"],["Der","Schiffbauer"]]) {
    checkWord("de-DE",prefix+" "+w,w,false);
    checkWord("de-DE","Dr. "+w,w,true);
  }
});

test("Zusatzstichprobe misst vorhandene Angebote und Kontext getrennt",()=>{
  const {counts} = measure([["Müller","surname"],["Verfahren","control"]],"de-DE",core,languages);
  assert.deepEqual(counts.surname,{words:1,markedName:0,offered:1,inContext:0});
  assert.deepEqual(counts.control,{words:1,markedName:0,offered:1,inContext:1});
  assert.throws(()=>read(__dirname,"de"));
  assert.equal(previous.languageSha256,require("../audit/language/rc1-proposals.json").languageSha256);
  assert.equal(current.languageSha256,languageDigest());
  for(const [lang,v] of Object.entries(current.locales)){
    const a=previous.locales[lang].counts,b=v.counts;
    assert.equal(Object.values(b).reduce((sum,g)=>sum+g.words,0),lang==="de-DE"?3000:1500);
    for(const key of ["surname","given","place"]){
      assert.equal(a[key].words,b[key].words);
      assert.ok(b[key].offered<=a[key].offered);
      assert.equal(b[key].inContext,0);
    }
    assert.ok(b.control.offered>=a.control.offered-1);
    assert.equal(b.control.offered,b.control.inContext);
  }
});
