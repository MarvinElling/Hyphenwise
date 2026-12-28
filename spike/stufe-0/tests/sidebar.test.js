// Gebautes HTML und Server in getrennten JS-Kontexten. Nur die Google-Dienste und
// wenige DOM-Operationen sind ersetzt. Der Test berührt den lokalen Testbuild nicht.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const { webcrypto, createHash } = require("node:crypto");
const { documentApp } = require("./document-app.js");
const { fileServer } = require("../rest/flow-run.js");

function build(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "hyphenwise-test-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const cwd = path.join(temp, "spike/stufe-0");
  const base = path.join(__dirname, "..");
  for (const dir of ["src", "addon", "tools", "data", "vendor/tex-hyphen", "../../LICENSE", "../../THIRD_PARTY_NOTICES.md"]) {
    fs.cpSync(path.join(base, dir), path.join(cwd, dir), { recursive: true, filter: f => path.basename(f) !== "dist" });
  }
  return (...args) => {
    execFileSync(process.execPath, ["tools/build-addon.js", ...args], { cwd });
    const read = f => fs.readFileSync(path.join(cwd, "addon/dist", f), "utf8");
    return { html: read("Sidebar.html"), code: read("Code.gs"), manifest: JSON.parse(read("appsscript.json")) };
  };
}

function load(html, server, options={}) {
  const fields = {};
  for (const m of html.matchAll(/<\w+ id="(\w+)"([^>]*)>/g)) {
    fields[m[1]] = { hidden: m[2].includes("hidden"), disabled: m[2].includes("disabled"), value: "",
      children: [], append(node) { this.children.push(node); }, replaceChildren() { this.children = []; },
      focus() {this.focused = true;},
      removeAttribute(name) { delete this[name]; } };
  }
  // Serialize arguments and results at the same boundary as google.script.run.
  const runner = { withSuccessHandler(success) {
    return { withFailureHandler(failure) {
      return new Proxy({}, { get: (_, method) => (...args) => {
        try {
          const value = server[method](...JSON.parse(JSON.stringify(args)));
          success(JSON.parse(JSON.stringify(value)));
        } catch (e) { failure(e); }
      } });
    } };
  } };
  const page = vm.createContext({ crypto: webcrypto, document: { body:{dataset:options.privacy?{privacy:"only"}:{}}, getElementById: name => fields[name],
    createElement: () => ({ setAttribute(key,v) {this[key]=v;} }) },
    google: { script: { run: runner } }, URL, Blob, Response, DecompressionStream, atob, TextDecoder, performance });
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    if (options.suggestions && page.HyphenwiseFlow && match[1].includes("const flow =")) {
      const create=page.HyphenwiseFlow.createFlow;
      page.HyphenwiseFlow.createFlow=(...args)=>({...create(...args),suggestions:()=>options.suggestions.slice()});
    }
    vm.runInContext(match[1], page);
  }
  return fields;
}

test("Gebautes Add-on beschränkt Rechte, liefert Lizenzen aus und sperrt nicht freigegebene Dateien", t => {
  const compile = build(t);
  const a = compile();
  assert.equal(documentApp(undefined, a.code).api.getSnapshot().writable, false);
  assert.equal(a.manifest.exceptionLogging, "NONE");
  assert.deepEqual(a.manifest.oauthScopes, ["documents.currentonly", "script.container.ui", "drive.file"].map(s => "https://www.googleapis.com/auth/" + s));
  assert.match(a.html, /Copyright \(c\) 2026 Marvin Elling/);
  assert.match(a.html, /Copyright \(c\) 2013-2024/);
  assert.match(a.html, /Gerard D.C. Kuiken/);
  assert.match(a.html, /Dominik Wujastyk, Graham Toal/);
  assert.doesNotMatch(a.html, /__BUILD__|__NOTICES__|<!--LIBS-->/);
  assert.doesNotMatch(a.code, /function (probeInsertSoftHyphens|benchmarkNamedRanges)/);
  assert.deepEqual(a, compile());
});

