"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const T = require("../src/typography.js");
const L = require("../src/layout.js");
const F = require("../addon/flow.js");
const { libs, fileServer } = require("../rest/flow-run.js");

function fixture(marked, width, pages = [0, 0, 0, 0, 0, 0]) {
  const text = marked.replaceAll("|", "");
  let start = 0;
  const words = marked.split(" ").map(token => {
    let word = "";
    const breaks = [];
    for (const ch of token) {
      if (ch === "|") breaks.push(start + word.length);
      else word += ch;
    }
    const result = { word, start, breaks };
    start += word.length + 1;
    return result;
  });
  return { text, words, widths: new Array(text.length).fill(1), widthFor: () => width,
    markWidth: () => 1, safety: 0, locale: "de-DE", alignment: "JUSTIFY",
    lines: pages.map(page => ({ line: { page } })) };
}

test("Wortfugen sind ein Bonus und erzeugen keine neuen sprachlichen Kandidaten", () => {
  assert.ok(T.penalty("Datenschutz", 5, "de-DE") < T.penalty("Datenmuster", 5, "de-DE"));
  assert.ok(T.penalty("lighthouse", 5, "en-GB") < T.penalty("lightmetal", 5, "en-US"));
  assert.equal(T.penalty("Te\u0308stwort", 3, "de-DE"), Infinity); // nur zwei sichtbare Buchstaben
  assert.equal(T.penalty("Testbüro", 6, "de-DE"), Infinity);
  assert.deepEqual(T.choose(fixture("Das ist der Datenschutz im Test", 18)), []);
});

test("Sicherheitsreserve, unbekannte Breite, Einzelwort und alleinstehender Rest verhindern den Strich", () => {
  const input = fixture("Das ist ein Bei|spiel zur Probe", 16);
  assert.deepEqual(T.choose(input), [15]);
  assert.deepEqual(T.choose({ ...input, safety: 0.05 }), []);
  assert.deepEqual(T.choose({ ...input, markWidth: () => null }), []);
  assert.deepEqual(T.choose(fixture("Das ist ein Bei|spiel", 16)), []);
  assert.deepEqual(T.choose(fixture("Bei|spiel zur Probe", 6)), []);
  assert.deepEqual(T.choose(fixture("Das ist ein Be|ispiel zur Probe", 15)), []);
  assert.deepEqual(T.choose(fixture("Das ist ein Bei|spiel zur Probe", 16, [0, 1, 1])), []);
});

test("Die Folgezeile kann die Auswahl ändern, nach einer Korrektur entstehen keine neuen Stellen", () => {
  const a = fixture("Das ist ein Bei|spiel zur Prü|fung der gro|ßen Häu|ser des Lan|des", 17);
  const b = { ...a, lines: fixture("", 17, [0, 1, 1, 1, 1, 1]).lines };
  assert.deepEqual(T.choose(a), [15]);
  assert.deepEqual(T.choose(b), [28]);
  assert.deepEqual(T.choose({ ...b, retain: new Set([15]) }), []);
  assert.deepEqual(T.choose({ ...a, widthFor: line => line ? 17 : 14 }), [28]);
});

test("Serien und Seitenenden zählen eigene Striche in UTF-16-Positionen, feste Striche bleiben ungezählt", () => {
  const lines = [6, 12, 19, 25, 30].map((end, i) => ({ end, line: { page: Number(i >= 2) } }));
  assert.deepEqual(T.inspect([5, 10, 22], { lines }), { longest: 2, pageEnds: [10] });
  assert.deepEqual(T.inspect([], { lines }), { longest: 0, pageEnds: [] });
});

test("Viele Spaltenbreiten und Seitenwechsel halten Serien, Trennstellen und Zeilenanzahl ein", () => {
  let plans = 0;
  const text = ("Die Ver|wal|tung prüft die neu|en Ver|fah|ren zum Da|ten|schutz mit einer Bei|spiel|da|tei. ").repeat(6).trim();
  for (let width = 17; width < 70; width++) {
    for (const alignment of ["JUSTIFY", "LEFT"]) {
      const input = fixture(text, width);
      const n = L.greedy(input.text, input.widths, input.widthFor).breaks.length + 1;
      input.lines = Array.from({ length: n }, (_, i) => ({ line: { page: Math.floor(i / 7) } }));
      const chosen = T.choose({ ...input, alignment });
      if (!chosen.length) continue;
      plans++;
      const available = new Set(input.words.flatMap(w => w.breaks));
      assert.ok(chosen.every(p => available.has(p)));
      const marked = F.withHyphens(input.text, chosen);
      const { breaks, forced } = L.greedy(marked, new Array(marked.length).fill(1), input.widthFor);
      assert.ok(!forced && breaks.length < n);
      assert.ok(chosen.every((p, i) => breaks.includes(p + i + 1)));
      const match = { lines: [...breaks, marked.length].map((end, i) => ({ ...input.lines[i], end })) };
      const stats = T.inspect(chosen, match);
      assert.ok(stats.longest <= 2);
      assert.deepEqual(stats.pageEnds, []);
    }
  }
  assert.ok(plans > 50);
});

