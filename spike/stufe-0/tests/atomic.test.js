"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { documentApp } = require("./document-app.js");

function copy(source) {
  const d = documentApp(source);
  d.allow();
  return d;
}

test("Zerlegte Umlaute bleiben als Einheit erhalten, einschließlich der Rücknahme", () => {
  const expect = "Bu\u0308cher";
  const d = copy([{ text: expect }]);
  const edit = pos => d.api.applyHyphens([{ key: 0, expect, offsets: [pos] }], d.guard());
  assert.throws(() => edit(2), /HW_PLAN/);
  assert.equal(d.state.batches.length, 0);
  const result = edit(3);
  assert.equal(d.body.getText(), "Bu\u0308-cher");
  assert.equal(d.api.removeHyphens(null, result.guard).restored, true);
  assert.equal(d.body.getText(), expect);
});

test("Ein Batch je Schreibschritt mit strikter Revision, explizitem Tab und UTF-16-Positionen", () => {
  const d = copy([{ text: "😀 Arzneimittel" }, { text: "Verwaltung" }]);
  const written = d.api.applyHyphens([
    { key: 1, expect: "Verwaltung", offsets: [3] },
    { key: 0, expect: "😀 Arzneimittel", offsets: [6,9] },
  ], d.guard());
  assert.equal(d.body.getText(), "😀 Arz-nei-mittel\nVer-waltung");
  assert.equal(d.state.batches.length, 1);
  assert.deepEqual(Array.from(d.state.batches[0].requests.slice(0,3), r => r.insertText.location.index), [20,10,7]);
  const part = d.api.removeHyphens([written.ids[0][0]], written.guard);
  assert.equal(d.body.getText(), "😀 Arznei-mittel\nVer-waltung");
  d.api.confirmRun(part.guard, 2);
  assert.equal(d.api.removeHyphens(null, part.guard).restored, true);
  assert.equal(d.body.getText(), "😀 Arzneimittel\nVerwaltung");
  assert.deepEqual(d.state.batches.map(batch => batch.requests.length), [6,2,4]);
  d.state.batches.forEach((batch, i) => {
    assert.deepEqual(Object.keys(batch.writeControl), ["requiredRevisionId"]);
    assert.equal(batch.writeControl.requiredRevisionId, d.state.id + "-v" + (i + 1));
  });
});

test("Zweiter Editor zwischen Lesen und Schreiben verhindert auch die erste Einfügung", () => {
  const d = copy(), token = d.guard();
  d.state.beforeBatch = () => { d.text.value += " NEU"; d.state.version++; };
  assert.throws(() => d.set(undefined, token), /HW_CHANGED/);
  assert.equal(d.text.value, "Arzneimittel NEU");
  assert.equal(d.state.edits + d.state.ranges.length, 0);
  assert.equal(d.state.batches.length, 1);
  assert.equal(d.state.journal, null);
  d.state.beforeBatch = null;
  assert.throws(() => d.set(undefined, token), /HW_CHANGED/);
  assert.equal(d.state.batches.length, 1);
  assert.equal(d.set().applied, 3);
});

test("Auch identischer Text nach einer Fremdänderung macht eine alte Vorprüfung unbrauchbar", () => {
  const d = copy(), token = d.guard();
  d.state.version += 2;
  assert.throws(() => d.set(undefined, token), /HW_CHANGED/);
  assert.equal(d.state.batches.length, 0);
});

test("Letzte ungültige Teilanfrage verhindert das gesamte Setzen oder Entfernen", () => {
  for (const phase of ["apply","partial","full"]) {
    const d = copy();
    const first = phase !== "apply" && d.set();
    const text = d.text.value, marks = d.state.ranges.map(r => [r.id, r.at]);
    d.state.failAt = phase === "partial" ? 1 : 5;
    assert.throws(() => phase === "apply" ? d.set() :
      d.api.removeHyphens(phase === "partial" ? [first.ids[0][1]] : null, first.guard), /HW_INTERRUPTED/);
    assert.deepEqual(d.state.ranges.map(r => [r.id, r.at]), marks);
    assert.equal(d.text.value, text);
    assert.equal(d.state.deletions, 0);
  }
});

