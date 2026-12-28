// Prüft den Ablauf der Seitenleiste gegen einen nachgebauten Server mit den Dateien des REST-Laufs
// (runs/testdoc1): Export vor dem Setzen, Export nach dem Setzen, Export nach dem Entfernen.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const base = path.join(__dirname, "..");
const src = path.join(base, "src");
const F = require(path.join(base, "addon", "flow.js"));

const libs = {
  Core: require(path.join(src, "core.js")),
  Languages: require(path.join(src, "languages.js")),
  Pdf: require(path.join(src, "pdfreader.js")),
  Align: require(path.join(src, "align.js")),
  Layout: require(path.join(src, "layout.js")),
  Planner: require(path.join(src, "planner.js")),
  inflate: F.browserInflate, // derselbe Entpacker wie im Browser
};

const run = path.join(base, "runs", "testdoc1");
const pdf = (name) => fs.readFileSync(path.join(run, name)).toString("base64");

function fakeServer() {
  const source = JSON.parse(fs.readFileSync(path.join(run, "paragraphs.json"), "utf8"));
  const texts = source.map((p) => p.text);
  const ranges = new Map(); // id -> {key, at}
  let nextId = 0;
  let everSet = false;
  const snapshot = () => ({
    paragraphs: source.map((p, i) => ({
      key: i, text: texts[i], alignText: texts[i], skip: null,
      rightEdge: p.rightEdge, inTable: p.id.startsWith("t"),
    })),
  });
  return {
    texts,
    getSnapshot: async () => snapshot(),
    exportPdf: async () => {
      const b64 = ranges.size ? pdf("2-set.pdf") : everSet ? pdf("4-removed.pdf") : pdf("0-plain.pdf");
      return { base64: b64, bytes: b64.length, ms: 1 };
    },
    applyHyphens: async (edits) => {
      const res = { applied: 0, skipped: [], ids: {} };
      for (const e of edits) {
        if (texts[e.key] !== e.expect) { res.skipped.push(e.key); continue; }
        const asc = [...e.offsets].sort((a, b) => a - b);
        texts[e.key] = F.withHyphens(texts[e.key], asc);
        res.ids[e.key] = asc.map((p, j) => {
          const id = "r" + nextId++;
          ranges.set(id, { key: e.key, at: p + j });
          return id;
        });
        res.applied += asc.length;
      }
      everSet = true;
      return res;
    },
    removeHyphens: async (ids) => {
      const chosen = [...ranges.entries()].filter(([id]) => !ids || ids.includes(id));
      chosen.sort((a, b) => b[1].at - a[1].at);
      for (const [id, r] of chosen) {
        assert.strictEqual(texts[r.key][r.at], "-");
        texts[r.key] = texts[r.key].slice(0, r.at) + texts[r.key].slice(r.at + 1);
        ranges.delete(id);
      }
      return { removed: chosen.length, notHyphen: 0, ms: 1 };
    },
    countLeftovers: async () => ({ ranges: ranges.size, probeRanges: 0, benchRanges: 0, softHyphens: texts.join("").split("\u00AD").length - 1 }),
  };
}

