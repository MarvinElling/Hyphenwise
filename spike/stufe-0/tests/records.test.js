"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { documentApp } = require("./document-app.js");

function account() {
  const d = documentApp();
  d.api.WORKSPACE_RELEASE_ = true;
  d.origin = d.state.id;
  d.make = () => {
    const ready = d.api.createWorkingCopy(d.api.getWorkspace().ticket);
    assert.ok(ready.url);
    return ready.url.split("/")[5];
  };
  d.preview = () => d.api.manageCopyRecords(null);
  d.confirm = (data) => d.api.manageCopyRecords({ ...data, confirm:true });
  d.receipt = id => d.api.COPY_KEY_ + d.api.hash_(id);
  return d;
}

test("Entsorgte Kopien aus 101 Quellen in begrenzten Gruppen bereinigen, ohne Drive zu lesen",()=>{
  const d=account();
  for(let i=0;i<200;i++){
    if(i>=100)d.state.id="source-nr-"+i;
    d.files.delete(d.make());
  }
  assert.equal(d.account.size,301);
  d.account.set("prefs","keep");
  d.api.Drive.Files.get=d.api.Drive.Files.list=()=>assert.fail("Kein Dateizugriff");
  for(let count=200;count>0;count-=25){
    const p=d.preview();
    assert.deepEqual(Object.keys(p).sort(),["count","kept","proof","total"]);
    assert.equal(p.total,count);
    assert.equal(p.kept,0);
    assert.equal(p.count,25);
    assert.equal(d.confirm(p).removed,25);
    assert.throws(()=>d.confirm(p),/HW_CHANGED/);
  }
  assert.deepEqual([...d.account],[["prefs","keep"]]);
  assert.equal(d.state.batches.length,0);
});

test("Geschützte Kopien, Altdaten, unbestätigte Aufträge und fremde Belege bleiben erhalten",()=>{
  const d=account();
  const old=d.make(),active=d.make();
  const key=d.receipt(old), legacy=JSON.parse(d.account.get(key));
  delete legacy.clean;
  d.account.set(key,JSON.stringify(legacy));
  d.account.set(d.receipt("x"),"{");
  d.account.set("other","ok");
  d.api.Drive.Files.copy=()=>{throw Error("offline");};
  d.api.createWorkingCopy(d.api.getWorkspace().ticket);
  assert.ok(d.api.getWorkspace().pending);
  d.state.id=active;
  const before=Array.from(d.account);
  const p=d.preview();
  assert.equal(p.count,0);
  assert.equal(p.kept,4);
  assert.throws(()=>d.confirm(p),/HW_CHANGED/);
  assert.deepEqual(Array.from(d.account),before);
  d.state.id=d.origin;
  const abandon=d.api.abandonCopy(d.api.getWorkspace().ticket);
  assert.ok(abandon.message);
  d.state.id=active;
  assert.equal(d.confirm(d.preview()).removed,1);
  assert.equal(d.api.getWorkspace().mode,"copy");
  assert.equal(d.account.get(key),JSON.stringify(legacy));
  assert.equal(d.account.get("other"),"ok");
});

test("Änderungen zwischen Vorschau und Bestätigung entwerten alte Anfragen",()=>{
  const d=account(), copy=d.make(), first=d.preview();
  for (const invalid of [{},{...first,confirm:false},{...first,count:2,confirm:true},{...first,proof:"falsch",confirm:true}]) {
    assert.throws(()=>d.api.manageCopyRecords(invalid),/HW_CHANGED/);
  }
  d.state.id="other";
  assert.throws(()=>d.confirm(first),/HW_CHANGED/);
  d.state.id=copy;
  const run=d.set([3]);
  d.state.id=d.origin;
  assert.equal(d.preview().total,0);
  assert.throws(()=>d.confirm(first),/HW_CHANGED/);
  d.state.id=copy;
  d.api.removeHyphens(null,run.guard);
  d.state.id=d.origin;
  assert.throws(()=>d.confirm(first),/HW_CHANGED/);
  assert.equal(d.confirm(d.preview()).removed,1);
  assert.equal(d.account.size,0);
  d.state.id=copy;
  assert.equal(d.api.getWorkspace().reason,"UNLINKED");
  assert.throws(()=>d.set(),/HW_COPY/);
  assert.equal(d.body.getText(),"Arzneimittel");
  assert.equal(d.files.size,1);
});

