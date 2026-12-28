// Auswertung gespeicherter PDF-Paare, ohne den Planer erneut auszuführen.
// node audit/layout.js [runs/testdoc3 ...]   (keine Netzwerk- oder Schreibzugriffe)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { buildSnapshot } = require("../rest/rest-snapshot.js");
const { readDocsPdf } = require("../src/pdfreader.js");
const { alignParagraphs } = require("../src/align.js");
const { inflateSync } = require("node:zlib");

// Interne einfache Leerzeichen: tatsächlicher Vorschub relativ zum Nennwert
// der Schrift. Nur Blocksatz, ohne die letzte Zeile jedes Absatzes.
function spaces(line) {
  const ratios = [];
  const glyphs = line.items.filter(g => g.ch);
  for (let i = 1; i < glyphs.length - 1; i++) {
    const g = glyphs[i], next = glyphs[i + 1];
    if (g.ch !== " " || /\s/u.test(glyphs[i - 1].ch + next.ch)) continue;
    if (g.font !== next.font || g.size !== next.size || Math.abs(g.y - next.y) > 0.01) continue;
    assert.ok(g.w0 > 0 && next.x > g.x, "Ungültige Breite im PDF");
    ratios.push((next.x - g.x) / (g.size * g.w0 / 1000));
  }
  return ratios;
}

async function archive(dir) {
  const read = file => fs.readFileSync(path.join(dir, file));
  const snapshot = file => buildSnapshot(JSON.parse(read(file)).content);
  const before = snapshot("doc-0.json"), after = snapshot("doc-1-gesetzt.json");
  const positions = JSON.parse(read("set-requests.json")).map(r => r.insertText.location.index);
  return measure(path.basename(dir), before, after, positions, read("export-1.pdf"), read("export-2.pdf"));
}

// Direkt aus den gesicherten Antworten des Add-ons, auch nach Teilrücknahmen.
async function documents(inputs) {
  const { singleTab, markedOffsets, verify } = require("./roundtrip.js");
  assert.equal(inputs.length, 5, "Vorher, gesetzt und entfernt als JSON sowie Vorher- und Satz-PDF angeben");
  const [before, after, restored] = inputs.slice(0, 3).map(f => JSON.parse(fs.readFileSync(f, "utf8")));
  verify(before, after, restored);
  const positions = [...markedOffsets(after)].sort((a, b) => a - b).map((p, i) => p - i);
  return measure("Docs", buildSnapshot(singleTab(before)), buildSnapshot(singleTab(after)), positions,
    fs.readFileSync(inputs[3]), fs.readFileSync(inputs[4]));
}

async function measure(document, before, after, positions, plainPdf, markedPdf) {
  const paragraphs = before.snapshot.paragraphs.filter(p => !p.skip && p.text.trim());
  assert.equal(before.snapshot.paragraphs.length, after.snapshot.paragraphs.length);
  const ends = new Map();
  for (const p of paragraphs) {
    const start = before.startIndex[p.key];
    let updated = p.text;
    const offsets = positions.map(i => i - start)
      .filter(i => i > 0 && i < p.text.length).sort((a, b) => a - b);
    for (const i of offsets.slice().reverse()) updated = updated.slice(0, i) + "-" + updated.slice(i);
    assert.ok(updated === after.snapshot.paragraphs[p.key].text, "Dokumentstände passen nicht zum Plan");
    // Nach dem Einfügen liegen i frühere Striche vor dem jeweiligen Strich.
    ends.set(p.key, new Set(offsets.map((o, i) => o + i + 1)));
  }

  const runs = {};
  let inserted = 0, pageBreaks = 0;
  async function inspect(doc, bytes, marked) {
    const pdf = await readDocsPdf(new Uint8Array(bytes), inflateSync);
    assert.ok(pdf.pages.length && pdf.pages.every(p => !p.unsupported), "PDF-Format nicht unterstützt");
    const matches = alignParagraphs(doc.snapshot.paragraphs.map(p => ({ id: p.key, text: p.alignText })), pdf.lines);
    const widths = [];
    let lines = 0, justified = 0;
    for (const p of paragraphs) {
      const match = matches.get(p.key);
      assert.ok(match, "Absatz " + p.key + " fehlt im PDF");
      lines += match.lines.length;
      let run = 0;
      for (const [i, part] of match.lines.entries()) {
        const next = match.lines[i + 1];
        if (next && p.alignment === "JUSTIFY") {
          justified++;
          widths.push(...spaces(part.line));
        }
        if (marked && next && ends.get(p.key).has(part.end)) {
          assert.ok(part.line.text.endsWith("-"));
          inserted++;
          if (part.line.page !== next.line.page) pageBreaks++;
          run++;
        } else if (run) {
          runs[run] = (runs[run] || 0) + 1;
          run = 0;
        }
      }
    }
    widths.sort((a, b) => a - b);
    assert.ok(widths.length > 0);
    const p95 = widths[Math.ceil(widths.length * 0.95) - 1];
    return { pages: pdf.pages.length, lines, justified, spaces: widths.length,
      overDouble: widths.filter(w => w > 2).length, p95: +p95.toFixed(2) };
  }

  const original = await inspect(before, plainPdf, false);
  const set = await inspect(after, markedPdf, true);
  assert.equal(inserted, positions.length, "Nicht alle geplanten Striche am Zeilenende nachgewiesen");
  return { document, paragraphs: paragraphs.length, original, set, inserted, pageBreaks, runs };
}

async function main() {
  const dirs = process.argv.slice(2);
  if (dirs[0] === "--docs") return console.log(JSON.stringify(await documents(dirs.slice(1)), null, 2));
  if (!dirs.length) dirs.push(path.join(__dirname, "../runs/testdoc3"));
  for (const dir of dirs) console.log(JSON.stringify(await archive(dir), null, 2));
}
main().catch(e => { console.error("Layoutvergleich fehlgeschlagen", e.code || "INPUT"); process.exitCode = 1; });
