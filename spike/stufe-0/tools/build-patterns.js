// Deterministischer Offline-Bau. Keine Ausführung von TeX, kein Netz.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const lock = require("../data/sources.lock.json");
const base = path.join(__dirname, "..");

function compile(locale, spec, bytes) {
  function check(condition, message) {
    if (!condition) throw new Error(locale + " – " + message);
  }
  check(lock.format === 1 && /^[a-f0-9]{40}$/.test(lock.commit), "Unbekannter Paketstand");
  check(crypto.createHash("sha256").update(bytes).digest("hex") === spec.sha256, "Quellprüfsumme weicht ab");
  const raw = bytes.toString("utf8");
  const header = raw.split("\n").filter(l => l.startsWith("%")).join("\n");
  const tex = raw.replace(/%.*/g, "");
  const mins = header.match(/typesetting:\s*%\s*left:\s*(\d+)\s*%\s*right:\s*(\d+)/);
  check(mins && +mins[1] === spec.leftMin && +mins[2] === spec.rightMin, "Abweichende Randminima");
  check(header.match(/%\s+tag:\s*(\S+)/)?.[1] === spec.tag, "Falsche Sprache");
  check(spec.tag === "en-gb"
    ? spec.upstreamVersion === "1.0a (2005-10-18)" && header.includes("Version 1.0a.  Released 18th October 2005")
    : header.includes("% version: " + spec.upstreamVersion), "Version prüfen");
  check(header.includes("Copyright (") && (spec.licence === "MIT"
    ? /%\s+name:\s+MIT\b/.test(header) && header.includes("THE SOFTWARE IS PROVIDED")
    : spec.licence === "LicenseRef-Kuiken" && header.includes("Gerard D.C. Kuiken") &&
      header.includes("notice and this notice are preserved.")), "Lizenz prüfen");
  function list(name, required) {
    const matches = [...tex.matchAll(new RegExp("\\\\" + name + "\\s*\\{([^{}]*)\\}", "g"))];
    check(matches.length === Number(required), "Unerwartete Anzahl von " + name + "-Blöcken");
    return required ? matches[0][1].trim().split(/\s+/) : [];
  }
  const patterns = list("patterns", true);
  const exceptions = list("hyphenation", spec.exceptionCount > 0);
  check(patterns.length === spec.count && exceptions.length === spec.exceptionCount, "Falsche Anzahl an Einträgen");
  const keys = new Set(), alphabet = new Set();
  for (const p of patterns) {
    const key = p.replace(/\d/g, "");
    check(/^\.?\p{Ll}+\.?$/u.test(key) && !/\d\d/.test(p) && !keys.has(key), "Ungültiges oder doppeltes Muster " + p);
    keys.add(key);
    for (const c of key) if (c !== ".") alphabet.add(c);
  }
  check([...alphabet].sort().join("") === spec.alphabet, "Alphabet prüfen");
  const words = new Set();
  for (const e of exceptions) {
    const word = e.replaceAll("-", "");
    check(/^\p{Ll}+(?:-\p{Ll}+)*$/u.test(e) && [...word].every(c => alphabet.has(c)) && !words.has(word),
      "Ungültige oder doppelte Ausnahme " + e);
    words.add(word);
  }
  const { alphabet: letters, leftMin, rightMin, ...info } = spec;
  const source = { repo: lock.repo, commit: lock.commit, file: lock.directory + "/hyph-" + spec.tag + ".tex", ...info };
  const data = { format: lock.format, locale, source, leftMin, rightMin, alphabet: letters, exceptions, patterns: patterns.join(" ") };
  const name = "HyphenwisePatterns" + spec.tag.replace(/(^|-)(.)/g, (_, a, b) => b.toUpperCase());
  return "// Erzeugt von tools/build-patterns.js – nicht von Hand ändern.\n" +
    header.split("\n").map(l => "//" + l.slice(1).trimEnd()).join("\n") + "\n" +
    "(function (root) {\n  var data = " + JSON.stringify(data) + ";\n" +
    '  if (typeof module === "object" && module.exports) module.exports = data;\n' +
    "  else root." + name + " = data;\n" +
    '})(typeof globalThis !== "undefined" ? globalThis : this);\n';
}

function build(check) {
  const outputs = Object.entries(lock.packages).map(([locale, spec]) => {
    const bytes = fs.readFileSync(path.join(base, "vendor/tex-hyphen/hyph-" + spec.tag + ".tex"));
    return { file: "src/patterns-" + spec.tag + ".js", js: compile(locale, spec, bytes) };
  });
  for (const {file, js} of outputs) {
    const out = path.join(base, file);
    if (!check) fs.writeFileSync(out, js);
    else if (fs.readFileSync(out, "utf8") !== js) throw new Error(file + " weicht ab. node tools/build-patterns.js ausführen.");
  }
  return outputs.map(o => o.file);
}
if (require.main === module) {
  if (process.argv.slice(2).some(a => a !== "--check")) throw new Error("Aufruf: node tools/build-patterns.js [--check]");
  console.log(build(process.argv.includes("--check")).join("\n"));
}
module.exports = { build, compile };
