"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { documentApp } = require("./document-app.js");
const { createFlow } = require("../addon/flow.js");
const { fileServer, libs } = require("../rest/flow-run.js");
const run = path.join(__dirname, "../runs/testdoc3");

function copy(source) {
  const d = documentApp(source);
  d.allow();
  return d;
}

test("Standardbuild und andere Dokumente sind schreibgeschützt", () => {
  const d = documentApp();
  assert.equal(d.api.getSnapshot().writable, false);
  assert.throws(() => d.set(), /HW_COPY/);
  d.allow();
  const g = d.guard();
  assert.throws(() => d.set([3], { ...g, confirm: false }), /HW_COPY/);
  d.state.id = "original";
  assert.throws(() => d.set([3], g), /HW_COPY/);
  assert.throws(() => d.api.removeHyphens(null, g), /HW_COPY/);
  assert.equal(d.state.edits, 0);
});

test("Tabwechsel, Untertabs, fehlende Maße und paralleler Lauf verhindern den ersten Schreibzugriff", () => {
  for (const [prop, value, code] of [
    ["parallel", true, /HW_TABS/], ["width", null, /HW_PAGES/], ["busy", true, /HW_BUSY/],
    ["tabId", "t.1", /HW_COPY/], ["fontSize", 15, /HW_CHANGED/],
  ]) {
    const d = copy(), g = d.guard();
    d.state[prop] = value;
    assert.throws(() => d.set([3], g), code);
    assert.equal(d.state.edits, 0);
  }
});

test("Ungültige oder doppelte Positionen, Links und veraltete Absätze vorab ablehnen", () => {
  const d = copy([{ text: "Arzneimittel" }, { text: "Verwaltung" }]);
  for (const offsets of [[3,3], [6,3], [3.1], [-1], [12], [], ["3"]]) {
    assert.throws(() => d.set(offsets), /HW_PLAN/);
  }
  const e = { key: 0, expect: d.text.value, offsets: [3] };
  assert.throws(() => d.api.applyHyphens([e, e], d.guard()), /HW_PLAN/);
  assert.throws(() => d.api.applyHyphens([e, { ...e, key: 1 }], d.guard()), /HW_PLAN/);
  const old = d.guard();
  d.body.getParagraphs()[1].getChild(0).value += "!";
  assert.throws(() => d.set([3], old), /HW_CHANGED/);
  assert.equal(d.state.edits, 0);
  assert.equal(d.state.journal, null);
  const linked = copy([{ text: "Arzneimittel", url: "https://example.org" }]);
  assert.throws(() => linked.set([3]), /HW_PLAN/);
});

test("Scheitert das Markieren, wird kein Zeichen geschrieben und der Lauf sicher gesperrt", () => {
  const d = copy();
  d.state.markError = true;
  assert.throws(() => d.set(), /HW_INTERRUPTED/);
  assert.equal(d.text.value, "Arzneimittel");
  assert.equal(d.api.countLeftovers().blocked, true);
  assert.throws(() => d.set(), /HW_CONFLICT/);
  assert.equal(d.state.busy, false);
});

test("Fremde und doppelte alte Bereiche ändern niemals E-Mail", () => {
  for (const count of [1,2]) {
    const d = copy([{ text: "E-Mail" }]);
    for (let i = 0; i < count; i++) d.state.ranges.push({ name: "hyphenwise", id: "legacy" + i, text: d.text, at: 1 });
    assert.equal(d.api.countLeftovers().blocked, true);
    assert.throws(() => d.api.removeHyphens(null, d.guard()), /HW_CONFLICT/);
    assert.equal(d.text.value, "E-Mail");
    assert.equal(d.state.ranges.length, count);
  }
});

test("Alle Positionen und IDs vor der ersten Löschung prüfen, auch bei gleicher Anzahl", () => {
  for (const mutate of [
    d => d.state.ranges.pop(),
    d => { d.state.ranges[0].id = "fremd"; },
    d => { d.state.ranges[0].at = d.state.ranges[1].at; },
    d => { d.state.ranges[0].growth = 1; },
    d => { d.state.ranges[0].whole = true; },
    d => { d.text.value += "!"; },
    d => { d.state.fontSize = 14; },
    d => { d.state.tabId = "t.2"; },
  ]) {
    const d = copy(), {guard} = d.set();
    mutate(d);
    assert.throws(() => d.api.removeHyphens(null, guard), /HW_(MARKS|CHANGED|CONFLICT)/);
    assert.throws(() => d.api.confirmRun(guard, 3), /HW_(MARKS|CHANGED|CONFLICT)/);
    assert.equal(d.state.deletions, 0);
  }
});

test("Fremdänderung während Löschen sperrt Kopie, ohne ein falsches Zeichen zu löschen", () => {
  const d = copy(), {guard} = d.set();
  d.state.beforeBatch = () => { d.text.value = "NEU" + d.text.value; d.state.version++; };
  assert.throws(() => d.api.removeHyphens(null, guard), /HW_CHANGED/);
  assert.equal(d.state.deletions, 0);
  assert.equal(d.api.countLeftovers().blocked, true);
});