test("Setzen trifft die Vorhersage und Entfernen stellt den Text wieder her", async () => {
  const server = fakeServer();
  const before = server.texts.slice();
  const flow = F.createFlow(server, libs);
  const rep = await flow.runSet();
  assert.strictEqual(rep.hyphensPlanned, 29);
  assert.strictEqual(rep.paragraphsPlanned, 15);
  assert.deepStrictEqual(rep.verify, { paragraphs: 15, ok: 15, keep: 29, drop: 0, midLine: 0, loneFragment: 0, unmatched: 0, longestRun: 4, pageEnds: 0 });
  const { pages, ...fin } = rep.final;
  assert.deepStrictEqual(fin, { hyphens: 29, hyphensVerified: 29, midLine: 0, loneFragment: 0, unmatched: 0, longestRun: 4, pageEnds: 0 });
  assert.strictEqual(Object.values(pages).reduce((a, b) => a + b, 0), 29); // jede Trennung einer Seite zugeordnet
  assert.strictEqual(rep.ok, true);
  assert.strictEqual(rep.rangesNow, 29);
  assert.strictEqual(rep.exports, 2);
  assert.strictEqual(rep.writes, 1);
  assert.strictEqual(rep.softHyphensAdded, 0);
  assert.strictEqual(rep.coverage, 100);
  // Bericht ohne Dokumenttext
  const json = JSON.stringify(rep);
  for (const t of before) if (t.length > 12) assert.ok(!json.includes(t.slice(0, 12)), "Bericht enthält Text");

  const rem = await flow.runRemove();
  assert.strictEqual(rem.removed, 29);
  assert.strictEqual(rem.identical, true);
  assert.strictEqual(rem.expected, 29);
  assert.strictEqual(rem.ok, true);
  assert.deepStrictEqual(server.texts, before);
});

test("Probelauf im Testdokument 1 mit den Ausschlussregeln von Code.gs (Erwartung für die Anleitung)", async () => {
  const server = fakeServer();
  const spec = JSON.parse(fs.readFileSync(path.join(run, "spec.json"), "utf8"));
  const source = JSON.parse(fs.readFileSync(path.join(run, "paragraphs.json"), "utf8"));
  const real = server.getSnapshot;
  server.getSnapshot = async () => {
    const snap = await real();
    for (const p of snap.paragraphs) {
      const s = spec.paragraphs.find((x) => x.id === source[p.key].id);
      if (s && s.style && s.style.startsWith("HEADING")) p.skip = "ueberschrift";
      if (s && s.footnoteAfter) {
        // Apps Script liefert den Text ohne Fußnotenzeichen; im PDF steht die Ziffer 1
        const at = spec.footnoteIndex - source[p.key].startIndex;
        p.text = p.alignText.slice(0, at) + p.alignText.slice(at + 1);
        p.skip = "nicht-nur-text";
      }
    }
    return snap;
  };
  const rep = await F.createFlow(server, libs).runSet();
  console.log(JSON.stringify({ statuses: rep.statuses, tableStatuses: rep.tableStatuses, planned: rep.paragraphsPlanned, hyphens: rep.hyphensPlanned, final: rep.final, linesPassedGate: rep.linesPassedGate, linesTotal: rep.linesTotal, coverage: rep.coverage, noWidth: rep.noWidth }));
  assert.strictEqual(rep.paragraphsPlanned, 14);
  assert.strictEqual(rep.hyphensPlanned, 28);
  const { pages, ...fin } = rep.final;
  assert.deepStrictEqual(fin, { hyphens: 28, hyphensVerified: 28, midLine: 0, loneFragment: 0, unmatched: 0, longestRun: 4, pageEnds: 0 });
  assert.deepStrictEqual(Object.keys(pages).sort(), ["1", "2"]);
  assert.strictEqual(rep.linesPassedGate, 74);
  assert.strictEqual(rep.coverage, 100);
  assert.strictEqual(Object.values(rep.tableStatuses).reduce((a, b) => a + b, 0), 4);
});

test("Ein abweichender Export führt zur Rücknahme statt zu falschen Strichen", async () => {
  const server = fakeServer();
  // Nach dem Schreiben liefert der Export den ungetrennten Stand: kein Strich steht dort, wo er soll
  const realExport = server.exportPdf;
  let n = 0;
  server.exportPdf = async () => (n++ === 1 ? { base64: pdf("0-plain.pdf"), bytes: 1, ms: 1 } : realExport());
  const flow = F.createFlow(server, libs);
  const rep = await flow.runSet();
  assert.strictEqual(rep.verify.keep, 0);
  assert.strictEqual(rep.rollback.removed, 29);
  assert.strictEqual(rep.final.hyphens, 0);
  assert.strictEqual(rep.verify.unmatched, 15);
  assert.strictEqual(rep.exports, 3);
  assert.strictEqual(rep.ok, false); // nichts gesetzt und Export nicht wiedergefunden: kein grünes Ergebnis
  assert.strictEqual(rep.rangesNow, 0);
});

