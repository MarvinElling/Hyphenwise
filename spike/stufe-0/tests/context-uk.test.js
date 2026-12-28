"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { findBreaks } = require("../src/core.js");
const { select, locales } = require("../src/languages.js");
const { languageDigest } = require("../audit/language/regression.js");
const { evaluate } = require("../audit/language/modern-report.js");
const print = require("../audit/language/uk-modern-results.json");

test("Eine eindeutige Nennung schützt auch frühere und spätere Absätze, nur für diese Prüfung",()=>{
  for (const locale of locales) {
    const de=locale==="de-DE", word=de?"Buchenröder":"Clearingshaw";
    const pack=select(locale);
    assert.ok(findBreaks(word,pack.hyphenator).length);
    for(const cue of de ? ["Dr. med. ", "Familienname: ", "Frau Dr. Anna "] : ["Dr. ", "Family name: ", "Prof. Helen "]) {
      const paras=[word,cue+word.normalize("NFD"),word].map(text=>({text}));
      const h=pack.forDocument(paras);
      assert.ok(paras.every(({text})=>!findBreaks(text,h).some(x=>x.word.normalize("NFC")===word)));
      assert.ok(findBreaks(word.toLowerCase(),h).length);
      assert.equal(findBreaks(word,pack.forDocument([{text:word}])).length,1);
      assert.ok(!findBreaks(paras.map(p=>p.text).join(". "),pack.hyphenator)
        .some(t=>t.word.normalize("NFC")===word));
    }
    const label="Dr. "+word;
    for(const p of [{text:label,skip:"link"}, {text:" ".repeat(12000)+label},
       {text:(de?"the and ":"der und ")+label},{text:label+".example"}, {text:label+"@example.org"}])
      assert.equal(findBreaks(word,pack.forDocument([p])).length,1);
  }
});

test("Schwache Hinweise, Zitate und Mehrdeutiges sperren andere Absätze nicht",()=>{
  for (const [locale,items] of [
    ["de-DE",["A. Zeralindner","Jahresbericht (2025)","Foto: Sonnenuntergang","Liebe Leserinnen","Frau Sommer","Die Stadt der Geschichte"]],
    ["en-GB",["The General Assembly","Dear Colleagues","Annual Statement (2025)","Report by Clearingshaw"]]
  ]) {
    const h=select(locale).forDocument(items.map(text=>({text})));
    for (const text of items) {
      const word=text.split(" (")[0].split(" ").at(-1);
      assert.equal(h.isName(word,word,0),false,text);
    }
  }
  for(const [locale,word,text] of [["de-DE","Verfassung","Laut Verfassung"],["de-DE","Rechnung","Die Kosten laut Rechnung"],
     ["en-US","Department","Research by Department"],["en-GB","Development","Research and Development"]])
    assert.ok(findBreaks(text,select(locale).hyphenator).some(t=>t.word===word),text);
});

test("Jahreszahl allein genügt nicht, hebt aber eine echte Zuschreibung auch nicht auf",()=>{
  for(const locale of locales) {
    const de=locale==="de-DE", word=de?"Klosterwenger":"Stillengrove", h=select(locale).hyphenator;
    for (const prefix of de ? ["Herausgegeben von ","Übersetzung von "] :
        ["Written by ","Edited by ","According to "]) {
      for (const end of ["."," (2024)."," (2020a)."])
        assert.ok(!findBreaks(prefix+word+end,h).some(t=>t.word===word));
    }
    assert.ok(findBreaks(word+" (2024).",h).some(t=>t.word===word));
  }
});

test("Optionaler Schutz von Großanfängen einschließlich zitierter Wörter und Komposita",()=>{
  for(const locale of locales) {
    const h=select(locale,"",true).hyphenator;
    assert.deepEqual(findBreaks("„Nerivafalden“ (Documentation) Nerivafalden-derivation title-Nerivafalden",h),[]);
    assert.ok(findBreaks("documentation",h).length>0);
    assert.ok(findBreaks("Nerivafalden",select(locale).hyphenator).length>0);
  }
});

test("BSI §4.2, britische Zusatzstellen und geschützte Stammgrenzen",()=>{
  const gb=select("en-GB");
  for (const example of ["re-appear","trans-form","achieve-ment","loud-ness","neces-sary","excel-lent",
    "imper-fect","pris-tine","infor-mation","envi-ronment","effec-tive","produc-tivity","respon-sibility"]) {
    const word=example.replace("-","");
    assert.ok(gb.breaks(word).includes(example.indexOf("-")),example);
    assert.deepEqual(select("en-GB",word).breaks(word),[]);
  }
  for (const word of ["solemnness","solemnnesses"]) {
    assert.ok(gb.breaks(word).includes(6));
    assert.ok(!gb.breaks(word).includes(5));
  }
  assert.ok(!gb.breaks("legend").includes(3));
  assert.ok(!gb.breaks("cement").includes(3));
  assert.deepEqual(select("en-US").breaks("effective"), [2,5]);
});

test("Druckstichprobe ist versionsgebunden und zählt nur beobachtete Stellen",()=>{
  const h=breaks=>({breaks:()=>breaks});
  const sample=evaluate([["example",2],["example",4]],h([2]),h([2,4,5]),h([4]));
  assert.equal(sample.gained,1);
  assert.equal(sample.lost,0);
  assert.equal(sample.offeredAfter,3);
  assert.equal(sample.absentInUS.pairs,1);
  assert.equal(print.languageSha256,languageDigest());
  assert.equal(print.test.pairs,271);
  assert.equal(print.test.lost,0);
  assert.ok(print.test.after>print.test.before);
  assert.equal(print.vocabulary.usChanges,0);
  assert.equal(print.vocabulary.moby.comparable,print.vocabulary.moby.supported);
});
