// Synthetische Exporte mit gültiger Positivkontrolle für jede Schutzgrenze.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { deflateSync, inflateSync } = require("node:zlib");
const { browserInflate } = require("../addon/flow.js");
const { readDocsPdf, parseCMap, tokenize } = require("../src/pdfreader.js");

const MIB = 1024 * 1024;
const ERROR = { message: "HW_PDF" };
const CONTENT = "BT /F1 10 Tf (Test) Tj ET";
const FONT = "<< /Type /Font /Subtype /Type1 /BaseFont /Probe /FirstChar 32 /Widths [" + "500 ".repeat(96) + "] >>";

// Seiten teilen dieselbe Schrift und denselben Inhaltsstrom. Die Längen sind Bytezahlen
// und berücksichtigen auch komprimierte Daten, die keine UTF-8-Zeichenfolge darstellen.
function sample({
  content = CONTENT, pages = 1, children, count = pages, font = FONT, extra = "null",
  length = content.length, filter = "", box = "[0 0 612 792]", contents = "4 0 R",
} = {}) {
  const kids = children ?? Array.from({ length: pages }, (_, i) => (i + 6) + " 0 R").join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count " + count + " /Kids [" + kids + "] /MediaBox " + box
      + " /Resources << /Font << /F1 3 0 R >> >> >>",
    font,
    "<< /Length " + length + " " + filter + " >>\nstream\n" + content + "\nendstream",
    extra,
    ...Array(pages).fill("<< /Type /Page /Parent 2 0 R /Contents " + contents + " >>"),
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = ["0000000000 65535 f "];
  for (const [i, body] of objects.entries()) {
    offsets.push(String(pdf.length).padStart(10, "0") + " 00000 n ");
    pdf += (i + 1) + " 0 obj\n" + body + "\nendobj\n";
  }
  const xref = pdf.length;
  pdf += "xref\n0 " + offsets.length + "\n" + offsets.join("\n") + "\ntrailer\n<< /Size " + offsets.length
    + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  return Buffer.from(pdf, "latin1");
}

function rejectSample(opts, inflate = inflateSync) {
  return assert.rejects(readDocsPdf(sample(opts), inflate), ERROR);
}

test("64 komprimierte Seiten mit über 180.000 Zeichen behalten jede Zeile und ihre Lage", async () => {
  const line = "Silbentrennung und lesbare Dokumente mit gleichbleibendem Zeilenabstand.";
  const content = "BT /F1 10 Tf 14 TL 60 730 Td " + ("(" + line + ") Tj T* ").repeat(42) + "ET";
  const data = deflateSync(Buffer.from(content, "latin1")).toString("latin1");
  const pdf = await readDocsPdf(sample({ content: data, filter: "/Filter /FlateDecode", pages: 64 }), browserInflate);
  assert.equal(pdf.pages.length, 64);
  assert.equal(pdf.lines.length, 64 * 42);
  assert.ok(pdf.lines.length * line.length > 180000);
  for (const [i, page] of pdf.pages.entries()) {
    assert.equal(page.index, i);
    assert.equal(page.lines.length, 42);
    for (const [j, l] of page.lines.entries()) {
      assert.equal(l.text, line);
      assert.equal(l.page, i);
      assert.equal(l.y, 62 + j * 14);
      assert.equal(l.x0, 60);
      assert.equal(l.x1, 60 + line.length * 5);
    }
  }
});

test("Deflate hält die vorgegebene Bytezahl ein und bricht schon bei einem Byte mehr ab", async () => {
  const data = Buffer.alloc(65537, 65), compressed = deflateSync(data);
  const bytes = await browserInflate(compressed, { maxOutputLength: data.length });
  assert.ok(data.equals(bytes));
  await assert.rejects(browserInflate(compressed, { maxOutputLength: data.length - 1 }), ERROR);
  const opts = { content: compressed.toString("latin1"), filter: "/Filter /FlateDecode" };
  await rejectSample(opts, () => { throw Error("vertraulicher Inhalt des Exports"); });
  await rejectSample({ filter: "/Filter /Unbekannt" });
});

test("Jeder Entpackungsschritt belastet das Budget, auch bei erneutem Zugriff auf denselben Strom", async () => {
  const lengths = [], large = new Uint8Array(16 * MIB);
  const inflate = (_, { maxOutputLength }) => {
    lengths.push(maxOutputLength);
    return lengths.length === 4 ? Buffer.from(CONTENT) : large;
  };
  await rejectSample({ pages: 2, filter: "/Filter [" + "/FlateDecode ".repeat(4) + "]" }, inflate);
  assert.deepEqual(lengths, [large.length, large.length, large.length, large.length, large.length - CONTENT.length]);
  await rejectSample({ filter: "/Filter [" + "/FlateDecode ".repeat(5) + "]" }, inflate);
  assert.equal(lengths.length, 5);
  await assert.rejects(readDocsPdf(new Uint8Array(32 * MIB + 1), inflate), ERROR);
});