test("Gebautes HTML mit Servercode, Bestätigung, geprüftem Download und sicherer Rücknahme", async t => {
  const id = "synthetic-copy-for-sidebar";
  const { code, html } = build(t)("--test-source=" + id);
  assert.ok(!code.includes(id));
  const run = path.join(__dirname, "../runs/testdoc3");
  const d = documentApp(fileServer(run).snapshot.paragraphs, code);
  const before = d.body.getText();
  assert.equal(d.api.getSnapshot().writable, false);
  d.state.id = id;
  assert.equal(d.api.getSnapshot().writable, false);
  const original = load(html, d.api);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(original.tools.hidden, true);
  assert.equal(original.workspace.hidden, false);
  await original.makeWork.onclick();
  assert.equal(original.openWork.hidden, false, original.status.textContent);
  assert.equal(d.state.edits, 0);
  d.state.id = original.openWork.href.split("/")[5];
  assert.equal(d.api.getSnapshot().writable, true);
  d.state.pdf = () => fs.readFileSync(path.join(run, d.state.ranges.length ? "export-2.pdf" : "export-1.pdf"));
  const ui = load(html, d.api);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ui.gate.disabled, false);
  assert.equal(ui.profile.value, "balanced");
  // Das archivierte Nachher-PDF stammt aus dem kompakten Verfahren.
  ui.profile.value = "compact";
  ui.profile.onchange();
  await ui.gate.onclick();
  assert.equal(ui.consent.hidden, false, ui.status.textContent);
  assert.equal(ui.set.disabled, true);
  assert.equal(ui.language.value, "de-DE");
  assert.equal(JSON.parse(ui.report.value).runs[0].locale, "de-DE");
  assert.ok(ui.download.hidden && ui.preview.hidden && ui.fileInfo.hidden);
  assert.equal(d.state.edits, 0);
  ui.agree.checked = true;
  ui.agree.onchange();
  await ui.set.onclick();
  assert.equal(ui.download.hidden, false, ui.status.textContent);
  assert.ok(ui.language.disabled && ui.protect.disabled);
  assert.equal(ui.preview.hidden, false);
  assert.equal(ui.fileInfo.hidden, false);
  assert.equal(ui.preview.href, ui.download.href);
  const url = ui.download.href;
  const checksum = createHash("sha256").update(d.state.pdf()).digest("hex");
  assert.equal(ui.checksum.textContent, checksum);
  assert.equal(ui.drivePdf.hidden,false);
  assert.equal(d.files.size,1);
  await ui.drivePdf.onclick();
  assert.equal(ui.openPdf.hidden,false,ui.status.textContent);
  assert.ok(ui.openPdf.href.startsWith("https://drive.google.com/file/d/"));
  const saved=d.files.get(ui.openPdf.href.split("/")[5]);
  assert.ok(saved && saved.blob.bytes.equals(d.state.pdf()));
  assert.equal(saved.options.ignoreDefaultVisibility,true);
  assert.equal(saved.parents.join(),"root");
  assert.ok(!ui.report.value.includes(checksum));
  assert.equal(JSON.parse(ui.report.value).runs.at(-1).finalPages, 24);
  assert.equal(d.api.countLeftovers().stage, "verified");
  assert.equal(d.state.edits, 410);
  const runs = JSON.parse(ui.report.value).runs;
  assert.deepEqual(runs[0].calls.map(c => c.name), ["getSnapshot","countLeftovers"]);
  assert.equal(runs[0].exports, 1);
  assert.ok(!ui.report.value.includes(d.api.Docs.Documents.get(d.state.id).revisionId));
  assert.ok(!ui.report.value.includes(d.api.countLeftovers().guard.proof));
  assert.ok(!ui.report.value.includes(d.api.countLeftovers().guard.runId));
  assert.ok(!ui.report.value.includes(id));
  const downloaded = await fetch(ui.download.href);
  assert.ok(Buffer.from(await downloaded.arrayBuffer()).equals(d.state.pdf()));
  await ui.remove.onclick();
  assert.ok(!ui.language.disabled && !ui.protect.disabled);
  assert.equal(ui.download.hidden, true);
  assert.ok(ui.openPdf.hidden && ui.drivePdf.hidden);
  assert.equal(ui.openPdf.href,undefined);
  assert.equal(d.files.size,2);
  assert.ok(ui.preview.hidden && ui.fileInfo.hidden);
  assert.equal(ui.checksum.textContent, "");
  const removal = JSON.parse(ui.report.value).runs.at(-1);
  assert.deepEqual(removal.calls.map(c => c.name), ["removeHyphens", "getSnapshot"]);
  assert.equal(removal.calls[0].requests, 820);
  assert.equal(ui.preview.href, undefined);
  assert.equal(ui.download.href, undefined);
  await assert.rejects(fetch(url));
  assert.ok(Number.isFinite(JSON.parse(ui.report.value).runs.at(-1).totalMs));
  assert.equal(d.body.getText(), before);
  assert.equal(d.state.journal, null);
  assert.equal(d.state.ranges.length, 0);
});

