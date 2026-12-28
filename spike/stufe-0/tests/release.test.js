"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { documentApp } = require("./document-app.js");
const { boundary, isName } = require("../src/structure.js");

test("Auftragsabbruch nach Verbindungsabbruch vergibt weder Schreibrechte noch neue Kopieraufträge", () => {
  const d = documentApp();
  const id = d.state.id;
  d.api.WORKSPACE_RELEASE_ = true;
  const drive = d.api.Drive.Files;
  const copy = drive.copy;
  drive.copy = (...a) => { copy(...a); throw Error("offline"); };
  d.api.createWorkingCopy("first");
  const state = d.api.getWorkspace();
  assert.ok(state.pending);
  assert.throws(()=>d.api.abandonCopy("first"), /HW_CONFLICT/);
  const next = d.api.abandonCopy(state.ticket);
  assert.ok(!next.pending && next.ticket!==state.ticket && !next.url);
  assert.throws(()=>d.api.abandonCopy(state.ticket), /HW_CONFLICT/);
  drive.copy=copy;
  d.api.createWorkingCopy(state.ticket);
  assert.equal(d.files.size,1);
  const [unconfirmed] = d.files.keys();
  d.state.id = unconfirmed;
  assert.equal(d.api.getSnapshot().writable,false);
  assert.ok(d.api.createWorkingCopy("first").message);
  d.state.id=id;
  const ready=d.api.createWorkingCopy(next.ticket);
  assert.ok(ready.url && !ready.outdated);
  assert.equal(d.files.size,2);
  d.state.version++;
  assert.equal(d.api.getWorkspace().outdated,true);
  assert.equal(d.state.edits,0);
});

test("Auch im Release braucht ein Schreibziel Beleg, Drive-Merkmale und aktuellen Privatstatus", () => {
  const d=documentApp();
  d.api.WORKSPACE_RELEASE_=true;
  const id=d.state.id, ready=d.api.createWorkingCopy("first");
  const copy=ready.url.split("/")[5], file=d.files.get(copy);
  d.state.id=copy;
  const g=d.guard();
  assert.equal(d.api.getSnapshot().writable,true);
  file.shared=true;
  assert.throws(()=>d.set([3],g),/HW_COPY/);
  file.shared=false;
  d.account.clear();
  assert.throws(()=>d.set([3],g),/HW_COPY/);
  d.state.id=id;
  assert.throws(()=>d.set([3],g),/HW_COPY/);
  assert.equal(d.state.edits,0);
});

test("Wortfuge ist bevorzugte Grenze nur bei passenden Gliedern",()=>{
  for (const [left,right] of [["Kinder","garten"],["Bundes","regierung"],["Kranken","versicherung"],
    ["Daten","verarbeitung"],["Arbeits","gemeinschaft"],["Schiff","fahrt"],["Kranken","kasse"],
    ["Spiel","platz"],["Feuer","wehr"],["Müll","werk"]]) {
    for(const form of ["NFC","NFD"]) assert.equal(boundary("de-DE",(left+right).normalize(form)),left.normalize(form).length);
  }
  for(const w of ["Gedanken","Gemeinschaft","Werbung","Verfahren","beachten"]) assert.equal(boundary("de-DE",w),-1);
});

test("Titel, Initialen und Namenszusätze greifen auch bei unbekannten Familiennamen",()=>{
  for (const p of ["Herr J.-P. ","Frau von ","Herr J. von ","Frau Dr. h. c. ","Frau von der ","Prof. Dr. med. "]) {
    const name="Beispieldorf";
    assert.ok(isName("de-DE",name,p+name,p.length),p);
  }
  for (const w of ["Wetter","Speicher","Gemeinde","Sommer","Verfahren"]) {
    assert.ok(!isName("de-DE",w,w));
    assert.ok(isName("de-DE",w,w+", Max"));
    assert.ok(isName("de-DE",w,"Frau "+w,5));
  }
});