test("Restliche Positionen nach Teilrücknahme und Wiederaufnahme stimmen zeichengenau", () => {
  const d = copy([{ text: "Arzneimittel E-Mail \u00ad" }]);
  const before = d.text.value;
  const r = d.set();
  assert.equal(d.text.value, "Arz-nei-mit-tel E-Mail \u00ad");
  assert.equal(d.api.countLeftovers().stage, "pending");
  assert.ok(!d.state.journal.includes("Arz"));
  assert.throws(() => d.api.removeHyphens(["fremd"], r.guard), /HW_MARKS/);
  assert.throws(() => d.api.removeHyphens([r.ids[0][0],r.ids[0][0]], r.guard), /HW_MARKS/);
  const partial = d.api.removeHyphens([r.ids[0][0]], r.guard);
  assert.equal(d.text.value, "Arznei-mit-tel E-Mail \u00ad");
  assert.throws(() => d.api.removeHyphens(null, r.guard), /HW_CHANGED/);
  assert.equal(d.api.confirmRun(partial.guard, 2).verified, 2);
  assert.equal(d.api.countLeftovers().stage, "verified");
  assert.equal(d.api.removeHyphens(null, d.api.countLeftovers().guard).restored, true);
  assert.equal(d.state.journal, null);
  assert.equal(d.text.value, before);
  assert.equal(d.state.ranges.length, 0);
});

test("Fehler und interne Schlüssel gelangen nicht in den Bericht", async () => {
  const flow = createFlow({
    countLeftovers: () => ({ ranges: 0, probeRanges: 0, softHyphens: 0 }),
    getSnapshot: () => { throw new Error("FIKTIVER_DOKUMENTTEXT"); },
  }, libs);
  const r = await flow.runSet();
  assert.equal(r.ok, false);
  assert.doesNotMatch(JSON.stringify(r), /FIKTIVER_DOKUMENTTEXT/);
});

test("Keine PDF-Freigabe bei gemeldetem Verlust der Markierungen", async () => {
  const server = fileServer(run);
  const count = server.countLeftovers;
  server.countLeftovers = async () => ({ ...await count(), ranges: 0 });
  const flow = createFlow(server, libs);
  const r = await flow.runSet();
  assert.equal(r.applied, 410);
  assert.equal(r.ok, false);
  assert.equal(flow.state.pdf, null);
});

test("Seitenleiste, Code.gs und gespeicherte PDFs mit 410 Markierungen einschließlich Neustart", async () => {
  const d = copy(fileServer(run).snapshot.paragraphs);
  const before = d.body.getText();
  d.state.pdf = () => fs.readFileSync(path.join(run, d.state.ranges.length ? "export-2.pdf" : "export-1.pdf"));
  const flow = createFlow(d.api, libs, { requireGuard: true });
  assert.equal((await flow.runGate()).hyphensPlanned, 410);
  assert.equal((await flow.runSet()).ok, false);
  assert.equal(d.state.edits, 0);
  const report = await flow.runSet(true);
  assert.equal(report.ok, true, JSON.stringify(report));
  assert.equal(report.rangesNow, 410);
  assert.equal(report.reusedPlan, true);
  assert.deepEqual(report.calls.map(c => c.name), ["applyHyphens", "exportPdf", "confirmRun"]);
  assert.equal(report.exports, 1);
  assert.equal(report.calls[0].requests, 820);
  assert.equal(d.state.batches.length, 1);
  assert.equal(d.api.countLeftovers().stage, "verified");
  assert.ok(flow.state.pdf.startsWith("JVBER"));
  assert.ok(!JSON.stringify(report).includes(flow.state.guard.runId));
  const result = await createFlow(d.api, libs, { requireGuard: true }).runRemove();
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.removed, 410);
  assert.equal(d.body.getText(), before);
  assert.equal(d.state.journal, null);
});
test("Änderung nach Vorprüfung und anderer angezeigter Lauf erlauben keinen Schreibzugriff", async () => {
  const d = copy(fileServer(run).snapshot.paragraphs);
  d.state.pdf = () => fs.readFileSync(path.join(run, "export-1.pdf"));
  const flow = createFlow(d.api, libs, { requireGuard: true });
  assert.equal((await flow.runGate()).ok, true);
  d.state.fontSize = 14;
  assert.equal((await flow.runSet(true)).ok, false);
  assert.equal(d.state.edits, 0);
  const a = copy();
  a.set();
  const rem = await createFlow(a.api, libs, { requireGuard: true }).runRemove("alter-lauf");
  assert.equal(rem.ok, false);
  assert.equal(a.state.deletions, 0);
});

test("Abbruch nach dem Schreiben lässt das PDF gesperrt und die Rücknahme verfügbar", async () => {
  const d = copy(fileServer(run).snapshot.paragraphs);
  d.state.pdf = () => {
    if (d.state.edits) throw new Error("FIKTIVER_DOKUMENTTEXT");
    return fs.readFileSync(path.join(run, "export-1.pdf"));
  };
  const flow = createFlow(d.api, libs, { requireGuard: true });
  await flow.runGate();
  const result = await flow.runSet(true);
  assert.equal(result.ok, false);
  assert.equal(result.stage, "export2");
  assert.equal(flow.state.pdf, null);
  assert.doesNotMatch(JSON.stringify(result), /FIKTIVER_DOKUMENTTEXT/);
  assert.equal(d.api.countLeftovers().stage, "pending");
  const rem = await createFlow(d.api, libs, { requireGuard: true }).runRemove();
  assert.equal(rem.ok, true);
  assert.equal(d.api.countLeftovers().stage, null);
});