test("Sprach- und Listenänderung sperren jede alte Zustimmung, ohne Begriffe zu protokollieren", async t => {
  const id = "synthetic-language-source";
  const { code, html } = build(t)("--test-source=" + id);
  const run = path.join(__dirname, "../runs/testdoc1");
  const d = documentApp(require("../runs/testdoc1/paragraphs.json"), code);
  d.state.id = id;
  const original = load(html, d.api);
  await new Promise(resolve => setImmediate(resolve));
  await original.makeWork.onclick();
  d.state.id = original.openWork.href.split("/")[5];
  d.state.pdf = () => fs.readFileSync(path.join(run, "0-plain.pdf"));
  const ui = load(html, d.api);
  await new Promise(resolve => setImmediate(resolve));
  const start = ui.gate.onclick();
  assert.ok(ui.language.disabled && ui.protect.disabled && ui.profile.disabled && ui.capitals.disabled);
  await start;
  assert.equal(ui.consent.hidden, false, ui.status.textContent);
  assert.match(ui.status.textContent, /Kompakt würde/);
  assert.ok(!ui.capitals.checked && !ui.capitals.disabled);
  ui.agree.checked = true;
  ui.agree.onchange();
  ui.capitals.checked = true;
  ui.capitals.onchange();
  assert.ok(ui.set.disabled && ui.consent.hidden && !ui.agree.checked);
  await ui.set.onclick();
  assert.equal(d.state.edits, 0);
  ui.capitals.checked = false;
  ui.capitals.onchange();
  await ui.gate.onclick();
  ui.agree.checked = true;
  ui.agree.onchange();
  ui.profile.value = "compact";
  ui.profile.onchange();
  assert.ok(ui.set.disabled && ui.consent.hidden && !ui.agree.checked);
  await ui.set.onclick();
  assert.equal(d.state.edits, 0);
  await ui.gate.onclick();
  assert.equal(JSON.parse(ui.report.value).runs.at(-1).profile, "compact");
  assert.ok(!ui.consent.hidden && !ui.agree.checked && ui.set.disabled);
  ui.agree.checked = true;
  ui.agree.onchange();
  ui.language.value = "en-GB";
  ui.language.onchange();
  assert.ok(ui.set.disabled && ui.consent.hidden && !ui.agree.checked);
  ui.language.value = "de-DE";
  ui.language.onchange();
  const reportBeforeClick = ui.report.value;
  ui.agree.checked = true;
  ui.agree.onchange();
  await ui.set.onclick();
  assert.equal(d.state.edits, 0);
  // Eine manipulierte, ausgeblendete Zustimmung startet keinen Lauf mehr.
  assert.ok(ui.consent.hidden && ui.set.disabled && !ui.agree.checked);
  assert.equal(ui.report.value,reportBeforeClick);
  await ui.gate.onclick();
  ui.agree.checked = true;
  ui.agree.onchange();
  ui.protect.value = "Beispielgeheimnis";
  ui.protect.oninput();
  assert.ok(ui.set.disabled && ui.consent.hidden && !ui.agree.checked);
  for (const locale of ["en-US", "en-GB"]) {
    ui.language.value = locale;
    ui.language.onchange();
    await ui.gate.onclick();
    const report = JSON.parse(ui.report.value).runs.at(-1);
    assert.equal(report.locale, locale);
    assert.equal(report.patterns.tag, locale.toLowerCase());
    assert.ok(report.statuses["ausgelassen:sprachmix"] > 0);
    assert.ok(!ui.report.value.toLowerCase().includes("beispielgeheimnis"));
  }
  assert.equal(d.state.edits, 0);
});