test("25 archivierte Docs-Seiten, 848 geprüfte Zeilen, keine Schreibzugriffe in der Vorschau", async () => {
  const server = fileServer(path.join(__dirname, "../runs/testdoc3"));
  let repaired = 0;
  const Planner = { ...libs.Planner, planParagraph(p, ctx) {
    const plan = libs.Planner.planParagraph(p, ctx);
    if (!plan.hyphens) return plan;
    assert.ok(plan.linesAfter <= plan.linesBefore);
    const lines = [...plan.predicted, plan.finalText.length].map((end, i) => ({ end, line: p.match.lines[i].line }));
    const stats = T.inspect(plan.hyphens, { lines });
    assert.ok(stats.longest <= 2);
    assert.deepEqual(stats.pageEnds, []);
    if (plan.hyphens.length >= 2) {
      const hit = plan.hyphens[0];
      const shifted = lines.map(l => ({ ...l, line: { page: Number(l.end > hit + 1) } }));
      const subset = plan.repair(plan.hyphens, [hit], shifted);
      assert.ok(!subset.includes(hit));
      assert.ok(subset.every(o => plan.hyphens.includes(o)));
      if (subset.length) repaired++;
    }
    return plan;
  } };
  const flow = F.createFlow(server, { ...libs, Planner });
  flow.configure("de-DE", "", "balanced");
  const report = await flow.runGate();
  assert.equal(report.ok, true, report.error);
  assert.equal(report.linesPassedGate, 848);
  assert.equal(report.hyphensPlanned, 308); // zusätzliche, belegte Wortfuge
  assert.equal(report.compactCount, 410);
  assert.equal(report.omitted, 302); // geänderte Positionen, keine Nettodifferenz
  assert.equal(report.coverage, null);
  assert.ok(repaired > 10);
  assert.equal(report.writes, 0);
  assert.deepEqual(server.pending, []);
});

test("Ein unbekanntes Profil wird vor jedem Dokumentzugriff abgewiesen", async () => {
  const flow = F.createFlow({}, libs);
  flow.configure("de-DE", "", "unbekannt");
  const rep = await flow.runGate();
  assert.equal(rep.ok, false);
  assert.ok(rep.error);
  assert.deepEqual(rep.calls, []);
});

// Ein zweiter Seitenwechsel rückt nach der ersten Korrektur um einen Absatz.
// Kontrolliert werden die echten Auswahl-, Zuordnungs- und Rücknahmefunktionen.
// Die einzelnen Absätze haben hier genau eine mögliche Trennung.
function pagination({ changes, conflict = false }) {
  const starts = ["Eine", "Diese", "Unsere", "Seine", "Ihre"];
  const paragraphs = starts.map((s, key) => {
    const text = s + " Verwaltung entscheidet über die Anträge.";
    return { key, text, alignText: text };
  });
  const marked = new Set(), removed = [];
  let generation = 0;
  const server = {
    getSnapshot: async () => ({ paragraphs }),
    exportPdf: async () => ({ base64: "AA==" }),
    countLeftovers: async () => ({ ranges: marked.size, probeRanges: 0, softHyphens: 0 }),
    applyHyphens: async edits => {
      for (const edit of edits) marked.add(edit.key);
      generation++;
      return { applied: edits.length, skipped: [], guard: { generation },
        ids: Object.fromEntries(edits.map(e => [e.key, ["mark" + e.key]])) };
    },
    removeHyphens: async (ids, guard) => {
      assert.equal(guard.generation, generation);
      if (conflict && generation === 2) throw Error("HW_CHANGED");
      const key = generation - 1;
      assert.deepEqual(ids, ["mark" + key]);
      assert.ok(marked.delete(key));
      removed.push(...ids);
      return { removed: 1, notHyphen: 0, guard: { generation: ++generation } };
    },
  };
  const Pdf = { readDocsPdf() {
    const lines = [];
    let page = 0;
    for (const { key, text } of paragraphs) {
      if (!marked.has(key)) {
        lines.push({ text, page, items: [] });
        continue;
      }
      const at = starts[key].length + 4;
      lines.push({ text: text.slice(0, at) + "-", page, items: [] });
      if (generation <= changes && key === generation - 1) page++;
      lines.push({ text: text.slice(at), page, items: [] });
    }
    return { pages: [{}, {}], lines };
  } };
  const Planner = { ...libs.Planner, planParagraph({ text }) {
    const at = text.indexOf("waltung");
    return { status: "geplant", ideal: 1, hyphens: [at], predicted: [at + 1],
      finalText: F.withHyphens(text, [at]), repair: (keep, ends) => keep.filter(p => !ends.includes(p)) };
  } };
  const flow = F.createFlow(server, { ...libs, Pdf, Planner });
  flow.configure("de-DE", "", "balanced");
  return { flow, removed };
}

test("Verschobene Seitenenden verwenden nur eigene IDs und immer den letzten Schreibbeleg", async () => {
  const { flow, removed } = pagination({ changes: 2 });
  const r = await flow.runSet();
  assert.ok(r.ok, r.error);
  assert.deepEqual(removed, ["mark0", "mark1"]);
  assert.equal(r.writes, 3);
  assert.equal(r.exports, 4);
  assert.equal(r.rollback.removed, 2);
  assert.equal(r.final.pageEnds, 0);
  assert.equal(r.final.hyphensVerified, 3);
  assert.equal(r.verifiedShare, 3 / 5);
  assert.ok(!JSON.stringify(r).includes("mark0"));
});

test("Ständig wechselnde Seitenenden führen zu einer begrenzten Zahl Korrekturen und einem sichtbaren Rest", async () => {
  const { flow, removed } = pagination({ changes: 5 });
  const r = await flow.runSet();
  assert.equal(r.ok, true, r.error);
  assert.equal(removed.length, 3);
  assert.equal(r.final.pageEnds, 1);
  assert.equal(r.final.hyphensVerified, 2);
  assert.equal(r.exports, 5);
});

test("Eine fremde Änderung zwischen den Korrekturen sperrt das PDF ohne erneuten Schreibversuch", async () => {
  const { flow, removed } = pagination({ changes: 2, conflict: true });
  const r = await flow.runSet();
  assert.equal(r.ok, false);
  assert.match(r.error, /geändert/);
  assert.equal(flow.state.pdf, null);
  assert.deepEqual(removed, ["mark0"]);
  assert.equal(r.rangesNow, 4);
});
