// Erprobung über REST: lässt den Ablauf der Seitenleiste (addon/flow.js) gegen ein echtes Dokument laufen.
// Statt Apps Script antwortet ein Ersatzserver aus Dateien: der Absatzstand aus documents.get und die
// PDF-Exporte export-1.pdf, export-2.pdf, … im Laufordner. Fehlt ein Export, hält der Lauf an und legt
// die Anfragen ab, die vorher über REST gestellt werden müssen (set-requests.json, rollback-requests.json).
// Danach den Export holen, unter dem verlangten Namen ablegen und den Lauf neu starten: Er ist
// deterministisch und kommt bis zum nächsten fehlenden Export weiter.
//
// Aufruf: node rest/flow-run.js <laufordner>   (erwartet doc-0.json und export-1.pdf)
// Ergebnis: report.json (Bericht wie in der Seitenleiste, ohne Dokumenttext) und eine Kurzfassung.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const base = path.join(__dirname, "..");
const src = path.join(base, "src");
const F = require(path.join(base, "addon", "flow.js"));
const { buildSnapshot } = require(path.join(__dirname, "rest-snapshot.js"));

const libs = {
  Core: require(path.join(src, "core.js")),
  Patterns: require(path.join(src, "patterns-de-1996.js")),
  Pdf: require(path.join(src, "pdfreader.js")),
  Align: require(path.join(src, "align.js")),
  Layout: require(path.join(src, "layout.js")),
  Planner: require(path.join(src, "planner.js")),
  inflate: F.browserInflate,
};

const NEED = "BRAUCHE ";

function fileServer(dir) {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, "doc-0.json"), "utf8"));
  const { snapshot, startIndex } = buildSnapshot(doc.content || doc);
  const texts = snapshot.paragraphs.map((p) => p.text);
  const ranges = new Map(); // id -> {key, at}
  let nextId = 0;
  let exports = 0;
  const pending = [];

  // Dokumentindex eines Zeichens im heutigen Stand: Absatzbeginn + alle Striche in früheren Absätzen
  const shiftBefore = (key) => [...ranges.values()].filter((r) => r.key < key).length;

  return {
    snapshot, startIndex, texts, pending,
    // Absätze aus einem einzigen Textteil: alignText ist dort der Text selbst und folgt dem heutigen Stand
    getSnapshot: async () => ({
      ...snapshot,
      paragraphs: snapshot.paragraphs.map((p, i) => ({ ...p, text: texts[i], alignText: p.alignText === p.text ? texts[i] : p.alignText })),
      ms: 0,
    }),
    exportPdf: async () => {
      exports++;
      const name = "export-" + exports + ".pdf";
      const file = path.join(dir, name);
      if (!fs.existsSync(file)) throw new Error(NEED + name);
      const b64 = fs.readFileSync(file).toString("base64");
      return { base64: b64, bytes: fs.statSync(file).size, ms: 0 };
    },
    applyHyphens: async (edits) => {
      const res = { applied: 0, skipped: [], failed: [], ids: {}, ms: 0 };
      const indexes = [];
      // Alle Anfragen beziehen sich auf den Stand vor diesem Aufruf und laufen von hinten nach vorn
      const before = [...ranges.values()];
      const shiftNow = (key) => before.filter((r) => r.key < key).length;
      for (const e of edits) {
        if (texts[e.key] !== e.expect) { res.skipped.push(e.key); continue; }
        const asc = [...e.offsets].sort((a, b) => a - b);
        for (const o of asc) indexes.push(startIndex[e.key] + shiftNow(e.key) + o);
        // Striche, die schon in diesem Absatz stehen, rücken um die neuen davor nach hinten
        for (const r of ranges.values()) if (r.key === e.key) r.at += asc.filter((o) => o <= r.at).length;
        texts[e.key] = F.withHyphens(texts[e.key], asc);
        res.ids[e.key] = asc.map((p, j) => {
          const id = "r" + nextId++;
          ranges.set(id, { key: e.key, at: p + j });
          return id;
        });
        res.applied += asc.length;
      }
      indexes.sort((a, b) => b - a);
      pending.push({ file: "set-requests.json", requests: indexes.map((i) => ({ insertText: { location: { index: i }, text: "-" } })) });
      return res;
    },
    removeHyphens: async (ids) => {
      const chosen = [...ranges.entries()].filter(([id]) => !ids || ids.includes(id));
      const indexes = chosen.map(([, r]) => startIndex[r.key] + shiftBefore(r.key) + r.at).sort((a, b) => b - a);
      chosen.sort((a, b) => b[1].key - a[1].key || b[1].at - a[1].at);
      for (const [id, r] of chosen) {
        if (texts[r.key][r.at] !== "-") throw new Error("kein Strich an der gemerkten Stelle");
        texts[r.key] = texts[r.key].slice(0, r.at) + texts[r.key].slice(r.at + 1);
        ranges.delete(id);
        // spätere Striche im selben Absatz rücken nach vorn
        for (const other of ranges.values()) if (other.key === r.key && other.at > r.at) other.at--;
      }
      pending.push({ file: ids ? "rollback-requests.json" : "remove-requests.json", requests: indexes.map((i) => ({ deleteContentRange: { range: { startIndex: i, endIndex: i + 1 } } })) });
      return { removed: chosen.length, notHyphen: 0, ms: 0 };
    },
    countLeftovers: async () => ({ ranges: ranges.size, probeRanges: 0, benchRanges: 0, softHyphens: texts.join("").split("­").length - 1 }),
  };
}

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 12);

async function main() {
  const dir = process.argv[2];
  const server = fileServer(dir);
  const flow = F.createFlow(server, libs);
  const rep = await flow.runSet();
  // Anfragen ablegen; bereits angewandte dürfen sich zwischen den Läufen nicht ändern
  for (const p of server.pending) {
    const file = path.join(dir, p.file);
    const json = JSON.stringify(p.requests);
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8") !== json) {
      throw new Error(p.file + " weicht vom letzten Lauf ab; Lauf ist nicht deterministisch");
    }
    fs.writeFileSync(file, json);
    p.sha = sha(json);
  }
  fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify(rep, null, 1));
  const need = rep.error && rep.error.startsWith(NEED) ? rep.error.slice(NEED.length) : null;
  const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  console.log(JSON.stringify({
    need, requests: server.pending.map((p) => ({ file: p.file, count: p.requests.length, sha: p.sha })),
    ...pick(rep, ["stage", "error", "ok", "pages", "linesTotal", "linesMatched", "linesPassedGate", "linesNotPlanned",
      "paragraphsUnmatched", "paragraphsPlanned", "hyphensPlanned", "ideal", "coverage", "coverageEstimate",
      "statuses", "linesByStatus", "failed", "noWidth", "verify", "final", "rollback", "readMs", "planMs", "scales"]),
  }, null, 1));
}
module.exports = { fileServer, libs };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