test("Release schützt jede Quelle, funktioniert ohne Diagnoseprotokoll und bietet eine lokale Wortvorschau an", async t => {
  const { code, html, manifest } = build(t)("--release");
  assert.deepEqual(manifest.addOns.common.openLinkUrlPrefixes,[
    "https://docs.google.com/document/d/","https://drive.google.com/file/d/"]);
  assert.equal(manifest.oauthScopes.length,3);
  const d = documentApp(require("../runs/testdoc1/paragraphs.json"), code);
  const originalId = d.state.id;
  assert.equal(d.api.WORKSPACE_RELEASE_,true);
  assert.equal(d.api.TEST_SOURCES_.length,0);
  assert.equal(d.api.getSnapshot().writable,false);
  const open = async () => {
    const ui = load(html,d.api);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(ui.diagnostics.hidden,true);
    ui.switchUI.onclick();
    return ui;
  };
  const src = await open();
  assert.match(src.roleInfo.textContent,/Protected original/);
  assert.equal(src.tools.hidden,true);
  await src.makeWork.onclick();
  d.state.id = src.openWork.href.split("/")[5];
  d.state.pdf = () => fs.readFileSync(path.join(__dirname, "../runs/testdoc1/0-plain.pdf"));
  const ui = await open();
  assert.match(ui.roleInfo.textContent,/Private working copy/);
  await ui.gate.onclick();
  assert.equal(ui.review.hidden,false,ui.status.textContent);
  assert.equal(ui.report.value,"");
  ui.agree.checked = true;
  ui.agree.onchange();
  const button = ui.wordList.children[0];
  const word = button.textContent.replace("-","");
  assert.ok(word.length >= 6);
  assert.match(button["aria-label"], /Keep .* whole/);
  ui.wordSearch.value = word;
  ui.wordSearch.oninput();
  assert.ok(ui.wordList.children.length);
  ui.wordList.children[0].onclick();
  assert.equal(ui.protect.value.toLowerCase(),word.toLowerCase());
  assert.ok(ui.set.disabled && ui.consent.hidden && ui.review.hidden && !ui.agree.checked);
  assert.ok(ui.gate.focused && ui.exceptions.open && !ui.wordList.children.length);
  assert.match(ui.status.textContent,/Word protected/);
  await ui.gate.onclick();
  ui.wordSearch.value = word;
  ui.wordSearch.oninput();
  assert.ok(ui.wordList.children.every(b=>b.textContent.replace("-","").toLowerCase() !== word.toLowerCase()));
  assert.equal(ui.report.value,"");
  d.state.id=originalId;
  assert.throws(()=>d.set(), /HW_COPY/);
  assert.equal(d.state.edits,0);
});

test("Datenschutz bietet nur bei sauberer Kopie eine ausdrücklich bestätigte Trennung der Zuordnung an",async t=>{
  const {code,html}=build(t)("--release");
  const d=documentApp(undefined,code);
  d.state.id=d.api.createWorkingCopy("first").url.split("/")[5];
  const ui=load(html,d.api);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ui.forgetSection.hidden,false);
  assert.equal(ui.forget.disabled,true);
  await ui.forget.onclick();
  assert.equal(d.account.size,2);
  ui.forgetCheck.checked=true;
  ui.forgetCheck.onchange();
  await ui.forget.onclick();
  assert.ok(ui.tools.hidden && ui.forgetSection.hidden);
  assert.equal(d.account.size,0);
  assert.equal(d.files.size,1);
  assert.equal(d.state.edits+d.state.deletions,0);
});

