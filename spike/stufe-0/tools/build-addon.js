// Baut die Apps-Script-Dateien der Probe nach addon/dist/: Code.gs, appsscript.json und eine
// Sidebar.html, in der alle Module aus src/ und addon/flow.js eingebettet sind.
// Aufruf: node tools/build-addon.js [--size-probe]
// --size-probe legt zusätzlich Groessenprobe.html mit 1,5 MB an (prüft, ob große Sprachpakete passen).
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const base = path.join(__dirname, "..");
const addon = path.join(base, "addon");
const dist = path.join(addon, "dist");
const modules = ["src/core.js", "src/patterns-de-1996.js", "src/pdfreader.js", "src/align.js", "src/layout.js", "src/planner.js", "addon/flow.js"];

// Unsichtbare Zeichen gehen beim Einfügen in den Apps-Script-Editor leicht verloren: nur als Escape erlaubt
const INVISIBLE = /[\u00AD\uFFFC\u200B-\u200F\uFEFF\u2028\u2029]/;
function checkVisible(file, code) {
  const m = INVISIBLE.exec(code);
  if (m) throw new Error(file + ": unsichtbares Zeichen U+" + m[0].charCodeAt(0).toString(16).toUpperCase() + " an Stelle " + m.index + "; als Escape schreiben");
}

function scriptBlock(file) {
  const code = fs.readFileSync(path.join(base, file), "utf8");
  checkVisible(file, code);
  if (/<\/script/i.test(code)) throw new Error(file + " enthält </script");
  return "<script>\n// " + file + "\n" + code + "\n</script>";
}

const template = fs.readFileSync(path.join(addon, "Sidebar.src.html"), "utf8");
if (!template.includes("<!--LIBS-->")) throw new Error("Platzhalter <!--LIBS--> fehlt");
if (!template.includes("__BUILD__")) throw new Error("Platzhalter __BUILD__ fehlt");
// Kennung des Stands: kurze Prüfsumme über alle eingebetteten Dateien, Code.gs und das Manifest
const hash = crypto.createHash("sha256");
for (const f of [...modules, "addon/Code.gs", "addon/appsscript.json", "addon/Sidebar.src.html"]) hash.update(fs.readFileSync(path.join(base, f)));
const build = hash.digest("hex").slice(0, 8);
const sidebar = template.replace("<!--LIBS-->", () => modules.map(scriptBlock).join("\n")).split("__BUILD__").join(build);

fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, "Sidebar.html"), sidebar);
checkVisible("addon/Code.gs", fs.readFileSync(path.join(addon, "Code.gs"), "utf8"));
checkVisible("addon/Sidebar.src.html", template);
fs.copyFileSync(path.join(addon, "Code.gs"), path.join(dist, "Code.gs"));
fs.copyFileSync(path.join(addon, "appsscript.json"), path.join(dist, "appsscript.json"));
if (process.argv.includes("--size-probe")) {
  const filler = "<!-- " + "x".repeat(1024 * 1024 * 1.5) + " -->\n";
  fs.writeFileSync(path.join(dist, "Groessenprobe.html"), filler);
}
const kb = (f) => Math.round(fs.statSync(path.join(dist, f)).size / 1024);
console.log("addon/dist: Stand " + build + ", Sidebar.html " + kb("Sidebar.html") + " KB, Code.gs " + kb("Code.gs") + " KB");