test("Kontosperre schützt atomare Änderungen und einen abgebrochenen Schreibvorgang",()=>{
  const d=account(), copy=d.make(), old=d.preview();
  d.state.id=copy;
  d.state.userBusy=true;
  assert.throws(()=>d.set(),/HW_BUSY/);
  assert.throws(()=>d.preview(),/HW_BUSY/);
  assert.equal(d.state.edits,0);
  d.state.userBusy=false;
  let tried=0;
  d.state.afterBatch=()=>{
    assert.throws(()=>d.confirm(old),/HW_BUSY/);
    tried++;
    throw Error("offline");
  };
  assert.throws(()=>d.set(),/HW_INTERRUPTED/);
  assert.equal(tried,1);
  d.state.id=d.origin;
  assert.equal(d.preview().kept,1);
  assert.throws(()=>d.confirm(old),/HW_CHANGED/);
  assert.equal(d.account.size,2);
  assert.equal(d.state.edits,3);
});

test("Abbruch mitten im Löschen erzeugt niemals ein neues Schreibrecht",()=>{
  const d=account(), copy=d.make(), plan=d.preview();
  const props=d.api.PropertiesService.getUserProperties(),remove=props.deleteProperty;
  props.deleteProperty=k=>{
    if(k===d.receipt(copy))throw Error("offline");
    remove(k);
  };
  assert.throws(()=>d.confirm(plan),/offline/);
  assert.equal(d.account.size,1);
  assert.throws(()=>d.confirm(plan),/HW_CHANGED/);
  props.deleteProperty=remove;
  assert.equal(d.confirm(d.preview()).removed,1);
  assert.equal(d.account.size,0);
  d.state.id=copy;
  assert.throws(()=>d.set(),/HW_COPY/);
  assert.equal(d.files.size,1);
});

test("Schlägt die Schutzmarkierung fehl, gibt es weder Journal noch Batch",()=>{
  const d=account(), copy=d.make();
  d.state.id=copy;
  d.api.PropertiesService.getUserProperties().setProperty=()=>{};
  assert.throws(()=>d.set(),/HW_CONFLICT/);
  assert.equal(d.state.journal,null);
  assert.equal(d.state.batches.length,0);
  assert.equal(d.body.getText(),"Arzneimittel");
});

test("Privater Build schützt Belege außerhalb der freigegebenen Testquellen",()=>{
  const d=account(), first=d.make();
  d.state.id="another-source";
  d.make();
  d.api.WORKSPACE_RELEASE_=false;
  d.api.TEST_SOURCES_=[d.api.hash_(d.origin)];
  const before=Array.from(d.account);
  for(const id of ["other","another-source"]){
    d.state.id=id;
    assert.throws(()=>d.preview(),/HW_CONTEXT/);
    assert.deepEqual(Array.from(d.account),before);
  }
  d.state.id=first;
  assert.equal(d.preview().total,0);
  d.state.id=d.origin;
  const p=d.preview();
  assert.equal(p.total,1);
  assert.equal(d.confirm(p).removed,1);
  assert.equal(d.account.size,2);
  assert.equal(d.files.size,2);
});

test("Weder beschädigte Zuordnungen noch ein abgelehntes aktives Ziel werden entfernt",()=>{
  const d=account(), copy=d.make(),key=d.receipt(copy);
  const old=JSON.parse(d.account.get(key));
  const source=d.api.SOURCE_KEY_+old.source, job=JSON.parse(d.account.get(source));
  d.account.delete(source);
  for(const fail of [{ticket:"-".repeat(36)},{ticket:[old.ticket]},{source:[old.source]},{target:[old.target]},{clean:1}]){
    d.account.set(key,JSON.stringify({...old,...fail}));
    assert.equal(d.preview().total,0);
  }
  d.account.delete(key);
  d.account.set(source,JSON.stringify({...job,phase:"rejected"}));
  d.state.id=copy;
  assert.equal(d.preview().total,0);
});

test("Widersprüchliche Revisionsantwort nach einem Batch hält das Journal gesperrt",()=>{
  for(const message of ["revision","Revision mismatch","Required revision id does not match"]){
    const d=account(), copy=d.make();
    d.state.id=copy;
    d.state.afterBatch=()=>{
      d.state.ranges=[];
      d.state.version++;
      throw Error(message);
    };
    assert.throws(()=>d.set(),/HW_CHANGED/);
    assert.equal(d.api.countLeftovers().blocked,true);
    assert.equal(d.state.edits,3);
    assert.throws(()=>d.set(),/HW_CONFLICT/);
    d.state.id=d.origin;
    assert.equal(d.preview().total,0);
  }
});