test("Konto-Bereinigung zeigt Vorschau, verlangt Zustimmung und sperrt alte Verweise",async t=>{
  const {code,html}=build(t)("--release");
  const d=documentApp(undefined,code);
  const copy=d.api.createWorkingCopy("first").url.split("/")[5];
  const ui=load(html,d.api);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ui.records.hidden,false);
  await ui.inspectRecords.onclick();
  assert.match(ui.recordsInfo.textContent,/1 verfügbaren/);
  ui.switchUI.onclick();
  assert.match(ui.recordsInfo.textContent,/remove 1/);
  assert.equal(ui.removeRecords.disabled,true);
  await ui.removeRecords.onclick();
  assert.equal(d.account.size,2);
  ui.recordsCheck.checked=true;
  ui.recordsCheck.onchange();
  const manage=d.api.manageCopyRecords;
  d.api.manageCopyRecords=req=>{const r=manage(req); if(req)throw Error("offline");return r;};
  await ui.removeRecords.onclick();
  assert.equal(d.account.size,0);
  assert.equal(d.files.size,1);
  assert.ok(ui.workspace.hidden && ui.recordsConfirm.hidden && !ui.retry.hidden);
  assert.equal(ui.openWork.href,undefined);
  assert.match(ui.recordsInfo.textContent,/unknown/);
  await ui.inspectRecords.onclick();
  assert.ok(ui.recordsConfirm.hidden);
  d.state.id=copy;
  const next=load(html,d.api);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(next.roleInfo.textContent,/Keine aktive Zuordnung/);
  next.switchUI.onclick();
  assert.match(next.roleInfo.textContent,/no active record/);
  assert.equal(d.state.batches.length,0);
});

test("Zusatzprüfung lädt eine feste Wortliste ohne Suchbegriffe und entwertet den alten Satzplan",async t=>{
  const {code,html}=build(t)("--release");
  const run=path.join(__dirname,"../runs/testdoc3");
  const d=documentApp(fileServer(run).snapshot.paragraphs,code);
  d.state.id=d.api.createWorkingCopy("first").url.split("/")[5];
  d.state.pdf=()=>fs.readFileSync(path.join(run,"export-1.pdf"));
  const raw=d.api.getSurnameIndex(),received=[];
  const data=require("node:zlib").inflateSync(Buffer.from(raw,"base64"));
  assert.deepEqual(data,fs.readFileSync(path.join(__dirname,"../data/surnames.txt")));
  assert.equal(data.toString().trimEnd().split("\n").length,389976);
  d.api.getSurnameIndex=(...args)=>{received.push(args);return received.length===1?"broken":raw;};
  // Das PDF der Satzprobe enthält keine gefährdeten Namen. Nur die vom
  // Planer gemeldeten Vorschläge mit einer isolierten Mehrdeutigkeit belegen.
  const ui=load(html,d.api,{suggestions:[{word:"Rahmen",marked:"Rah-men"},
    {word:"Rahmen",marked:"Rah-men"},{word:"unbedenklich",marked:"unbe-denklich"}]});
  await new Promise(resolve=>setImmediate(resolve));
  await ui.gate.onclick();
  assert.equal(ui.consent.hidden,false);
  assert.equal(received.length,0);
  ui.agree.checked=true;
  ui.agree.onchange();
  assert.equal(ui.set.disabled,false);
  const pending=ui.surnames.onclick();
  assert.ok(ui.agree.disabled && !ui.agree.checked && ui.set.disabled);
  ui.agree.checked=true;
  ui.agree.onchange();
  await ui.set.onclick();
  await pending;
  assert.ok(!ui.agree.disabled && !ui.agree.checked && ui.set.disabled);
  assert.match(ui.surnameInfo.textContent,/nicht verfügbar/);
  assert.ok(ui.protectNames.hidden);
  ui.agree.checked=true;
  ui.agree.onchange();
  await ui.surnames.onclick();
  assert.ok(!ui.agree.disabled && !ui.agree.checked && ui.set.disabled);
  assert.deepEqual(received,[[],[]]);
  assert.match(ui.surnameInfo.textContent,/^[1-9]/,ui.surnameInfo.textContent);
  assert.equal(ui.onlyNames.checked,true);
  assert.ok(ui.wordList.children.length);
  assert.ok(ui.wordList.children.every(x=>x.textContent.endsWith("möglicher Name")));
  ui.switchUI.onclick();
  assert.match(ui.surnameInfo.textContent,/possible surnames/);
  ui.wordSearch.value="Nothinghere";
  ui.wordSearch.oninput();
  assert.ok(ui.protectNames.hidden);
  ui.wordSearch.value="";
  ui.wordSearch.oninput();
  ui.agree.checked=true;
  ui.agree.onchange();
  ui.protectNames.onclick();
  assert.equal(ui.protect.value,"Rahmen");
  assert.ok(ui.protect.value && ui.exceptions.open && ui.set.disabled && !ui.agree.checked && ui.review.hidden);
  assert.equal(d.state.batches.length,0);
});

