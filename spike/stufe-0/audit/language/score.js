// Externe Sollstellen und die Berechnung bleiben getrennt. Nur lokale Dateien.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const languages = require("../../src/languages.js");
const core = require("../../src/core.js");
const hashes = {
  "de-DE": "efa7773e9927682624a10be87079d2b45211da82abff02a74b4f6c9db80f8f49",
  "en-US": "627c11ebc17bf3719f3831440c2d2269fae0690bceb89a51e6fb52b569f28767",
  "en-GB": "7c8670855d521ecc02a672392c0b1d1a657f7f02e71a490df77ccb1b32fd3795",
};

// Für e4be8830 wurden die geordneten Arrays sämtlicher Trennpositionen mit dem
// damaligen core.findBreaks einzeln über alle Wörter bestimmt, einschließlich [].
// SHA-256 über JSON.stringify dieser Arrays. Es werden weder Wörter noch einzelne
// Sollstellen abgelegt. Die Reihenfolge und Referenzen prüfen load() und targets().
const archive = {
  "de-DE": {
    2400: "d06da0ae421c8f6ad424f9ca25c3b2eb948d63795a945002f050aa472102a538",
    1200: "49a1912d65446d37f541eaf5e62c89cc40c639df396930b55fdfaf58b2bf181a",
  },
  "en-US": {
    2400: "f077551823a4a8769d5203a0aed9ec135b891492bc31513b7c5abc2923eedead",
    1200: "1af99277e60ee133fed6231dc8b62081bf7ed6c9ceaf2198ab75b24306cee51d",
  },
  "en-GB": {
    2400: "a87397bed5f1a083d2db93ab6af71dbbae43700a572d1831e11240c48e638853",
    1200: "56c7bad88f51424a40af4c2be1122b98cba39b5132ca0df701e1cb599dfbddd7",
  },
};
const archivedLocales = Object.freeze(Object.keys(archive));

function check(ok, code) {
  if (!ok) throw Error(code);
}

function load(dir, locale) {
  check(Object.hasOwn(hashes, locale), "LOCALE");
  const raw = fs.readFileSync(path.join(dir, locale + ".json"));
  check(crypto.createHash("sha256").update(raw).digest("hex") === hashes[locale], "SAMPLE");
  const rows = JSON.parse(raw);
  check(rows.length === 2400 && rows.filter(r => r[3] === "holdout").length === 480, "SIZE");
  check(rows.every(r => ["main", "holdout"].includes(r[3])), "SPLIT");
  check(new Set(rows.map(r => r[0].toLowerCase())).size === rows.length, "DUPLICATE");
  return rows;
}

// Nur Wörter übertragen. Trennstellen und Zuordnung zum Kontrollteil bleiben lokal.
function paragraphs(rows) {
  const result = [];
  for (let i = 0; i < rows.length; i += 40) result.push(rows.slice(i, i + 40).map(r => r[0]).join(" "));
  return result;
}

function analyse(locale, rows, engine = languages.select(locale)) {
  const { leftMin, rightMin } = languages.get(locale);
  return rows.map(([word, positions, group, split]) => {
    check(/^\p{L}{6,22}$/u.test(word) && word === word.normalize("NFC"), "WORD");
    check(positions.every((p, i) => Number.isInteger(p) && p > (positions[i-1] || 0) && p < word.length), "LABEL");
    const reference = positions.filter(p => p >= leftMin && p <= word.length - rightMin);
    const offered = core.findBreaks(word, engine.hyphenator)[0]?.breaks || [];
    check(offered.every((p, i) => Number.isInteger(p) && p >= leftMin && p <= word.length - rightMin &&
      p > (offered[i-1] || 0)), "CANDIDATE");
    const extra = offered.filter(p => !reference.includes(p));
    const missing = reference.filter(p => !offered.includes(p));
    return { word, reference, offered, extra, missing, group, split };
  });
}

// Nur für genau diese sechs bereits gehashten Eingaben genügen die unveränderten
// TeX-Muster und -Ausnahmen, um jedes Angebot des früheren Builds nachzurechnen.
// Bei nur einer abweichenden Position stoppen, bevor Live-Daten gewertet werden.
const legacy = new Map();
function historical(locale, rows) {
  check(Object.hasOwn(archive, locale), "LOCALE");
  check(Object.hasOwn(archive[locale], rows.length), "HISTORICAL_SIZE");
  if (!legacy.has(locale)) {
    const p = languages.get(locale);
    legacy.set(locale, { hyphenator: core.createHyphenator(p.patterns, {
      leftMin: p.leftMin, rightMin: p.rightMin, alphabet: p.alphabet,
      minWordLength: 6, exceptions: p.exceptions,
    }) });
  }
  const items = analyse(locale, rows, legacy.get(locale));
  const positions = JSON.stringify(items.map(item => item.offered));
  const hash = crypto.createHash("sha256").update(positions).digest("hex");
  check(hash === archive[locale][rows.length], "HISTORICAL_OFFERS");
  return items;
}

function percentage(k, n) {
  return n ? +(100 * k / n).toFixed(2) : null;
}

function counts(items) {
  const sum = name => items.reduce((a, r) => a + r[name].length, 0);
  const reference = sum("reference"), offered = sum("offered"), extra = sum("extra"), missing = sum("missing");
  const common = offered - extra;
  check(reference - missing === common, "COUNT");
  const exact = items.filter(r => !r.extra.length && !r.missing.length).length;
  return { words: items.length, exact, reference, offered, extra, missing,
    noReference: items.filter(r => !r.reference.length).length,
    extraWords: items.filter(r => r.extra.length).length,
    missingWords: items.filter(r => r.missing.length).length,
    precision: percentage(common, offered), recall: percentage(common, reference),
    exactPct: percentage(exact, items.length) };
}

function summarize(items, locale, split) {
  check(["main", "holdout", "all"].includes(split), "SPLIT");
  if (split !== "all") items = items.filter(item => item.split === split);
  const groups = {};
  for (const group of [...new Set(items.map(x => x.group))].sort()) {
    groups[group] = counts(items.filter(x => x.group === group));
  }
  return { locale, split, summary: counts(items), groups };
}

function score(rows, locale, split) {
  // Den Schlussblock erst bei ausdrücklicher Auswahl auswerten.
  return summarize(analyse(locale, rows.filter(r => split === "all" || r[3] === split)), locale, split);
}

if (require.main === module) {
  const [dir, split = "main", mode] = process.argv.slice(2);
  if (!dir) throw Error("Aufruf mit Ordner der Stichprobe und main, holdout oder all");
  check(mode === undefined || (mode === "--text" && split === "all"), "MODE");
  for (const locale of languages.locales) {
    const rows = load(dir, locale);
    if (mode === "--text") {
      fs.writeFileSync(path.join(dir, locale + ".txt"), paragraphs(rows).join("\n") + "\n", { flag: "wx" });
    } else {
      console.log(JSON.stringify(score(rows, locale, split)));
    }
  }
}

module.exports = { analyse, historical, archivedLocales, counts, load, paragraphs, score, summarize, percentage, check };
