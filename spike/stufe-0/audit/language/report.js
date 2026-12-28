// Ergebnis des eingefrorenen Builds mit lokalen Nachschlagewerken nachrechnen.
// Beobachtungen enthalten ausschließlich Kennzahlen, Zeilen- und Zeichenindizes.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual: same } = require("node:util");
const languages = require("../../src/languages.js");
const { load, historical, archivedLocales, summarize, check, counts, percentage } = require("./score.js");
const { classifyCases } = require("./live.js");
const { targets, targetRows, tallyCases } = require("./focus.js");
const scenarios = ["wide", "narrow", "compact", "a", "b"];
const bulk = scenarios.slice(0, 3);

function validateRun(run) {
  const { locale, scenario, skipped, hits, planned, verified, profile } = run;
  const focus = !bulk.includes(scenario);
  check(archivedLocales.includes(locale) && scenarios.includes(scenario) &&
    profile === (["wide", "narrow"].includes(scenario) ? "balanced" : "compact"), "RUN");
  check(skipped.every((i,k) => Number.isInteger(i) && i >= 0 && i < (focus ? 600 : 60) &&
    (!k || i > skipped[k-1])), "SKIP");
  check(Number.isInteger(planned) && Number.isInteger(verified) && planned >= verified && verified >= hits.length, "TOTAL");
  const start = scenario === "b" ? 600 : 0;
  let previous = -1;
  for (const [i, offset] of hits) {
    check(Number.isInteger(i) && Number.isInteger(offset) && offset >= 2 && offset <= 20 &&
      i >= start && i < start + (focus ? 600 : 2400) && i > previous, "INDEX");
    check(!skipped.includes(focus ? i-start : Math.floor(i / 40)), "SKIPPED_HIT");
    previous = i;
  }
}

function distinct(hits) {
  return [...new Map(hits.map(pair => [pair.join("/"), pair])).values()];
}

// Ganze Wörter innerhalb ihrer Gruppe mit Zurücklegen ziehen. Die Stellen
// desselben Worts dürfen sich nicht wie unabhängige Beobachtungen verhalten.
function bootstrap(items, repetitions = 5000) {
  let state = 0x48595731;
  const strata = new Map(), p = [], r = [];
  for (const x of items) {
    if (!strata.has(x.group)) strata.set(x.group, []);
    strata.get(x.group).push({ n: x.offered.length, k: x.reference.length,
      both: x.offered.length - x.extra.length });
  }
  for (let b = 0; b < repetitions; b++) {
    let offered = 0, reference = 0, both = 0;
    for (const stratum of strata.values()) {
      for (let i = 0; i < stratum.length; i++) {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        const x = stratum[Math.floor((state >>> 0) * stratum.length / 2**32)];
        offered += x.n;
        reference += x.k;
        both += x.both;
      }
    }
    check(offered && reference, "DENOMINATOR");
    p.push(percentage(both, offered));
    r.push(percentage(both, reference));
  }
  function interval(series) {
    series.sort((a,b) => a-b);
    return [series[Math.floor(repetitions * 0.025)], series[Math.ceil(repetitions * 0.975)-1]];
  }
  return { repetitions, precision: interval(p), recall: interval(r) };
}

function sharedEnglish(english) {
  const [us, gb] = [english["en-US"], english["en-GB"]];
  const byWord = new Map(us.items.map(r => [r.word, r]));
  let shared = 0, sameOffers = 0;
  for (const r of gb.items) {
    const other = byWord.get(r.word);
    if (!other) continue;
    check(other.group !== "regional" && other.group === r.group &&
      other.split === r.split && same(other.reference, r.reference), "SHARED");
    shared++;
    if (same(other.offered, r.offered)) sameOffers++;
  }
  check(shared === 1400, "SHARED_SIZE");
  const paired = { both: 0, usOnly: 0, gbOnly: 0, neither: 0 };
  for (const [word, hit] of gb.atTarget) {
    if (!us.atTarget.has(word)) continue;
    const usHit = us.atTarget.get(word);
    paired[usHit ? (hit ? "both" : "usOnly") : (hit ? "gbOnly" : "neither")]++;
  }
  return { shared, sameOffers, differentOffers: shared - sameOffers, paired };
}