test("Rechtewechsel während der Protokollierung stoppt vor Docs-Batch oder PDF-Erzeugung",()=>{
  for(const phase of ["user","apply","remove","pdf"]){
    for(const revoked of [{shared:true},{ownedByMe:false},{trashed:true}]) {
      const d=account(), copy=d.make();
      d.state.id=copy;
      let guard;
      if(["remove","pdf"].includes(phase)){
        guard=d.set([3]).guard;
        d.api.confirmRun(guard,1);
      }
      const props=phase==="user"?d.api.PropertiesService.getUserProperties():d.api.PropertiesService.getDocumentProperties();
      const save=props.setProperty;
      props.setProperty=(...args)=>{save(...args);Object.assign(d.files.get(copy),revoked);};
      const {journal}=d.state, batches=d.state.batches.length;
      d.state.pdf=()=>Buffer.from("pdf");
      const sum=require("node:crypto").createHash("sha256").update(d.state.pdf()).digest("hex");
      assert.throws(()=>phase==="pdf"?d.api.saveVerifiedPdf(guard,sum):phase==="remove"?
        d.api.removeHyphens(null,guard):d.set([3]),/HW_COPY/);
      assert.equal(d.state.journal,journal);
      assert.equal(d.state.batches.length,batches);
      assert.equal(d.files.size,1);
      props.setProperty=save;
      Object.assign(d.files.get(copy),{shared:false,ownedByMe:true,trashed:false});
      if(phase==="pdf")assert.ok(d.api.saveVerifiedPdf(guard,sum).url);
      if(guard)assert.ok(d.api.removeHyphens(null,guard).restored);
      assert.equal(d.body.getText(),"Arzneimittel");
    }
  }
});

test("Alte Kontoliste und widersprechender Einzelbeleg brechen vor der ersten Löschung ab",()=>{
  const d=account(),old=d.make(), copy=d.make(), plan=d.preview();
  const props=d.api.PropertiesService.getUserProperties(),stale=props.getProperties();
  d.state.id=copy;
  d.set();
  d.state.id=d.origin;
  const before=Array.from(d.account);
  props.getProperties=()=>stale;
  assert.throws(()=>d.confirm(plan),/HW_CHANGED/);
  assert.deepEqual(Array.from(d.account),before);
  assert.ok(d.account.has(d.receipt(old)));
});

test("Nicht gespeicherte Dokumentbelege verhindern Änderungen, PDF-Duplikate und zu frühe Bereinigung",()=>{
  for(const phase of ["apply","remove","pdf"]){
    const d=account(), copy=d.make();
    d.state.id=copy;
    const props=d.api.PropertiesService.getDocumentProperties();
    if(phase==="apply"){
      props.setProperty=()=>{};
      assert.throws(()=>d.set(),/HW_CONFLICT/);
      assert.equal(d.state.batches.length,0);
    }else{
      const guard=d.set().guard;
      d.api.confirmRun(guard,3);
      if(phase==="remove"){
        props.deleteProperty=()=>{};
        assert.throws(()=>d.api.removeHyphens(null,guard),/HW_CONFLICT/);
      }else{
        d.state.pdf=()=>Buffer.from("pdf");
        const sum=require("node:crypto").createHash("sha256").update(d.state.pdf()).digest("hex");
        props.setProperty=()=>{};
        for(let i=0;i<2;i++)assert.throws(()=>d.api.saveVerifiedPdf(guard,sum),/HW_CONFLICT/);
        assert.equal(d.files.size,1);
      }
    }
    d.state.id=d.origin;
    assert.equal(d.preview().total,0);
  }
});

test("Kopierauftrag und Bestätigung müssen vor jeder nachfolgenden Aktion dauerhaft gespeichert sein",()=>{
  for(const phase of ["creating","ready"]){
    const d=account(),props=d.api.PropertiesService.getUserProperties(),write=props.setProperty;
    props.setProperty=(k,v)=>{if(JSON.parse(v).phase!==phase)write(k,v);};
    for(let i=0;i<2;i++)assert.ok(d.api.createWorkingCopy("first").message);
    assert.equal(d.files.size,phase==="ready"?1:0);
    if(d.files.size){
      d.state.id=[...d.files.keys()][0];
      assert.throws(()=>d.set(),/HW_COPY/);
    }
    assert.equal(d.state.batches.length,0);
  }
});
