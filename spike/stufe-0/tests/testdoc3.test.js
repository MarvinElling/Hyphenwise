// Prüft den Ablauf der Seitenleiste an Testdokument 3 (25 Seiten, Word-Import, drei Schriften, davon eine mit
// Ligaturen, mehrzeilige Fußnoten, Kopf- und zweizeilige Fußzeile) mit den echten Exporten vom 14.12.2026.
// Der gesetzte Stand wurde als Word-Datei mit den geplanten Strichen hochgeladen, nicht Strich für Strich
// geschrieben. Das Schreiben selbst ist im Lauf mit Testdokument 2 belegt (runs/testdoc2, Stand 07.12.2026).
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const base = path.join(__dirname, "..");
const F = require(path.join(base, "addon", "flow.js"));
const { fileServer, libs } = require(path.join(base, "rest", "flow-run.js"));

const run = path.join(base, "runs", "testdoc3");
const fs = require("node:fs");

/** Haupttext eines Dokumentstands aus documents.get, Fußnotenzeichen als ein Platzhalter (ein Index). */
function bodyText(file) {
  const doc = JSON.parse(fs.readFileSync(path.join(run, file), "utf8")).content;
  const content = doc.tabs[0].documentTab.body.content;
  const first = content.find((el) => el.paragraph).startIndex;
  let out = "";
  for (const el of content) {
    if (!el.paragraph) continue;
    for (const e of el.paragraph.elements) out += e.textRun ? e.textRun.content : "\u0001";
  }
  return { first, text: out };
}

/** Wendet deleteContentRange-Anfragen (absteigend, je ein Zeichen) auf einen Haupttext an. */
function applyDeletes(body, requests) {
  let t = body.text;
  for (const r of requests) {
    const i = r.deleteContentRange.range.startIndex - body.first;
    t = t.slice(0, i) + t.slice(i + 1);
  }
  return { first: body.first, text: t };
}

test("Testdokument 3: alle Fließtextabsätze über Seitenwechsel zugeordnet, alle Striche am Zeilenende", async () => {
  const server = fileServer(run);
  const before = server.texts.slice();
  const flow = F.createFlow(server, libs);
  const rep = await flow.runSet();
  assert.strictEqual(rep.error, undefined);
  assert.strictEqual(rep.pages, 25);
  assert.strictEqual(rep.paragraphsUnmatched, 0);
  // auch die ausgelassenen Absätze (Überschriften, Fußnotenzeichen) müssen zugeordnet sein, sonst fehlen
  // ihre Zeilen hier
  assert.strictEqual(rep.linesMatched, 1020);
  assert.strictEqual(rep.linesByStatus["ausgelassen:nicht-nur-text"], 158);
  assert.strictEqual(rep.linesByStatus["ausgelassen:ueberschrift"], 14);
  assert.strictEqual(rep.linesNotPlanned, 0); // jeder zugeordnete Fließtextabsatz besteht die Torprüfung
  assert.strictEqual(rep.linesPassedGate, 848);
  assert.strictEqual(rep.hyphensPlanned, 410);
  assert.deepStrictEqual(rep.verify, { paragraphs: 63, ok: 63, keep: 410, drop: 0, midLine: 0, loneFragment: 0, unmatched: 0, longestRun: 6, pageEnds: 7 });
  assert.strictEqual(rep.exports, 2);
  assert.strictEqual(rep.ok, true);
  // Mehr Striche als im Umbruch ohne Sicherheitsabstand heben die Abdeckung nicht über 100 %
  assert.strictEqual(rep.ideal, 409);
  assert.strictEqual(rep.idealCounted, 409);
  assert.strictEqual(rep.coverage, 100);
  const json = JSON.stringify(rep);
  for (const t of before) if (t.length > 12) assert.ok(!json.includes(t.slice(0, 12)), "Bericht enthält Text");

  const rem = await flow.runRemove();
  assert.strictEqual(rem.removed, 410);
  assert.strictEqual(rem.identical, true);
  assert.strictEqual(rem.ok, true);
  assert.deepStrictEqual(server.texts, before);
  // die Rücknahme-Anfragen führen den gesetzten Dokumentstand genau in den Ausgangsstand zurück
  const removal = server.pending.find((p) => p.file === "remove-requests.json").requests;
  assert.strictEqual(removal.length, 410);
  assert.deepStrictEqual(applyDeletes(bodyText("doc-1-gesetzt.json"), removal), bodyText("doc-0.json"));
});
