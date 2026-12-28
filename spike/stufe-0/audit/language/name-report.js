// Separate from the Google Docs runs. Only aggregate counts and hashes leave the local check.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual:same } = require("node:util");
const { languageDigest } = require("./regression.js");
const { check } = require("./score.js");

const files = {
  de: [3000, "486bf70455fdbe22fb99e777dc8f1ba894f037c9617094a7c06ed83c8e7917d7"],
  en: [1500, "0cc99de74bd1e74595859146d0d5d72b49a7b30dbc3c87ff3e247348a2a082ff"],
};
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function read(dir, lang) {
  const raw = fs.readFileSync(path.join(dir, lang + ".json"));
  check(hash(raw) === files[lang][1], "INPUT");
  const rows = JSON.parse(raw);
  check(rows.length === files[lang][0] && new Set(rows.map(([w]) => w.toLowerCase())).size === rows.length, "COUNT");
  return rows;
}

function measure(rows, locale, core, languages) {
  const h = languages.select(locale).hyphenator;
  const counts = {};
  const decisions = rows.map(([w, group]) => {
    check(["surname","given","place","control"].includes(group) && /^\p{Lu}\p{Ll}+$/u.test(w), "FORM");
    const c = counts[group] ??= { words:0, markedName:0, offered:0, inContext:0 };
    const isName = h.isName(w);
    const points = core.findBreaks(w,h)[0]?.breaks ?? [];
    const lead = (locale === "de-DE"
      ? {surname:"A. ",given:"Frau ",place:"Stadt ",control:"Das Beispiel der "}
      : {surname:"A. ",given:"Dr ",place:"city of ",control:"Research and "})[group];
    const contextual = core.findBreaks(lead+w,h).find(item => item.start === lead.length);
    check(!isName || !points.length, "NAME");
    c.words++;
    c.markedName += Number(isName);
    c.offered += Number(points.length > 0);
    c.inContext += Number(!!contextual);
    return [isName, points, !!contextual];
  });
  return { counts, decisionsSha256: hash(JSON.stringify(decisions)) };
}

function summarize(dir, core, languages) {
  const de = read(dir,"de"), en = read(dir,"en");
  return Object.fromEntries(["de-DE", "en-US", "en-GB"].map(locale =>
    [locale, measure(locale === "de-DE" ? de : en,locale,core,languages)]));
}

if (require.main === module) {
  const result = {languageSha256:languageDigest(),
    locales:summarize(process.argv[2], require("../../src/core.js"),require("../../src/languages.js"))};
  if (process.argv[3] === "--check") {
    check(same(result,require("./name-current.json")),"REGRESSION");
    console.log("Namensprüfung bestätigt. 3.000 deutsche und 1.500 gemeinsame englische Wortformen.");
  } else console.log(JSON.stringify(result,null,2));
}
module.exports = {read,measure,summarize};