test("Datenschutzkarte liest keine Datei und verwirft die Zustimmung beim Schließen",async t=>{
  const {code,html}=build(t)("--release");
  const d=documentApp(undefined,code);
  d.api.createWorkingCopy("first");
  const calls=[];
  d.api.Drive.Files.get=d.api.countLeftovers=d.api.getWorkspace=d.body.getText=()=>{calls.push(true);throw Error("Textzugriff");};
  const ui=load(html,d.api,{privacy:true});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(ui.privacy.open && ui.records.open && ui.tools.hidden && ui.workspace.hidden);
  for(const area of [ui.records,ui.privacy]){
    await ui.inspectRecords.onclick();
    ui.recordsCheck.checked=true;
    ui.recordsCheck.onchange();
    assert.equal(ui.removeRecords.disabled,false);
    area.open=false;
    area.ontoggle({currentTarget:area});
    assert.ok(ui.recordsConfirm.hidden && ui.removeRecords.disabled && !ui.recordsCheck.checked);
    await ui.removeRecords.onclick();
    area.open=true;
  }
  assert.equal(d.account.size,2);
  assert.deepEqual(calls,[]);
});

test("Sammelschutz zählt freie Plätze der Schutzliste einschließlich Mehrfacheinträgen",async t=>{
  const {code,html}=build(t)("--release");
  const terms=fs.readFileSync(path.join(__dirname,"../data/surnames.txt"),"utf8").split("\n");
  const d=documentApp(require("../runs/testdoc1/paragraphs.json"),code);
  d.state.id=d.api.createWorkingCopy("first").url.split("/")[5];
  d.state.pdf=()=>fs.readFileSync(path.join(__dirname,"../runs/testdoc1/0-plain.pdf"));
  const suggestions=[];
  const ui=load(html,d.api,{suggestions});
  await new Promise(resolve=>setImmediate(resolve));
  for (const [used,count] of [[498,2],[499,2],[500,2],[0,501]]) {
    suggestions.splice(0,suggestions.length,...terms.slice(600,600+count).map(word=>({word,marked:word.slice(0,3)+"-"+word.slice(3)})));
    const existing=used?[...terms.slice(0,used),terms[0].toLowerCase()].join(", "):"";
    ui.protect.value=existing;
    ui.protect.oninput();
    await ui.gate.onclick();
    await ui.surnames.onclick();
    assert.match(ui.surnameInfo.textContent,new RegExp((500-used)+" von 500 Plätzen frei"));
    assert.equal(ui.protectNames.disabled,used+count>500);
    ui.protectNames.onclick();
    if(used+count>500)assert.equal(ui.protect.value,existing);
    else assert.ok(ui.protect.value.includes(terms[601]));
    assert.ok(ui.set.disabled && !ui.agree.checked);
  }
  assert.equal(d.state.batches.length,0);
});
