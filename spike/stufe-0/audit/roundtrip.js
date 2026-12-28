// Unabhängige Nachprüfung mit drei vollständigen documents.get-Antworten.
// Nur lokal verwenden. Es werden keine Anfragen gestellt oder Dokumentinhalte ausgegeben.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { isDeepStrictEqual: same } = require("node:util");

function check(ok, code) {
  if (!ok) throw new Error(code);
}

function singleTab(doc) {
  const tab = doc.tabs?.[0];
  const data = tab?.documentTab || tab;
  check(doc.documentId && doc.tabs?.length === 1 && tab.tabId && !tab.childTabs?.length &&
    data?.body?.content?.length && data.documentStyle, "INPUT");
  return data;
}

// Text in UTF-16-Positionen des Hauptteils, einschließlich verschachtelter Tabellen.
// Benannte Bereiche in Kopfzeilen und Fußnoten dürfen nie als Treffer zählen.
function paragraphs(data, marks) {
  const out = [];
  function visit(content) {
    for (const block of content) {
      if (block.table) {
        for (const row of block.table.tableRows) for (const cell of row.tableCells) visit(cell.content);
      } else if (block.tableOfContents) {
        visit(block.tableOfContents.content);
      } else if (block.paragraph) {
        let value = "";
        const inserted = [];
        for (const el of block.paragraph.elements) {
          if (!el.textRun) { value += "\uFFFC"; continue; }
          const s = el.textRun.content;
          check(Number.isInteger(el.startIndex) && el.endIndex === el.startIndex + s.length, "OFFSET");
          for (let i = 0; i < s.length; i++) {
            if (marks.delete(el.startIndex + i)) {
              check(s[i] === "-", "CHARACTER");
              inserted.push(value.length);
            }
            value += s[i];
          }
        }
        // Keine natürliche Bindestrichfolge als neue Trennung akzeptieren.
        // Die Nachbarbuchstaben können zu einem anderen Textlauf gehören.
        for (const i of inserted) {
          check(/\p{L}-\p{L}$/u.test(value.slice(Math.max(0, i - 2), i + 2).normalize("NFC")), "BOUNDARY");
        }
        for (const i of inserted.reverse()) value = value.slice(0, i) + value.slice(i + 1);
        out.push(value);
      }
    }
  }
  visit(data.body.content);
  check(out.length && !marks.size, "UNMATCHED");
  return out;
}

function markedOffsets(applied) {
  const b = singleTab(applied);
  const own = n => n.startsWith("hyphenwise.v1.");
  const groups = Object.keys(b.namedRanges || {}).filter(own);
  check(groups.length === 1, "RUN");
  const positions = new Set(), ids = new Set();
  for (const nr of b.namedRanges[groups[0]].namedRanges) {
    const r = nr.ranges?.[0];
    check(nr.name === groups[0] && nr.namedRangeId && !ids.has(nr.namedRangeId) &&
      nr.ranges?.length === 1 && !r.segmentId && (!r.tabId || r.tabId === applied.tabs[0].tabId) &&
      Number.isInteger(r.startIndex) && r.endIndex === r.startIndex + 1 &&
      !positions.has(r.startIndex), "RANGE");
    positions.add(r.startIndex);
    ids.add(nr.namedRangeId);
  }
  check(ids.size > 0, "RANGE");
  return positions;
}

function verify(before, applied, restored) {
  const [a, b] = [before, applied, restored].map(singleTab);
  for (const doc of [applied, restored]) {
    check(doc.documentId === before.documentId && doc.tabs[0].tabId === before.tabs[0].tabId &&
      doc.suggestionsViewMode === before.suggestionsViewMode, "CONTEXT");
  }
  check(!Object.keys(a.namedRanges || {}).some(n => n.startsWith("hyphenwise.v1.")), "RUN");
  const positions = markedOffsets(applied);
  const marks = positions.size;
  check(same(paragraphs(a, new Set()), paragraphs(b, positions)), "TEXT");
  check(same(before.tabs, restored.tabs), "RESTORE");
  return { marks, textMatches: true, tabsRestored: true };
}

// Vom Trennplan unabhängig. Der PDF-Leser und der Textabgleich sind dieselben wie im Add-on.
async function verifyMarkedPdf(applied, bytes) {
  const positions = markedOffsets(applied);
  const { buildSnapshot } = require("../rest/rest-snapshot.js");
  const { libs } = require("../rest/flow-run.js");
  const { snapshot, startIndex } = buildSnapshot(singleTab(applied));
  const pdf = await libs.Pdf.readDocsPdf(bytes, libs.inflate);
  check(pdf.pages.length && pdf.pages.every(p => !p.unsupported), "PDF_UNSUPPORTED");
  const aligned = libs.Align.alignParagraphs(
    snapshot.paragraphs.map(p => ({ id: p.key, text: p.alignText })), pdf.lines);
  for (const index of positions) {
    const key = startIndex.findLastIndex(i => i <= index);
    const p = snapshot.paragraphs[key], offset = index - startIndex[key];
    check(p && p.alignText === p.text && p.text[offset] === "-" &&
      aligned.get(key)?.lines.some(l => l.end === offset + 1 && l.line.text.endsWith("-")), "PDF_MARK");
  }
  return { pages: pdf.pages.length, verifiedLineEnds: positions.size };
}

function pdfLayout(file) {
  const text = execFileSync("pdftotext", ["-layout", path.resolve(file), "-"], {
    stdio: ["ignore", "pipe", "ignore"], maxBuffer: 32 * 1024 * 1024,
  });
  check(text.toString("utf8").trim().length, "EMPTY_PDF");
  return text;
}

async function main() {
  const args = process.argv.slice(2);
  try {
    check([3,5,6].includes(args.length), "ARGS");
    const docs = args.slice(0,3).map(file => JSON.parse(fs.readFileSync(file, "utf8")));
    const result = verify(...docs);
    if (args.length >= 5) {
      check(pdfLayout(args[3]).equals(pdfLayout(args.at(-1))), "PDF_LAYOUT");
      result.pdfTextRestored = true;
    }
    if (args.length === 6) Object.assign(result, await verifyMarkedPdf(docs[1], fs.readFileSync(args[4])));
    console.log(JSON.stringify(result));
  } catch (e) {
    // Auch JSON-Parserfehler können Dokumenttext enthalten.
    const msg = /^[A-Z_]{1,20}$/.test(e.message) ? e.message : "INPUT";
    console.error("Vergleich fehlgeschlagen (" + msg + ")");
    process.exitCode = 1;
  }
}
if (require.main === module) main();
module.exports = { verify, verifyMarkedPdf, markedOffsets, singleTab };
