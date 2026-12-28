"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { documentApp } = require("./document-app.js");

function source() {
  const d = documentApp();
  d.original = d.state.id;
  d.api.TEST_SOURCES_ = [d.api.hash_(d.original)];
  return d;
}

function untouched(d) {
  assert.equal(d.state.edits + d.state.deletions, 0);
  assert.equal(d.state.journal, null);
  assert.equal(d.state.ranges.length, 0);
  assert.equal(d.body.getText(), "Arzneimittel");
}

test("Kopierauftrag und alte Schreibfunktionen erlauben nie einen Eingriff ins Original", () => {
  const d = source();
  assert.equal(d.api.getWorkspace().mode, "source");
  const ready = d.api.createWorkingCopy("first");
  const [file] = d.files.values();
  assert.equal(file.source, d.original);
  assert.equal(file.parents.join(), "root");
  assert.equal(file.options.ignoreDefaultVisibility, true);
  assert.ok(ready.url.endsWith("/" + file.id + "/edit"));
  assert.equal(d.api.createWorkingCopy("first").url, ready.url);
  assert.equal(d.api.createWorkingCopy(file.id).url, ready.url);
  assert.equal(d.files.size, 1);
  d.state.id = file.id;
  const g = d.guard();
  assert.equal(d.api.getWorkspace().mode, "copy");
  assert.ok(d.api.createWorkingCopy("first").message);
  d.state.id = d.original;
  assert.equal(d.api.getSnapshot().writable, false);
  assert.throws(() => d.set([3], g), /HW_COPY/);
  assert.throws(() => d.api.removeHyphens(null, g), /HW_COPY/);
  assert.throws(() => d.api.confirmRun(g, 1), /HW_COPY/);
  untouched(d);
});

test("Verlorene Drive-Antwort wird nach Neustart eindeutig zugeordnet, ohne erneut zu kopieren", () => {
  const d = source(), drive = d.api.Drive.Files, copy = drive.copy;
  drive.copy = (...args) => { copy(...args); throw Error("offline"); };
  assert.ok(d.api.createWorkingCopy("first").message);
  const state = d.api.getWorkspace();
  assert.equal(state.pending, true);
  assert.equal(state.url, undefined);
  const [file] = d.files.values();
  d.state.id = file.id;
  assert.throws(() => d.set(), /HW_COPY/);
  d.state.id = d.original;
  const result = d.api.createWorkingCopy(state.ticket);
  assert.ok(result.url.includes(file.id));
  assert.equal(d.files.size, 1);
  untouched(d);
});

test("Ungewisser Kopierstatus, mehrdeutige Suche und konkurrierender Auftrag sperren weitere Kopien", () => {
  const d = source(), drive = d.api.Drive.Files;
  d.state.userBusy = true;
  assert.ok(d.api.createWorkingCopy("first").message);
  d.state.userBusy = false;
  drive.copy = () => { throw Error("offline"); };
  d.api.createWorkingCopy("first");
  for (const found of [{ files: [] }, { files: [{}, {}] }, { files: [{}], nextPageToken: "more" }]) {
    const state = d.api.getWorkspace();
    drive.list = () => found;
    assert.ok(d.api.createWorkingCopy(state.ticket).message);
    assert.deepEqual(d.api.getWorkspace(), state);
    assert.equal(state.pending, true);
  }
  assert.equal(d.files.size, 0);
  untouched(d);
});

test("Entzogene Rechte, geteilte oder kopierte Dateien und fremde Belege genügen nicht", () => {
  for (const mutate of [
    (f) => { f.shared = true; }, (f) => { f.trashed = true; }, (f) => { f.ownedByMe = false; },
    (f) => { f.capabilities.canEdit = false; }, (f) => { f.appProperties.hwJob = "fremd"; },
    (f, d) => { d.account.clear(); }, (f, d) => { d.api.TEST_SOURCES_ = []; },
    (f, d) => { d.state.id = "clone"; d.files.set("clone", { ...f, id: "clone" }); },
  ]) {
    const d = source();
    d.allow();
    const g = d.guard();
    mutate(d.files.get(d.state.id), d);
    assert.throws(() => d.set([3], g), /HW_COPY/);
    untouched(d);
  }
});

