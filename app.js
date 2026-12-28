"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const en = document.documentElement.lang === "en";
  const samples={"de-DE":"Schifffahrt","en-US":"universities","en-GB":"universities"};
  const tr = (de,english) => en ? english : de;
  const input=$("word"), pack=$("language");
  function unavailable() {
    $("demo").hidden=true;
    $("fallback").hidden=false;
    $("fallback").textContent=tr("Sprachpaket nicht geladen. Bitte lade die Seite erneut oder prüfe die lokalen Dateien.",
      "Language pack unavailable. Reload the page or check the local files.");
  }
  if(typeof globalThis.Hyphenwise?.analyseWord!=="function") { unavailable(); return; }
  let edited=false;
  function run(event) {
    event?.preventDefault();
    try {
      const r=Hyphenwise.analyseWord(input.value.trim(),pack.value);
      const adjacent=r.breaks.some((at,i)=>i>0 && at===r.breaks[i-1]+1);
      let text=r.word;
      if(adjacent) text=r.breaks.map(i=>r.word.slice(0,i)+"-"+r.word.slice(i)).join(" / ");
      else for(const i of [...r.breaks].reverse()) text=text.slice(0,i)+"·"+text.slice(i);
      $("marked").textContent=text;
      $("note").textContent = r.possibleName ? tr("Möglicher Eigenname. Das Wort bleibt ganz.","Possible name. The word stays whole.") :
        r.ambiguousName ? tr("Dieses Wort kann auch ein Name sein. Nach „Dr.“ bleibt es im Dokument ganz.",
          "This word can also be a name. After “Dr.” it stays whole in a document.") :
        r.boundary ? tr("Erkannte Wortfuge bei ","Compound boundary at ")+r.word.slice(0,r.boundary)+"-"+r.word.slice(r.boundary) :
        adjacent ? tr("Alternative Zeilenumbrüche. Wähle pro Wort nur eine Stelle.",
          "Alternative line breaks. Choose only one per word.") :
        r.breaks.length ? tr("Die Punkte markieren mögliche Trennstellen.","Dots mark possible line breaks.") :
        tr("Keine Trennung vorgeschlagen. Kurze Wörter bleiben ganz.","No break suggested. Short words stay whole.");
    } catch (e) {
      if (e?.message!=="HW_WORD") return unavailable();
      $("marked").textContent="";
      $("note").textContent=tr("Bitte ein einzelnes Wort mit höchstens 128 Buchstaben eingeben.",
        "Enter one word with at most 128 letters.");
    }
  }
  $("demo").addEventListener("submit",run);
  pack.addEventListener("change",()=>{
    if(!edited) input.value=samples[pack.value];
    run();
  });
  input.addEventListener("input",()=>{edited=true;$("marked").textContent="";$("note").textContent="";});
  $("demo").hidden=false;
  $("fallback").hidden=true;
  run();
})();