function report(dir, compare) {
  const raw = fs.readFileSync(path.join(__dirname, "observations.json"));
  const runs = JSON.parse(raw);
  check(runs.length === 15, "RUNS");
  runs.forEach(validateRun);
  const english = {}, results = {};
  for (const locale of archivedLocales) {
    const rows = load(dir, locale);
    const items = historical(locale, rows);
    const targeted = targets(dir, locale);
    const labels = targetRows(targeted);
    const cases = historical(locale, labels);
    if (compare) compare(locale, rows, items, labels, cases);
    const known = new Set(languages.get(locale).exceptions.map(x => x.replaceAll("-", "")));
    const group = runs.filter(r => r.locale === locale);
    check(same(group.map(r => r.scenario), scenarios), "ORDER");
    const regular = group.filter(r => bulk.includes(r.scenario));
    const hits = regular.flatMap(r => r.hits);
    const focused = group.slice(3).flatMap(r => r.hits);
    const allHits = new Map(focused);
    const atTarget = new Map(targeted.map(([w, p], i) => [w, allHits.get(i) === p]));
    const allWords = new Set(items.map(x => x.word.toLowerCase()));
    const inMain = targeted.filter(([w]) => allWords.has(w.toLowerCase())).length;
    check(inMain === (locale === "de-DE" ? 1200 : 0), "OVERLAP");
    if (locale !== "de-DE") english[locale] = { items, atTarget };
    const seen = new Set(hits.map(([i]) => items[i].word));
    for (const [i] of focused) seen.add(targeted[i][0]);
    const combined = group.reduce((a,r) => a + r.verified, 0);
    const all = summarize(items, locale, "all");
    results[locale] = {
      all: all.summary, bootstrap95: bootstrap(items), groups: all.groups,
      main: counts(items.filter(r => r.split === "main")),
      holdout: counts(items.filter(r => r.split === "holdout")),
      outsideExceptions: counts(items.filter(r => !known.has(r.word.toLowerCase()))),
      live: Object.fromEntries(regular.map(r => [r.scenario, {
        evaluated: rows.length - 40 * r.skipped.length, ...classifyCases(items, r.hits) }])),
      distinctBulk: classifyCases(items, distinct(hits)), focus: tallyCases(cases, focused),
      combined: { verified: combined, sample: hits.length + focused.length,
        control: combined - hits.length - focused.length, wordsWithMark: seen.size },
    };
    if (locale === "de-DE") {
      const byWord = new Map(items.map((r, i) => [r.word, i]));
      const viaTarget = focused.map(([i, p]) => [byWord.get(targeted[i][0]), p]);
      results[locale].distinctAll = classifyCases(items, distinct([...hits, ...viaTarget]));
    }
  }
  const mainEnglish = new Set(Object.values(english).flatMap(v => v.items.map(r => r.word.toLowerCase())));
  for (const lang of Object.values(english)) {
    for (const w of lang.atTarget.keys()) check(!mainEnglish.has(w), "OVERLAP");
  }
  return { build: "e4be8830", observationsSha256: crypto.createHash("sha256").update(raw).digest("hex"),
    results, english: sharedEnglish(english) };
}

function comparison(dir) {
  const { compareLocale, languageDigest } = require("./regression.js");
  const locales = {};
  const archive = report(dir, (locale, rows, items, labels, cases) => {
    locales[locale] = compareLocale(locale, rows, items, labels, cases);
  });
  check(same(archive, require("./metrics.json")), "DRIFT");
  return { historicalBuild: archive.build, currentLanguageSha256: languageDigest(),
    scope: "isolated-word-offers", locales };
}

if (require.main === module) {
  try {
    const [dir, flag] = process.argv.slice(2);
    check(dir && [undefined, "--check", "--compare", "--check-comparison"].includes(flag), "MODE");
    if (flag === "--check-comparison") {
      check(same(comparison(dir), require("./regression.json")), "REGRESSION");
      console.log("Der Sprachvergleich stimmt mit den gespeicherten Ergebnissen überein.");
    } else if (flag === "--compare") console.log(JSON.stringify(comparison(dir), null, 2));
    else {
      const metrics = report(dir);
      if (flag === "--check") {
        check(same(metrics, require("./metrics.json")), "DRIFT");
        console.log("e4be8830 stimmt mit den 15 dokumentierten Läufen überein.");
      } else console.log(JSON.stringify(metrics, null, 2));
    }
  } catch (e) {
    console.error("Vergleich fehlgeschlagen", /^[A-Z_]{1,25}$/.test(e.message) ? e.message : "INPUT");
    process.exitCode = 1;
  }
}
module.exports = { report, comparison, distinct, validateRun, sharedEnglish, bootstrap };