test("Ein unerwartetes Drive-Ziel oder eine veraltete Ausgangsrevision wird nie freigegeben", () => {
  const d = source();
  const drive = d.api.Drive.Files;
  drive.copy = () => ({ id: d.original });
  assert.equal(d.api.createWorkingCopy("first").url, undefined);
  assert.throws(() => d.set(), /HW_COPY/);
  const fresh = source(), docs = fresh.api.Docs.Documents, get = docs.get;
  docs.get = id => ({ ...get(id), revisionId: "v" + fresh.files.size });
  assert.equal(fresh.api.createWorkingCopy("first").url, undefined);
  fresh.state.id = [...fresh.files.keys()][0];
  assert.throws(() => fresh.set(), /HW_COPY/);
  untouched(d);
  untouched(fresh);
});

test("Verlorene Antwort nach dem Batch sperrt ausschließlich die vollständig gesetzte Arbeitskopie", () => {
  const d = source();
  d.allow();
  d.state.afterBatch = () => { throw Error("Prozess abgebrochen"); };
  assert.throws(() => d.set(), /HW_INTERRUPTED/);
  assert.equal(d.api.countLeftovers().blocked, true);
  assert.throws(() => d.set(), /HW_CONFLICT/);
  assert.equal(d.state.edits, 3);
  assert.equal(d.state.ranges.length, 3);
  assert.equal(d.state.batches.length, 1);
  assert.equal(d.state.deletions, 0);
  d.state.id = d.original;
  assert.throws(() => d.api.removeHyphens(null, {}), /HW_COPY/);
  assert.equal(d.state.deletions, 0);
});

test("Karte gibt nach Öffnen eine gültige Navigation zurück und verlinkt keine freigegebene Kopie", () => {
  const d = source();
  assert.throws(() => d.api.workPanelAction({}), /HW_COPY/);
  d.allow();
  let open = 0;
  d.api.showSidebar = () => { open++; };
  d.api.workHome = () => "Arbeitskopie";
  d.api.CardService = {
    newNavigation: () => ({ updateCard: card => ({ card }) }),
    newActionResponseBuilder: () => ({ setNavigation: nav => ({ build: () => nav }) }),
  };
  assert.equal(d.api.workPanelAction({}).card, "Arbeitskopie");
  assert.equal(open, 1);
  d.files.get(d.state.id).shared = true;
  d.state.id = d.original;
  assert.equal(d.api.getWorkspace().url, undefined);
  untouched(d);
});

test("Kopiersperre, mehrere Tabs und Änderungsvorschläge verhindern den Drive-Auftrag", () => {
  for (const kind of ["capability", "tabs", "suggestion", "missingGrant"]) {
    const d = source();
    const drive = d.api.Drive.Files, docs = d.api.Docs.Documents;
    const file = drive.get(d.original);
    const doc = docs.get(d.original);
    if (kind === "capability") file.capabilities.canCopy = false;
    if (kind === "tabs") doc.tabs.push({});
    if (kind === "suggestion") doc.tabs[0].documentTab.body.content[0].suggestedInsertionIds = ["proposal"];
    drive.get = () => {
      if (kind === "missingGrant") throw Error("privater Dateiname");
      return file;
    };
    docs.get = () => doc;
    const result = d.api.createWorkingCopy("first");
    assert.ok(result.message);
    assert.ok(!result.message.includes("privater Dateiname"));
    assert.equal(d.files.size, 0);
    assert.equal(d.account.size, 0);
    untouched(d);
  }
});

test("Abweichender Text sperrt das Ziel, ein neuer Auftrag erfordert das aktuelle Ticket", () => {
  const d = source(), docs = d.api.Docs.Documents, get = docs.get;
  docs.get = id => {
    const doc = get(id);
    if (id !== d.original) doc.tabs[0].documentTab.body.content[0].paragraph.elements[0].textRun.content = "Anderer Text";
    return doc;
  };
  const rejected = d.api.createWorkingCopy("first");
  assert.ok(rejected.message);
  assert.equal(rejected.url, undefined);
  const old = [...d.files.keys()][0];
  d.state.id = old;
  assert.throws(() => d.set(), /HW_COPY/);
  d.state.id = d.original;
  docs.get = get;
  d.api.createWorkingCopy("first");
  assert.equal(d.files.size, 1);
  const current = d.api.createWorkingCopy(rejected.ticket);
  assert.ok(current.url && !current.url.includes(old));
  assert.equal(d.files.size, 2);
  untouched(d);
});