test("Während der Prüfung verlorene Privatsphäre sperrt Setzen, Export, Abschluss und Rücknahme", () => {
  for (const step of ["apply","export","confirm","remove"]) {
    for(const revoke of [f=>{f.shared=true;},f=>{f.trashed=true;},f=>{f.appProperties.hwJob="other";}]) {
      const d=documentApp();
      d.api.WORKSPACE_RELEASE_=true;
      d.state.id=d.api.createWorkingCopy("first").url.split("/")[5];
      const guard=d.guard();
      if(step!=="apply")d.set([3],guard);
      const token=d.api.countLeftovers().guard;
      const before=d.state.journal;
      const docs=d.api.Docs.Documents, get=docs.get;
      docs.get=(...a)=>{const r=get(...a);revoke(d.files.get(d.state.id));return r;};
      d.state.pdf=()=>Buffer.from("pdf");
      const action={apply:()=>d.set([3],guard),export:()=>d.api.exportPdf(token),
        confirm:()=>d.api.confirmRun(token,1),remove:()=>d.api.removeHyphens(null,token)};
      assert.throws(action[step],/HW_COPY/,step);
      assert.equal(d.state.journal,before);
      assert.equal(d.state.edits,step==="apply"?0:1);
      assert.equal(d.state.deletions,0);
    }
  }
});

test("Absturz beim Abschluss der Kopie hinterlässt niemals einen freigegebenen, abbrechbaren Auftrag", () => {
  for (const phase of ["ready", "receipt"]) {
    const d = documentApp();
    d.api.WORKSPACE_RELEASE_=true;
    const props = d.api.PropertiesService.getUserProperties(), save = props.setProperty;
    props.setProperty=(k,v)=>{
      if(phase==="ready"?JSON.parse(v).phase==="ready":k.startsWith(d.api.COPY_KEY_))throw Error("Abbruch");
      return save(k,v);
    };
    assert.ok(d.api.createWorkingCopy("first").message);
    props.setProperty=save;
    const state=d.api.getWorkspace();
    if(phase==="ready") {
      assert.ok(state.pending);
      d.api.abandonCopy(state.ticket);
    }
    assert.ok(!d.api.getWorkspace().url);
    d.state.id=[...d.files.keys()][0];
    assert.equal(d.api.getSnapshot().writable,false);
    assert.throws(()=>d.set(),/HW_COPY/);
  }
});

test("PDF-Speicherung verlangt bestätigte Revision und exakte Bytes. Verlorene Antwort dupliziert keine Datei", () => {
  const d=documentApp();
  d.allow();
  const g=d.set([3]).guard;
  d.state.pdf=()=>Buffer.from("%PDF-TEST");
  const sum=require("node:crypto").createHash("sha256").update(d.state.pdf()).digest("hex");
  const save=()=>d.api.saveVerifiedPdf(g,sum);
  assert.throws(save,/HW_PDF/);
  d.api.confirmRun(g,1);
  assert.throws(()=>d.api.saveVerifiedPdf(g,"0".repeat(64)),/HW_PDF/);
  assert.equal(d.files.size,1);
  const drive=d.api.Drive.Files, create=drive.create;
  drive.create=(...a)=>{ create(...a);throw Error("offline"); };
  assert.throws(save,/offline/);
  assert.equal(d.files.size,2);
  const result=save();
  assert.equal(save().url,result.url);
  assert.equal(d.files.size,2);
  const file=d.files.get(result.url.split("/")[5]);
  assert.ok(file && file.sha256Checksum===sum);
  file.shared=true;
  assert.throws(save,/HW_PDF/);
  file.shared=false;
  d.state.version++;
  assert.throws(save,/HW_CHANGED/);
  assert.equal(d.files.size,2);
  assert.equal(d.state.deletions,0);
});

