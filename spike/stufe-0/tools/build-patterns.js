// Baut aus der festgeschriebenen tex-hyphen-Datei die Musterdatei für Kern und Add-on.
// Aufruf: node tools/build-patterns.js <hyph-de-1996.tex> <commit>
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const [texPath, commit] = process.argv.slice(2);
if (!texPath || !commit) {
  console.error("Aufruf: node tools/build-patterns.js <hyph-de-1996.tex> <commit>");
  process.exit(1);
}
const tex = fs.readFileSync(texPath, "utf8");
const sha256 = crypto.createHash("sha256").update(fs.readFileSync(texPath)).digest("hex");
const header = tex.split("\n").filter((l) => l.startsWith("%")).join("\n");
const body = tex.slice(tex.indexOf("\\patterns{") + "\\patterns{".length);
const patterns = body
  .slice(0, body.indexOf("}"))
  .split("\n")
  .map((l) => l.replace(/%.*$/, "").trim())
  .filter(Boolean)
  .join(" ")
  .split(/\s+/);
if (tex.includes("\\hyphenation{")) throw new Error("Ausnahmeliste vorhanden – im Spike nicht vorgesehen");

const version = (header.match(/% version: (\S+)/) || [])[1];
const source = {
  repo: "hyphenation/tex-hyphen",
  commit,
  file: "hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex",
  sha256,
  upstreamVersion: version,
  licence: "MIT",
  count: patterns.length,
};
const js =
  "// Erzeugt von tools/build-patterns.js – nicht von Hand ändern.\n" +
  "// Quelle: " + JSON.stringify(source) + "\n" +
  "// Kopf der Quelldatei (enthält Urheber und MIT-Lizenz):\n" +
  header.split("\n").map((l) => "//" + l.slice(1)).join("\n") + "\n" +
  "(function (root) {\n" +
  '  var data = { source: ' + JSON.stringify(source) + ', leftMin: 2, rightMin: 2, patterns: "' + patterns.join(" ") + '" };\n' +
  '  if (typeof module === "object" && module.exports) module.exports = data;\n' +
  "  else root.HyphenwisePatternsDe1996 = data;\n" +
  '})(typeof globalThis !== "undefined" ? globalThis : this);\n';

const out = path.join(__dirname, "..", "src", "patterns-de-1996.js");
fs.writeFileSync(out, js);
console.log(JSON.stringify({ out, bytes: Buffer.byteLength(js), ...source }));
