"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { verify, verifyMarkedPdf } = require("../audit/roundtrip.js");
const { readFileSync } = require("node:fs");
const path = require("node:path");

function fixture() {
  const name = "hyphenwise.v1.test";
  function doc(text, namedRanges) {
    const run = { startIndex: 6, endIndex: 6 + text.length, textRun: { content: text, textStyle: { bold: true } } };
    const cell = { content: [{ paragraph: { elements: [run] } }] };
    const table = { tableRows: [{ tableCells: [cell] }] };
    const documentTab = { documentStyle: { marginRight: {} }, body: { content: [{ table }] }, namedRanges };
    return { documentId: "copy", tabs: [{ tabId: "tab", documentTab }] };
  }
  const range = { startIndex: 15, endIndex: 16, tabId: "tab" };
  const entry = { namedRangeId: "mark", name, ranges: [range] };
  const group = { namedRanges: [entry] };
  const before = doc("😀 E-Mailtext\n");
  const applied = doc("😀 E-Mail-text\n", { [name]: group });
  const clean = structuredClone(before);
  clean.revisionId = "new";
  return { before, applied, clean, range, group };
}

test("Unabhängiger Vergleich prüft UTF-16-Positionen in Tabellen und erhält fremde Striche", () => {
  const { before, applied, clean } = fixture();
  assert.deepEqual(verify(before, applied, clean), { marks: 1, textMatches: true, tabsRestored: true });
});

test("Vergleich entdeckt falsche Segmente, doppelte Markierungen und veränderte Buchstaben", () => {
  for (const [change, error] of [
    [d => { d.range.segmentId = "footer"; }, /RANGE/],
    [d => { d.range.tabId = "another"; }, /RANGE/],
    [d => d.group.namedRanges.push(d.group.namedRanges[0]), /RANGE/],
    [d => { d.range.startIndex++; d.range.endIndex++; }, /CHARACTER/],
    [d => { d.applied = JSON.parse(JSON.stringify(d.applied).replace("E-Mail-text", "E-Mai--text")); }, /BOUNDARY/],
    [d => { d.before = JSON.parse(JSON.stringify(d.before).replace("E-Mail", "E-MaIl")); }, /TEXT/],
  ]) {
    const d = fixture();
    change(d);
    assert.throws(() => verify(d.before, d.applied, d.clean), error);
  }
});

test("Vergleich schlägt auch bei reinen Formatänderungen und unvollständigen Eingaben fehl", () => {
  const { before, applied, clean } = fixture();
  clean.tabs[0].documentTab.documentStyle.marginRight.magnitude = 30;
  assert.throws(() => verify(before, applied, clean), /RESTORE/);
  assert.throws(() => verify({}, {}, {}), /INPUT/);
  const other = structuredClone(before);
  other.documentId = "another";
  assert.throws(() => verify(before, applied, other), /CONTEXT/);
});

test("Der gesetzte PDF-Export muss jede Markierung am Zeilenende enthalten", async () => {
  const dir = path.join(__dirname, "../runs/testdoc3");
  const read = name => readFileSync(path.join(dir, name));
  const doc = JSON.parse(read("doc-1-gesetzt.json")).content;
  const tab = doc.tabs[0];
  tab.tabId = tab.tabProperties.tabId;
  const name = "hyphenwise.v1.test";
  const edits = JSON.parse(read("set-requests.json")).reverse();
  tab.documentTab.namedRanges = { [name]: { name, namedRanges: edits.map((e, i) => {
    const startIndex = e.insertText.location.index + i;
    return { name, namedRangeId: String(i), ranges: [{ startIndex, endIndex: startIndex + 1 }] };
  }) } };
  assert.deepEqual(await verifyMarkedPdf(doc, read("export-2.pdf")), { pages: 24, verifiedLineEnds: 410 });
  await assert.rejects(verifyMarkedPdf(doc, read("export-1.pdf")), /PDF_MARK/);
});

test("Originalvergleich erkennt eine zwischenzeitliche Bearbeitung auch nach inhaltlicher Rücknahme", () => {
  const { verifyOriginal } = require("../audit/original.js");
  const { before } = fixture();
  before.revisionId = "r1";
  const after = structuredClone(before);
  const copy = { documentId: "work" };
  assert.equal(verifyOriginal(before, after, copy).sameRevision, true);
  assert.throws(() => verifyOriginal(before, after, before), /IDENTITY/);
  assert.throws(() => verifyOriginal(before, { ...after, revisionId: "r2" }, copy), /REVISION/);
  assert.throws(() => verifyOriginal(before, { ...after, modified_time: "other" }, copy), /MODIFIED/);
  after.tabs[0].documentTab.documentStyle.marginRight = { magnitude: 42 };
  assert.throws(() => verifyOriginal(before, after, copy), /CONTENT/);
});
