// Baut die Apps-Script-Dateien der Probe nach addon/dist/: Code.gs, appsscript.json und eine
// Sidebar.html, in der alle Module aus src/ und addon/flow.js eingebettet sind.
// Aufruf: node tools/build-addon.js [--test-source=DOKUMENT_ID ... | --release] [--size-probe]
// --size-probe legt zusätzlich Groessenprobe.html mit 1,5 MB an (prüft, ob große Sprachpakete passen).
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const base = path.join(__dirname, "..");
const addon = path.join(base, "addon");
const dist = path.join(addon, "dist");
const args = process.argv.slice(2).filter(a => a !== "--size-probe");
const release = args.length === 1 && args[0] === "--release";
if (release) args.length = 0;
const allow = [...new Set(args.map(a => {
  const id = /^--test-source=([A-Za-z0-9_-]{20,128})$/.exec(a);
  if (!id) throw new Error("Nur --test-source=DOKUMENT_ID für Testquellen angeben.");
  return crypto.createHash("sha256").update(id[1]).digest("hex");
}))].sort();
const code = fs.readFileSync(path.join(addon, "Code.gs"), "utf8") + "\n" +
  fs.readFileSync(path.join(base, "src/docs-snapshot.js"), "utf8");
const pin = "var TEST_SOURCES_ = []; // BUILD_SOURCE_HASHES";
if (!code.includes(pin)) throw new Error("Schreibschutz im Server fehlt");
const releasePin = "var WORKSPACE_RELEASE_ = false; // BUILD_RELEASE";
if (!code.includes(releasePin)) throw Error("Build-Modus fehlt");
const names = require("../data/names.lock.json");
const surnames = fs.readFileSync(path.join(base,"data/surnames.txt"));
if (crypto.createHash("sha256").update(surnames).digest("hex") !== names.review.sha256 ||
    surnames.length !== names.review.bytes || surnames.length > 4000000) throw Error("Familiennamenliste geändert");
const nameSlot = "return ''; // BUILD_SURNAMES";
if (!code.includes(nameSlot)) throw Error("Platzhalter der Familiennamenliste fehlt");
const packed = require("node:zlib").deflateSync(surnames, {level:9}).toString("base64");
const server = code.replace(nameSlot, "return '"+packed+"';")
  .replace(pin, "var TEST_SOURCES_ = " + JSON.stringify(allow) + ";")
  .replace(releasePin, "var WORKSPACE_RELEASE_ = " + release + ";");
const notices = ["LICENSE", "THIRD_PARTY_NOTICES.md"]
  .map(f => fs.readFileSync(path.resolve(base, "../..", f), "utf8")).join("\n");
const manifest = JSON.parse(fs.readFileSync(path.join(addon, "appsscript.json"), "utf8"));
if (release) {
  manifest.addOns.common.openLinkUrlPrefixes = [
    "https://docs.google.com/document/d/", "https://drive.google.com/file/d/"
  ];
  const url = new URL(process.env.HYPHENWISE_LOGO_URL ||
    "https://marvinelling.github.io/Hyphenwise/assets/icon-128.png");
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      !url.pathname.endsWith(".png")) throw Error("HTTPS-Adresse des öffentlichen PNG-Logos erwartet");
  manifest.addOns.common.logoUrl = url.href;
}
if (manifest.exceptionLogging !== "NONE" || manifest.oauthScopes.length !== 3 ||
    !["documents.currentonly", "script.container.ui", "drive.file"].every(s => manifest.oauthScopes.includes("https://www.googleapis.com/auth/" + s))) {
  throw new Error("Berechtigungen oder Fehlerprotokollierung geändert");
}
const packages = require("./build-patterns.js").build(true);
require("./build-lexicon.js").verify();
if (crypto.createHash("sha256").update(fs.readFileSync(path.join(base,"src/names.js"))).digest("hex") !== names.sha256)
  throw Error("Namensindex stimmt nicht mit der freigegebenen Version überein");
const modules = ["src/core.js", ...packages, "src/wordnet.js", "src/names.js", "src/structure.js", "src/languages.js", "src/pdfreader.js", "src/align.js", "src/layout.js", "src/typography.js", "src/planner.js", "addon/flow.js"];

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
if (!template.includes("__NOTICES__")) throw new Error("Lizenzhinweise fehlen");
// Kennung des Stands: kurze Prüfsumme über alle eingebetteten Dateien, Code.gs und das Manifest
const hash = crypto.createHash("sha256");
for (const f of [...modules, "addon/Code.gs", "addon/appsscript.json", "addon/Sidebar.src.html"]) hash.update(fs.readFileSync(path.join(base, f)));
if (release) hash.update(JSON.stringify(manifest));
const build = hash.update(server).update(notices).digest("hex").slice(0, 8);
const sidebar = template.replace("<!--LIBS-->", () => modules.map(scriptBlock).join("\n"))
  .replace("__SURNAME_HASH__", names.review.sha256)
  .replaceAll("__RELEASE__",String(release))
  .replace("__NOTICES__", () => notices.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"))
  .split("__BUILD__").join(build);

checkVisible("addon/Code.gs", server);
checkVisible("addon/Sidebar.src.html", template);
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, "Sidebar.html"), sidebar);
fs.writeFileSync(path.join(dist, "Code.gs"), server);
if (release) fs.writeFileSync(path.join(dist, "appsscript.json"), JSON.stringify(manifest,null,2)+"\n");
else fs.copyFileSync(path.join(addon, "appsscript.json"), path.join(dist, "appsscript.json"));
if (process.argv.includes("--size-probe")) {
  const filler = "<!-- " + "x".repeat(1024 * 1024 * 1.5) + " -->\n";
  fs.writeFileSync(path.join(dist, "Groessenprobe.html"), filler);
}
const kb = (f) => Math.round(fs.statSync(path.join(dist, f)).size / 1024);
console.log(release ? "Workspace-Kandidat · nur bestätigte private Kopien" :
  allow.length ? "Schreibgeschützte Testquellen (" + allow.length + ")" : "Nur Lesezugriff");
console.log("addon/dist: Stand " + build + ", Sidebar.html " + kb("Sidebar.html") + " KB, Code.gs " + kb("Code.gs") + " KB");