test("Nach einer Rücknahme zählt nur, was Export 3 bestätigt (Abdeckung)", async () => {
  const server = fakeServer();
  // Export 2 bestätigt alles, die Prüfung verwirft aber einen Strich; Export 3 zeigt dann keinen Strich mehr
  const realExport = server.exportPdf;
  let n = 0;
  server.exportPdf = async () => (n++ === 2 ? { base64: pdf("0-plain.pdf"), bytes: 1, ms: 1 } : realExport());
  let first = true;
  const Planner = Object.assign({}, libs.Planner, {
    verify(plan, match) {
      const v = libs.Planner.verify(plan, match);
      if (first && v.keep.length) { first = false; return Object.assign({}, v, { keep: v.keep.slice(1), drop: v.drop.concat(v.keep[0]) }); }
      return v;
    },
  });
  const rep = await F.createFlow(server, Object.assign({}, libs, { Planner })).runSet();
  assert.strictEqual(rep.rollback.removed, 1);
  assert.strictEqual(rep.exports, 3);
  assert.strictEqual(rep.final.unmatched, 15);
  assert.strictEqual(rep.final.hyphensVerified, 0);
  assert.strictEqual(rep.idealCounted, 0); // keine Bestätigung aus Export 2 übernehmen
  assert.strictEqual(rep.coverage, 0);
  assert.strictEqual(rep.ok, false);
});

test("Fehler nach dem Schreiben: Schritt, Fehler und verbliebene Striche stehen im Bericht", async () => {
  const server = fakeServer();
  const realExport = server.exportPdf;
  let n = 0;
  server.exportPdf = async () => { if (n++ === 1) throw new Error("Zeitüberschreitung"); return realExport(); };
  const flow = F.createFlow(server, libs);
  const rep = await flow.runSet();
  assert.strictEqual(rep.ok, false);
  assert.strictEqual(rep.stage, "export2");
  assert.strictEqual(rep.error, "Zeitüberschreitung");
  assert.strictEqual(rep.rangesNow, 29);
  assert.strictEqual(rep.hyphensPlanned, 29);
  const rem = await flow.runRemove();
  assert.strictEqual(rem.removed, 29);
  assert.strictEqual(rem.identical, true);
});

test("Zweites Setzen ohne Entfernen wird abgelehnt und verfälscht den Vergleich nicht", async () => {
  const server = fakeServer();
  const before = server.texts.slice();
  const flow = F.createFlow(server, libs);
  await flow.runSet();
  const again = await flow.runSet();
  assert.strictEqual(again.refused, true);
  assert.strictEqual(again.ok, false);
  const rem = await flow.runRemove();
  assert.strictEqual(rem.identical, true);
  assert.deepStrictEqual(server.texts, before);
});

test("Weiche Trennstriche im Export von Test 4 werden gezählt", async () => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(base, "fixtures", "docs-test4.pdf")));
  const doc = await libs.Pdf.readDocsPdf(bytes, F.browserInflate);
  assert.ok(F.countShy(doc) > 0);
});

test("Steht ein Wortteil allein in seiner Zeile, gilt der Lauf als nicht bestanden", async () => {
  // dieselben Exporte, aber mit einer Regel, nach der jede Zeile nur aus einem Wortteil bestünde
  const Planner = { ...libs.Planner, loneWord: () => true };
  const rep = await F.createFlow(fakeServer(), { ...libs, Planner }).runSet();
  assert.strictEqual(rep.final.midLine, 0);
  assert.strictEqual(rep.final.loneFragment, rep.final.hyphens);
  assert.strictEqual(rep.ok, false);
});
