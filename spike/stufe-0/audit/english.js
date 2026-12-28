// Zusätzliche Gegenprüfung außerhalb des Add-on-PDF-Lesers.
// Für die synthetische englische Einfügung am Anfang von Testkopie 1.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const profiles = {
  compact: require("../fixtures/english-breaks.json"),
  balanced: require("../fixtures/english-balanced.json"),
};
const fixture = fs.readFileSync(path.join(__dirname, "../fixtures/english.txt"), "utf8").trim();

function verify(locale, layout, profile = "compact") {
  if (!Object.hasOwn(profiles, profile)) throw Error("PROFILE");
  const expected = profiles[profile];
  if (!Object.hasOwn(expected, locale)) throw Error("LANGUAGE");
  const normalize = s => s.replace(/\s+/g, " ").trim();
  const first = layout.indexOf(fixture.slice(0, 25));
  const last = layout.indexOf("Die Kreisverwaltung", first);
  if (first < 0 || last <= first) throw Error("TEXT");
  const english = layout.slice(first, last);
  if (normalize(english.replace(/-\s*\n\s*/g, "")) !== normalize(fixture)) throw Error("TEXT");
  const words = [...english.matchAll(/([A-Za-z]+)-[ \t]*\r?\n\s*([A-Za-z]+)/g)].map(m => m[1] + "-" + m[2]);
  if (JSON.stringify(words) !== JSON.stringify(expected[locale])) throw Error("POSITIONS");
  return { locale, lineEnds: words.length };
}
if (require.main === module) {
  try {
    const [locale, file, profile] = process.argv.slice(2);
    console.log(verify(locale, execFileSync("pdftotext", ["-layout", path.resolve(file), "-"], {encoding:"utf8"}), profile));
  } catch {
    console.error("Erwartete englische Trennungen im PDF nicht bestätigt.");
    process.exitCode = 1;
  }
}
module.exports = { verify };