test("Objektlängen, Seitenzahlen und Verweise müssen bis zum Dateiende konsistent bleiben", async () => {
  const pdf = await readDocsPdf(sample({ length: "5 0 R", extra: String(CONTENT.length) }), inflateSync);
  assert.equal(pdf.lines[0].text, "Test");
  for (const length of [-1, 0, 1.5, CONTENT.length + 2, "4 0 R", "123 0 R"]) await rejectSample({ length });
  for (const children of ["2 0 R", "6 0 R 6 0 R", "999 0 R", "3 0 R", ""]) await rejectSample({ children });
  await rejectSample({ count: 2 });
  await rejectSample({ pages: 1001 });
  await rejectSample({ box: "[0 0 0 792]" });
  await rejectSample({ contents: "[4 0 R 9999 0 R]" });
  const valid = sample();
  for (const length of [0, 8, valid.indexOf("endstream"), valid.indexOf("trailer"), valid.indexOf("startxref"), valid.length - 4]) {
    await assert.rejects(readDocsPdf(valid.subarray(0, length), inflateSync), ERROR);
  }
});

test("PDF-Schlüsselwörter im Text bleiben lesbar, beschädigte xref-Positionen führen zum Abbruch", async () => {
  const text = "Stichwort endobj 999 0 obj /ObjStm trailer startxref";
  const data = sample({ content: "BT /F1 10 Tf (" + text + ") Tj ET" });
  const pdf = await readDocsPdf(data, inflateSync);
  assert.equal(pdf.lines[0].text, text);
  const raw = data.toString("latin1");
  for (const invalid of [
    raw.replace(/startxref\n\d+/, "startxref\n1"),
    raw.replace(/\d{10} 00000 n/, "0000000000 00000 n"),
    raw.replace("/Size 7", "/Size 8"),
    raw.replace("endobj\n2 0 obj", "endob?\n2 0 obj"),
  ]) await assert.rejects(readDocsPdf(Buffer.from(invalid, "latin1"), inflateSync), ERROR);
});

test("Token folgen strikt aufeinander, respektieren Objektgrenzen und dekodieren Escapes", () => {
  const items = [...tokenize("/F#31 +23 -.55 1. (A\\050B\\051) <4 A f> % Kommentar\nET")];
  assert.deepEqual(items.map((t) => t.v), ["F1", 23, -0.55, 1, "A(B)", "J\xf0", "ET"]);
  for (let i = 1; i < items.length; i++) assert.ok(items[i].end > items[i - 1].end);
  for (const s of [">", ")", "<410G>", "(ab\\", "<", "9".repeat(4096), "{", "}"]) {
    assert.throws(() => [...tokenize(s)], ERROR);
  }
  assert.throws(() => [...tokenize("<41>", 0, 3)], ERROR);
  assert.throws(() => [...tokenize(">>", 0, 1)], ERROR);
  assert.throws(() => [...tokenize("abc", -1, 3)], ERROR);
});

test("Unvollständige und zu tief verschachtelte Inhaltsströme liefern keine Teilzeilen", async () => {
  for (const suffix of [
    "Q", "EMC", "BT", "BT BT ET ET", "q", "/P BMC", "[(Test)", "<< /MCID 4", "0 0",
    "q ".repeat(65) + "Q ".repeat(65), "[".repeat(66) + "]".repeat(66) + " Do",
    "/P BMC ".repeat(65) + "EMC ".repeat(65), "1 ".repeat(4097) + "cm",
  ]) await rejectSample({ content: CONTENT + " " + suffix });
  const pdf = await readDocsPdf(sample({ content: "q /P BMC " + CONTENT + " EMC Q" }), inflateSync);
  assert.equal(pdf.lines[0].text, "Test");
});

test("CMap akzeptiert Ligaturen und beide Bereichsformen, verwirft inkonsistente Tabellen", () => {
  const good = "1 begincodespacerange <00> <ff> endcodespacerange\n"
    + "1 beginbfchar <01> <0066006C> endbfchar\n"
    + "2 beginbfrange <02> <03> <0041> <04> <05> [<0044> <0046>] endbfrange";
  const parsed = parseCMap(good);
  assert.equal(parsed.codeBytes, 1);
  assert.deepEqual([...parsed.map], [[1, "fl"], [2, "A"], [3, "B"], [4, "D"], [5, "F"]]);
  for (const bad of [
    good.replace("<03>", "<01>"), good.replace("<0046>", ""), good.replace("<0041>", "<ffff>"),
    good.replace("<02>", "<0002>"), good.replace("endbfrange", ""), good.replace("2 begin", "3 begin"),
    "1 beginbfrange <000000> <010000> <0041> endbfrange",
    "1 beginbfchar <0000> <03> endbfchar", "1 beginbfchar <0000> <" + "0066".repeat(129) + "> endbfchar",
  ]) assert.throws(() => parseCMap(bad), ERROR);
});

test("CID-Schriften erlauben nur vollständige Zweibytezeichen und begrenzte Breitentabellen", async () => {
  const font = "<< /Type /Font /Subtype /Type0 /BaseFont /Probe /DescendantFonts [5 0 R] >>";
  const opts = (widths) => ({
    font, content: "BT /F1 12 Tf <00410042> Tj ET",
    extra: "<< /Type /Font /Subtype /CIDFontType2 /W [" + widths + "] >>",
  });
  const valid = await readDocsPdf(sample(opts("65 66 500")), inflateSync);
  assert.equal(valid.lines[0].text, "AB");
  assert.equal(valid.lines[0].x1, 12);
  await rejectSample({ ...opts("65 66 500"), content: "BT /F1 12 Tf <004100> Tj ET" });
  for (const widths of ["0 65536 500", "-1 [500]", "65535 [500 500]", "1 0 500", "1 2", "0 65535 500 ".repeat(8)]) {
    await rejectSample(opts(widths));
  }
});
