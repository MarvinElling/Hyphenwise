// Vergleich ausschließlich auf Wortebene. Hier gibt es keine neuen Docs- oder
// PDF-Messungen. Ausgegeben werden nur Summen und die Kennung des Sprachkerns.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual: same } = require("node:util");
const { analyse, counts, check, percentage } = require("./score.js");

function languageDigest(folder = path.join(__dirname,"../../src")) {
  const files = ["core", "languages", "structure", "names", "wordnet",
    "patterns-de-1996", "patterns-en-us", "patterns-en-gb"];
  const hash = data => crypto.createHash("sha256").update(data).digest("hex");
  return hash(JSON.stringify(files.map(file => [file, hash(fs.readFileSync(
    path.join(folder, file + ".js")))])));
}

function pair(before, after) {
  check(before.length === after.length, "PAIR");
  return before.map((a, i) => {
    const b = after[i];
    check(a.word === b.word && a.group === b.group && a.split === b.split &&
      same(a.reference, b.reference), "PAIR");
    return [a, b];
  });
}

function dictionary(pairs) {
  function summary(list) {
    const { words, exact, reference, offered, extra, missing, precision, recall } = counts(list);
    const whole = list.filter(entry => !entry.offered.length).length;
    return { words, whole, exact, reference, offered, extra, missing, precision, recall };
  }
  const changes = { changedWords: 0, newlyWhole: 0, newlySplit: 0,
    addedListed: 0, addedUnlisted: 0, removedListed: 0, removedUnlisted: 0 };
  for (const [a, b] of pairs) {
    if (same(a.offered, b.offered)) continue;
    changes.changedWords++;
    if (!b.offered.length) changes.newlyWhole++;
    if (!a.offered.length) changes.newlySplit++;
    for (const p of b.offered) if (!a.offered.includes(p)) {
      if (a.reference.includes(p)) changes.addedListed++;
      else changes.addedUnlisted++;
    }
    for (const p of a.offered) if (!b.offered.includes(p)) {
      if (a.reference.includes(p)) changes.removedListed++;
      else changes.removedUnlisted++;
    }
  }
  return { historical: summary(pairs.map(p => p[0])), current: summary(pairs.map(p => p[1])), changes };
}

// Ein einzelnes Ziel ist keine vollständige Liste aller erlaubten Stellen.
// Benachbarte Angebote gesondert ausweisen, ohne sie als Fehler zu zählen.
function targeted(pairs) {
  function summary(list) {
    const words = list.length;
    const offered = list.filter(e => e.offered.includes(e.reference[0])).length;
    const adjacent = list.filter(e => e.offered.some(p => Math.abs(p - e.reference[0]) === 1)).length;
    return { words, offered, offeredPct: percentage(offered, words), adjacent };
  }
  const changes = { both: 0, newlyOffered: 0, noLongerOffered: 0, neither: 0 };
  for (const [a, b] of pairs) {
    check(a.reference.length === 1, "TARGET");
    const old = a.offered.includes(a.reference[0]), now = b.offered.includes(b.reference[0]);
    changes[old ? now ? "both" : "noLongerOffered" : now ? "newlyOffered" : "neither"]++;
  }
  return { historical: summary(pairs.map(p => p[0])), current: summary(pairs.map(p => p[1])), changes };
}

function compareLocale(locale, rows, items, labels, cases) {
  const words = pair(items, analyse(locale, rows));
  const goals = pair(cases, analyse(locale, labels));
  const names = new Set(items.filter(r => r.group === "names").map(r => r.word));
  const result = {
    ordinary: dictionary(words.filter(([r]) => r.group !== "names")),
    names: dictionary(words.filter(([r]) => r.group === "names")),
  };
  if (locale === "de-DE") {
    // targets.py wählt für Deutsch eine mittlere Stelle aus demselben Wörterbuch.
    // Die 1.200 Einträge überlappen vollständig und sind keine Kompositumanalyse.
    result.referencePositions = {
      all: targeted(goals),
      ordinary: targeted(goals.filter(([r]) => !names.has(r.word))),
      names: targeted(goals.filter(([r]) => names.has(r.word))),
    };
  } else result.compoundBoundaries = targeted(goals);
  return result;
}

module.exports = { languageDigest, compareLocale, pair, dictionary, targeted };