test("Parallele Änderung beim Korrigieren oder Entfernen lässt alle eigenen und fremden Zeichen stehen", () => {
  for (const full of [false,true]) {
    const d = copy(), written = d.set();
    const text = d.text.value;
    d.state.beforeBatch = () => { d.text.value += "!"; d.state.version++; };
    assert.throws(() => d.api.removeHyphens(full ? null : [written.ids[0][0]], written.guard), /HW_CHANGED/);
    assert.equal(d.state.deletions, 0);
    assert.equal(d.state.ranges.length, 3);
    assert.equal(d.text.value, text + "!");
    assert.equal(d.state.batches.length, 2);
    assert.equal(d.api.countLeftovers().blocked, true);
  }
});

test("Änderung nach Commit oder fehlerhafte Bestätigung lässt kein geprüftes Ergebnis zu", () => {
  for (const mutate of [
    (d) => { d.state.version++; },
    (d,r) => { delete r.writeControl; },
    (d,r) => { r.replies.pop(); },
    (d,r) => { r.replies[3].createNamedRange.namedRangeId = "fremd"; },
  ]) {
    const d = copy();
    d.state.afterBatch = r => mutate(d,r);
    assert.throws(() => d.set(), /HW_(CHANGED|INTERRUPTED|MARKS)/);
    assert.equal(d.api.countLeftovers().blocked, true);
    assert.equal(d.state.batches.length, 1);
    assert.equal(d.state.deletions, 0);
  }
});

test("Während des Exports und vor PDF-Freigabe Revision erneut prüfen", () => {
  const d = copy(), {guard} = d.set();
  d.state.pdf = () => { d.state.version++; return [1,2,3]; };
  assert.throws(() => d.api.exportPdf(guard), /HW_CHANGED/);
  assert.throws(() => d.api.confirmRun(guard, 3), /HW_CHANGED/);
  assert.equal(d.api.countLeftovers().changed, true);
  assert.equal(d.state.batches.length, 1);
});

test("Fremde Segmente und Tabs dürfen nicht als eigene Ein-Zeichen-Bereiche gelten", () => {
  for (const props of [{segmentId:"header"},{tabId:"t.1"}]) {
    const d = copy(), {guard} = d.set();
    Object.assign(d.state.ranges[0], props);
    assert.throws(() => d.api.removeHyphens(null,guard),/HW_MARKS/);
    assert.equal(d.state.batches.length, 1);
  }
});

test("Ohne Tab-ID der erweiterten API gilt nur der eindeutige native Einzeltab", () => {
  const d = copy(), docs = d.api.Docs.Documents, get = docs.get;
  docs.get = id => {
    const doc = get(id);
    delete doc.tabs[0].tabId;
    for (const group of Object.values(doc.tabs[0].documentTab.namedRanges)) {
      for (const m of group.namedRanges) delete m.ranges[0].tabId;
    }
    return doc;
  };
  const { guard } = d.set();
  assert.equal(guard.tabId, d.state.tabId);
  assert.equal(d.api.removeHyphens(null,guard).restored,true);
  d.state.tabId = "";
  assert.throws(() => d.set(), /HW_TABS/);
});

test("Schnelle Vorprüfung bricht ab, wenn sich die Revision während des Exports ändert", () => {
  const d = copy();
  d.state.pdf = () => { d.state.version++; return [1,2,3]; };
  assert.throws(() => d.api.getSnapshot(true), /HW_CHANGED/);
  assert.equal(d.state.batches.length, 0);
});

test("Alte Läufe ohne Revisionsbindung werden gesperrt und niemals migriert oder entfernt", () => {
  const d = copy(), {guard} = d.set();
  const old = JSON.parse(d.state.journal);
  delete old.version;
  d.state.journal = JSON.stringify(old);
  assert.equal(d.api.countLeftovers().blocked, true);
  assert.throws(() => d.api.removeHyphens(null,guard), /HW_INTERRUPTED/);
  assert.equal(d.state.batches.length, 1);
});

test("Ohne Bearbeitungsrevision, bei offenen Vorschlägen und Indexlücken kein Batch", () => {
  for (const [mutate, code] of [
    [doc => { delete doc.revisionId; }, /HW_CONTEXT/],
    [doc => { doc.tabs[0].documentTab.body.content[0].paragraph.elements[0].suggestedDeletionIds = ["x"]; }, /HW_SUGGESTIONS/],
    [doc => { doc.tabs[0].documentTab.body.content[0].paragraph.elements[0].startIndex++; }, /HW_PLAN/],
  ]) {
    const d = copy(), docs = d.api.Docs.Documents, get = docs.get;
    docs.get = id => { const doc = get(id); mutate(doc); return doc; };
    assert.throws(() => d.set(),code);
    assert.equal(d.state.batches.length, 0);
  }
});
