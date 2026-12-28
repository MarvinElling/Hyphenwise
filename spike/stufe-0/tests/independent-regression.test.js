"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyse, historical, archivedLocales } = require("../audit/language/score.js");
const { classifyCases } = require("../audit/language/live.js");
const { tallyCases } = require("../audit/language/focus.js");
const { pair, dictionary, targeted, languageDigest } = require("../audit/language/regression.js");
const recorded = require("../audit/language/regression.json");
const metrics = require("../audit/language/metrics.json");

// Künstliche Zeichenfolgen mit kontrollierten Angeboten. Keine externen Wörterbuchdaten.
function synthetic(expected, offered) {
  const rows = expected.map((positions, i) => [String.fromCharCode(97 + i).repeat(9), positions, "main", "main"]);
  const engine = { hyphenator: { breaks: token => offered[token.charCodeAt(0) - 97] } };
  return analyse("de-DE", rows, engine);
}

test("Die historische Prüfung akzeptiert keine beliebigen Daten gleicher Größe", () => {
  assert.throws(() => historical("de-DE", []), /HISTORICAL_SIZE/);
  const fake = Array.from({ length: 1200 }, () => ["a".repeat(9), [3]]);
  assert.throws(() => historical("de-DE", fake), /HISTORICAL_OFFERS/);
  assert.throws(() => historical("__proto__", fake), /LOCALE/);
});

test("Gespeicherte Live-Treffer gelten nur im damals geprüften Sprachkern", () => {
  const previous = synthetic([[3]], [[3]]), current = synthetic([[3]], [[]]);
  assert.equal(classifyCases(previous, [[0, 3]]).marks, 1);
  assert.equal(tallyCases(previous, [[0, 3]]).matched, 1);
  assert.throws(() => classifyCases(current, [[0, 3]]), /OFFER/);
  assert.throws(() => tallyCases(current, [[0, 3]]), /HIT/);
  assert.throws(() => classifyCases(previous, [[1, 3]]), /OFFER/);
  assert.throws(() => tallyCases(previous, [[0, 3], [0, 3]]), /HIT/);
});

test("Paarweise Auswertung trennt ausgelassene, ergänzte und ersetzte Angebote", () => {
  const reference = [[3], [4], [3, 5], []];
  const old = synthetic(reference, [[3], [3], [5], []]);
  const now = synthetic(reference, [[], [4], [3, 5], [6]]);
  const result = dictionary(pair(old, now));
  assert.deepEqual(result.changes, { changedWords: 4, newlyWhole: 1, newlySplit: 1,
    addedListed: 2, addedUnlisted: 1, removedListed: 1, removedUnlisted: 1 });
  assert.equal(result.historical.precision, 66.67);
  assert.equal(result.current.precision, 75);
  assert.throws(() => pair(old, [...now].reverse()), /PAIR/);
  assert.throws(() => pair(old, []), /PAIR/);
  assert.throws(() => pair(old, synthetic([[4], [4], [3, 5], []], [[], [], [], []])), /PAIR/);
  assert.throws(() => targeted(pair(old, now)), /TARGET/);
});

test("Eine benachbarte Stelle gilt weder als Treffer noch automatisch als Fehler", () => {
  const goals = [[3], [3], [3], [3]];
  const old = synthetic(goals, [[3], [4], [3], []]);
  const now = synthetic(goals, [[3], [3], [4], [4]]);
  const result = targeted(pair(old, now));
  assert.deepEqual(result.changes, { both: 1, newlyOffered: 1, noLongerOffered: 1, neither: 1 });
  assert.deepEqual(result.current, { words: 4, offered: 2, offeredPct: 50, adjacent: 2 });
  assert.equal(result.historical.adjacent, 1);
  assert.equal(targeted([]).current.offeredPct, null);
});

test("Vergleich enthält nur Summen und ist an die geprüfte Fassung des Sprachkerns gebunden", () => {
  assert.equal(recorded.historicalBuild, metrics.build);
  assert.equal(recorded.currentLanguageSha256, languageDigest());
  assert.equal(recorded.scope, "isolated-word-offers");
  assert.deepEqual(Object.keys(recorded.locales), archivedLocales);
  function sumsOnly(obj) {
    for (const value of Object.values(obj)) {
      if (value && typeof value === "object" && !Array.isArray(value)) sumsOnly(value);
      else assert.ok(value === null || Number.isFinite(value));
    }
  }
  sumsOnly(recorded.locales);
  for (const [locale, data] of Object.entries(recorded.locales)) {
    const old = metrics.results[locale];
    assert.equal(data.ordinary.current.words, 2200);
    assert.equal(data.names.current.words, 200);
    for (const key of ["words", "exact", "reference", "offered", "extra", "missing"]) {
      assert.equal(data.ordinary.historical[key] + data.names.historical[key], old.all[key]);
      assert.equal(data.names.historical[key], old.groups.names[key]);
    }
    for (const { historical, current, changes } of [data.ordinary, data.names]) {
      assert.equal(historical.whole + changes.newlyWhole - changes.newlySplit, current.whole);
      assert.equal(historical.extra + changes.addedUnlisted - changes.removedUnlisted, current.extra);
      assert.equal(historical.missing + changes.removedListed - changes.addedListed, current.missing);
    }
    const goals = locale === "de-DE" ? data.referencePositions.all : data.compoundBoundaries;
    assert.equal(goals.historical.offered, old.focus.offered);
    assert.equal(Object.values(goals.changes).reduce((a, n) => a + n, 0), 1200);
    assert.equal(goals.changes.both + goals.changes.newlyOffered, goals.current.offered);
    if (locale === "de-DE") {
      const { ordinary, names } = data.referencePositions;
      assert.equal(ordinary.current.words + names.current.words, 1200);
      assert.equal(ordinary.current.offered + names.current.offered, goals.current.offered);
      assert.equal(data.compoundBoundaries, undefined);
    }
  }
});
