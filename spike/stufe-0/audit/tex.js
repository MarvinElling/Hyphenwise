// Optionaler Vergleich mit LuaTeX im INITEX-Modus. Kein Netz, kein TeX-Format.
// node audit/tex.js [de-Wortliste us-Wortliste gb-Wortliste] (lokale UTF-8-Dateien)
// Prüft die Muster und Ausnahmen, ausdrücklich ohne eigene redaktionelle Regeln.
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { buildSnapshot } = require("../rest/rest-snapshot.js");
const { createHyphenator } = require("../src/core.js");
const languages = require("../src/languages.js");
const quality = require("../data/quality.json");

function sampleFor(p, optionalFile) {
  const words = new Set();
  const add = text => {
    for (const word of text.toLowerCase().split(/\s+/)) {
      if (word.length >= p.leftMin + p.rightMin && word.length < 60 && [...word].every(c => p.alphabet.includes(c))) words.add(word);
    }
  };
  if (p.locale === "de-DE") {
    const source = require("../runs/testdoc3/doc-0.json").content;
    for (const para of buildSnapshot(source).snapshot.paragraphs) add(para.text.replace(/[^\p{L}]+/gu, " "));
  }
  for (const cases of [quality[p.locale], quality[p.locale.split("-")[0]] || {}]) {
    add(Object.values(cases).join(" ").replaceAll("-", ""));
  }
  add(p.exceptions.join(" ").replaceAll("-", ""));
  if (optionalFile) add(fs.readFileSync(optionalFile, "utf8"));
  const sample = [...words].sort();
  assert.ok(sample.length >= 100);
  // Synthetische Wortfugen zum Belastungstest, keine Referenz für korrekte Wortbildung.
  const joined = new Set();
  for (const a of sample.slice(0, 100)) for (const b of sample.slice(-100)) {
    if (!words.has(a + b)) joined.add(a + b);
  }
  return { sample, joined };
}

function check(p, file) {
  const { sample, joined } = sampleFor(p, file);
  const inputs = sample.concat([...joined]);
  const h = createHyphenator(p.patterns, {
    alphabet: p.alphabet, leftMin: p.leftMin, rightMin: p.rightMin,
    minWordLength: p.leftMin + p.rightMin, exceptions: p.exceptions,
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hyphenwise-tex-"));
  try {
    const patterns = path.join(__dirname, "../vendor/tex-hyphen", path.basename(p.source.file));
    fs.copyFileSync(patterns, path.join(tmp, "original.tex"));
    fs.copyFileSync(path.join(__dirname, "reference.lua"), path.join(tmp, "reference.lua"));
    fs.writeFileSync(path.join(tmp, "settings.txt"), [p.alphabet, p.leftMin, p.rightMin].join("\n") + "\n");
    fs.writeFileSync(path.join(tmp, "words.txt"), inputs.join("\n") + "\n");
    fs.writeFileSync(path.join(tmp, "reference.tex"),
      '\\catcode123=1 \\catcode125=2 \\directlua{dofile("reference.lua")}\\end\n');
    execFileSync("luatex", ["--ini", "--no-shell-escape", "--interaction=nonstopmode",
      "--halt-on-error", "./reference.tex"], { cwd: tmp, stdio: "inherit" });
    const results = fs.readFileSync(path.join(tmp, "result.txt"), "utf8").trimEnd().split(/\r?\n/);
    assert.equal(results.length, inputs.length);
    const differences = [];
    let points = 0;
    for (const [i, reference] of results.entries()) {
      assert.equal(reference.replaceAll("-", ""), inputs[i]);
      points += reference.split("-").length - 1;
      const actual = h.hyphenate(inputs[i], "-");
      if (reference !== actual) differences.push({ reference, actual });
    }
    assert.ok(points > 0, "LuaTeX lieferte keine Trennstellen");
    console.log(JSON.stringify({ locale: p.locale, words: sample.length, synthetic: joined.size, points, differences: differences.length }));
    assert.deepEqual(differences.slice(0, 5), []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const files = process.argv.slice(2);
assert.ok(files.length === 0 || files.length === languages.locales.length, "Drei Wortlisten oder keine angeben");
for (const [i, locale] of languages.locales.entries()) check(languages.get(locale), files[i]);
