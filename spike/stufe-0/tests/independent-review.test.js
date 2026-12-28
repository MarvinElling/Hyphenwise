"use strict";
// Kontrollfälle aus der unabhängigen Freigabeprüfung. Keine Google-Zugriffe.
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { documentApp } = require("./document-app.js");
const { tokenize } = require("../src/pdfreader.js");

function source() {
  const d = documentApp();
  d.api.TEST_SOURCES_ = [d.api.hash_(d.state.id)];
  return d;
}

function overrideTab(d, change) {
  const docs = d.api.Docs.Documents;
  const read = docs.get;
  docs.get = (...args) => {
    const doc = read(...args);
    if (doc.tabs) change(doc.tabs[0].documentTab);
    return doc;
  };
}

function suggested(tab, section) {
  tab[section] = { side: { content: [{ paragraph: { elements: [{
    textRun: { content: "Vorläufiger Text\n", suggestedInsertionIds: ["proposal"] }
  }] } }] } };
}

for (const section of ["headers", "footers", "footnotes"]) {
  test("Ein Vorschlag in " + section + " verhindert die Erstellung der Kopie", () => {
    const d = source();
    overrideTab(d, tab => suggested(tab,section));
    const result = d.api.createWorkingCopy("first");
    assert.equal(result.url, undefined);
    assert.equal(d.files.size, 0);
    assert.equal(d.state.batches.length, 0);
  });

  test("Ein neuer Vorschlag in " + section + " sperrt die vorgeprüfte Kopie", () => {
    const d = source();
    d.allow();
    const guard = d.guard();
    overrideTab(d, tab => suggested(tab,section));
    assert.throws(() => d.set([3],guard), /HW_(SUGGESTIONS|CHANGED)/);
    assert.equal(d.state.batches.length, 0);
    assert.equal(d.body.getText(), "Arzneimittel");
  });
}

test("Seitenloses Original erzeugt keine unbrauchbare Arbeitskopie", () => {
  const d = source();
  overrideTab(d, tab => { tab.documentStyle.documentMode = { mode: "PAGELESS" }; });
  const result = d.api.createWorkingCopy("first");
  assert.equal(result.url, undefined);
  assert.equal(d.files.size, 0);
});

test("Leere Vorschlagsfelder blockieren keine regulären Dokumente", () => {
  const d = source();
  overrideTab(d, tab => {
    tab.headers = { header: { content: [{ paragraph: { elements: [{
      textRun: { content: "Freigegeben\n", suggestedInsertionIds: [], suggestedTextStyleChanges: {} }
    }] } }] } };
  });
  d.allow();
  const result = d.set([3]);
  assert.equal(d.api.removeHyphens(null,result.guard).restored,true);
});

test("PDF-Tokenizer beendet unvollständige Tokens kontrolliert", () => {
  for (const token of ["<4142", "(unvollständig", ">", ")"]) {
    assert.throws(() => tokenize(token).next(), /PDF/, token);
  }
  assert.equal(tokenize("<4142>").next().value.v, "AB");
  assert.equal(tokenize("(Text)").next().value.v, "Text");
});

test("Ein abgeschnittener PDF-Export bricht die Verarbeitung rechtzeitig ab", () => {
  // Das Zeitlimit bleibt auch bei einer synchron festhängenden PDF-Leseroutine wirksam.
  const file = JSON.stringify(require.resolve("../src/pdfreader.js"));
  const program = "require(" + file + ").readDocsPdf(Buffer.from('%PDF-1.6\\n1 0 obj\\n<<'),d=>d)"
    + ".then(()=>process.exitCode=2,err=>{ process.exitCode = /PDF/.test(err.message) ? 0 : 3; });";
  const result = spawnSync(process.execPath, ["-e",program], { timeout: 2500 });
  assert.ifError(result.error);
  assert.equal(result.status, 0);
});