test("Ein wiederholter Klick nach nicht bestätigter Übertragung sucht nur nach dem alten PDF",()=>{
  const d=documentApp();
  d.allow();
  const g=d.set([3]).guard;
  d.api.confirmRun(g,1);
  d.state.pdf=()=>Buffer.from("pdf");
  const sum=require("node:crypto").createHash("sha256").update(d.state.pdf()).digest("hex");
  const save=()=>d.api.saveVerifiedPdf(g,sum);
  let calls=0;
  d.api.Drive.Files.create=()=>{calls++;throw Error("offline");};
  assert.throws(save,/offline/);
  assert.throws(save,/HW_PDF/);
  assert.equal(calls,1);
  d.api.removeHyphens(null,g);
  assert.equal(d.state.edits,d.state.deletions);
});

test("Veraltete Drive-Antworten geben keinen Link zu veränderten oder fremden PDFs frei",()=>{
  for (const change of [{shared:true},{ownedByMe:false},{trashed:true},{mimeType:"text/plain"},
                         {id:"wrong-file-id-0123456789"},{sha256Checksum:"altered"},{appProperties:{}}]) {
    const d=documentApp();
    d.allow();
    const g=d.set([3]).guard;
    d.api.confirmRun(g,1);
    d.state.pdf=()=>Buffer.from("pdf");
    const sum=require("node:crypto").createHash("sha256").update(d.state.pdf()).digest("hex");
    const drive=d.api.Drive.Files, get=drive.get;
    drive.get=(id,...args)=>{
      const entry=get(id,...args);
      return entry.mimeType==="application/pdf"?{...entry,...change}:entry;
    };
    for(let i=0;i<2;i++)assert.throws(()=>d.api.saveVerifiedPdf(g,sum),/HW_PDF/);
    assert.equal(d.files.size,2);
  }
});

test("Zuordnung entfernen bleibt an Bestätigung, Revision, Eigentümer und saubere Kopie gebunden", ()=>{
  const d=documentApp();
  d.api.WORKSPACE_RELEASE_=true;
  const source=d.state.id,first=d.api.createWorkingCopy("first");
  const original=first.url.split("/")[5];
  d.state.id=original;
  const request=()=>({proof:d.guard().proof,confirm:true});
  const old=request();
  assert.throws(()=>d.api.forgetWorkingCopy({...old,confirm:false}),/HW_CHANGED/);
  d.state.userBusy=true;
  assert.throws(()=>d.api.forgetWorkingCopy(old),/HW_BUSY/);
  d.state.userBusy=false;
  d.files.get(original).shared=true;
  assert.throws(()=>d.api.forgetWorkingCopy(old),/HW_COPY/);
  d.files.get(original).shared=false;
  const set=d.set([3]);
  assert.throws(()=>d.api.forgetWorkingCopy(request()),/HW_CONFLICT/);
  d.api.removeHyphens(null,set.guard);
  assert.throws(()=>d.api.forgetWorkingCopy(old),/HW_CHANGED/);
  assert.equal(d.account.size,2);
  assert.equal(d.api.forgetWorkingCopy(request()).forgotten,true);
  assert.equal(d.account.size,0);
  assert.equal(d.api.getWorkspace().mode,"readonly");
  assert.throws(()=>d.set(),/HW_COPY/);
  assert.equal(d.body.getText(),"Arzneimittel");
  d.state.id=source;
  assert.equal(d.api.getWorkspace().mode,"source");
  assert.equal(d.files.size,1);
  assert.throws(()=>d.api.forgetWorkingCopy(old),/HW_COPY/);
});

test("Aufheben einer älteren Zuordnung erhält die neuere Privatkopie und fremde Werte",()=>{
  const d=documentApp();
  d.api.WORKSPACE_RELEASE_=true;
  const source=d.state.id,one=d.api.createWorkingCopy("first"),two=d.api.createWorkingCopy(one.ticket);
  d.account.set("foreign","ok");
  d.state.id=one.url.split("/")[5];
  const proof=d.guard().proof;
  d.api.forgetWorkingCopy({proof,confirm:true});
  d.state.id=source;
  assert.equal(d.api.getWorkspace().url,two.url);
  d.state.id=two.url.split("/")[5];
  assert.equal(d.api.getSnapshot().writable,true);
  assert.equal(d.account.get("foreign"),"ok");
  assert.equal(d.files.size,2);
  assert.equal(d.state.batches.length,0);
});
