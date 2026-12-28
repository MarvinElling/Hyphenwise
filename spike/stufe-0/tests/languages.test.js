"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { findBreaks, createHyphenator } = require("../src/core.js");
const languages = require("../src/languages.js");
const { compile, build } = require("../tools/build-patterns.js");
const lock = require("../data/sources.lock.json");
const { score } = require("../audit/quality.js");
const { verify } = require("../audit/english.js");
const { check } = require("../audit/boundaries.js");

test("Pakete sind reproduzierbar, Änderungen an Bytes und Metadaten stoppen den Bau", () => {
  assert.deepEqual(languages.locales, ["de-DE", "en-US", "en-GB"]);
  assert.deepEqual(build(true), ["src/patterns-de-1996.js", "src/patterns-en-us.js", "src/patterns-en-gb.js"]);
  for (const locale of languages.locales) {
    const p = languages.get(locale);
    const src = fs.readFileSync(path.join(__dirname, "../vendor/tex-hyphen", path.basename(p.source.file)));
    const spec = lock.packages[locale];
    assert.throws(() => compile(locale, spec, Buffer.concat([src, Buffer.from(" ")])), /prüfsumme/);
    for (const diff of [{leftMin: 1}, {rightMin: 1}, {alphabet: "a"}, {count: 1}, {licence: "GPL"}, {exceptionCount: 9}]) {
      assert.throws(() => compile(locale, {...spec, ...diff}, src));
    }
  }
  const bytes = fs.readFileSync(path.join(__dirname, "../vendor/tex-hyphen/hyph-en-us.tex"), "utf8").replace("as-so-ciate\n", "a=s-so-ciate\n");
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.throws(() => compile("en-US", {...lock.packages["en-US"],sha256}, Buffer.from(bytes)), /Ausnahme/);
  for (const locale of ["en", "EN", "en-UK", "", "__proto__", null]) assert.throws(() => languages.select(locale), /HW_LANGUAGE/);
  const p = languages.get("en-US");
  try { p.format = 2; assert.throws(() => languages.select("en-US"), /HW_LANGUAGE/); }
  finally { p.format = 1; }
});

test("Alle 22 englischen Ausnahmen ersetzen die Muster, auch Sperren und Fünfbuchstabenwörter", () => {
  for (const locale of ["en-US", "en-GB"]) {
    const pack = languages.get(locale);
    const lang = languages.select(locale);
    assert.equal(pack.rightMin, 3);
    assert.equal(pack.leftMin, 2);
    for (const entry of pack.exceptions) {
      const expected = [];
      let word = "";
      for (const c of entry) if (c === "-") expected.push(word.length); else word += c;
      assert.deepEqual(lang.breaks(word.toUpperCase()), expected, word);
      const positions = lang.breaks(word);
      positions.push(0);
      assert.deepEqual(lang.breaks(word), expected);
    }
  }
  const us = languages.select("en-US"), gb = languages.select("en-GB");
  assert.deepEqual(us.breaks("project"), []);
  assert.deepEqual(gb.breaks("project"), [3]);
  assert.deepEqual(us.breaks("table"), [2]);
  assert.deepEqual(findBreaks("table", us.hyphenator), []);
  assert.deepEqual(us.breaks("manuscript"), [3,4]);
  assert.deepEqual(gb.breaks("manuscript"), [2,4]);
  assert.deepEqual(us.breaks("universities"), [3,6,8]);
  assert.deepEqual(gb.breaks("universities"), [3,6,9]);
  assert.deepEqual(us.breaks("reciprocity"), [4]);
  assert.deepEqual(gb.breaks("reciprocity"), [2,4,7]);
  const forced = createHyphenator("pro1ject", { alphabet: "abcdefghijklmnopqrstuvwxyz", exceptions: ["project", "a-bc-def-g"], rightMin: 3 });
  assert.deepEqual(forced.breaks("project"), []);
  assert.deepEqual(forced.breaks("abcdefg"), [3]);
});

test("Irreführende Fugen sind unabhängig von der Positivliste verboten (§ 84 E2)", () => {
  const de = languages.select("de-DE");
  for (const [left, right, good] of [
    ["Anal", "phabet", 2], ["Sprecher", "ziehung", 6], ["Urin", "stinkt", 2],
  ]) {
    const word = left + right;
    const allowed = de.breaks(word);
    assert.ok(!allowed.includes(left.length), word);
    assert.ok(allowed.includes(good), word);
    const result = findBreaks("„" + word + "“", de.hyphenator);
    assert.deepEqual(result[0].breaks, allowed.map(p => p + 1));
  }
});

test("UTF-16 bleibt auf der Originalschreibweise, auch hinter Emoji und zerlegten Umlauten", () => {
  const de = languages.select("de-DE");
  const text = "🌳 „Bu\u0308cher“, Mu\u0308lltonne und BU\u0308CHER";
  const terms = findBreaks(text, de.hyphenator);
  assert.deepEqual(terms.map(x => x.word), ["Bu\u0308cher", "Mu\u0308lltonne"]);
  assert.deepEqual(terms[0].breaks, [text.indexOf("cher")]);
  for (const term of terms) {
    assert.equal(text.slice(term.start, term.start + term.word.length), term.word);
    const before = term.breaks.map(i => text.slice(term.start, i).normalize("NFC").length);
    assert.deepEqual(before, de.breaks(term.word.normalize("NFC")));
    for (const pos of term.breaks) assert.doesNotMatch(text[pos], /\p{M}/u);
  }
  for (const lang of languages.locales.map(l => languages.select(l))) {
    assert.deepEqual(findBreaks("https://example.org/news mail@example.org X42abc HyphenWise Bücher\u2011Archiv abc\u00addef reader’s don't 𝒜bcdefghi 👩‍💻aabbcc", lang.hyphenator), []);
    for (const w of ["\u0308Bücher", "Bu\u0308\u0308cher", "İngenieur", "программа", "🍀house"]) assert.deepEqual(lang.breaks(w), []);
  }
  assert.deepEqual(languages.select("en-GB").breaks("Übertragung"), []);
});

test("Schutzliste bleibt lokal, gilt für Teilwörter und überschreibt selbst Paket-Ausnahmen", () => {
  const gb = languages.select("en-GB", "MANUSCRIPT\nuniversities, text-communication");
  assert.deepEqual(findBreaks("Manuscript universities text-communication text-manuscript", gb.hyphenator), []);
  assert.ok(languages.select("en-GB").breaks("manuscript").length);
  assert.deepEqual(languages.select("de-DE", "Bücher").breaks("Bu\u0308cher"), []);
  assert.deepEqual(languages.select("de-DE", "BU\u0308CHER").breaks("Bücher"), []);
  assert.throws(() => languages.select("en-US", "wrong|data"), /HW_WORDS/);
  assert.throws(() => languages.select("de-DE", "a".repeat(129)), /HW_WORDS/);
});

test("Sprachmischung wird ausgelassen, ohne die regionale Variante zu erraten", () => {
  const de = languages.select("de-DE"), us = languages.select("en-US");
  assert.equal(de.otherLanguage("Heute ist auch die Straße am Ende wieder frei."), false);
  assert.equal(us.otherLanguage("They will also test the applications in May."), false);
  assert.equal(us.otherLanguage("Das ist ein anderes Kapitel."), true);
  assert.equal(de.otherLanguage("Bericht. The project is complete."), true);
  assert.deepEqual(findBreaks("Nowhere learning database", de.hyphenator), []);
  for (const line of fs.readFileSync(path.join(__dirname, "../fixtures/english.txt"), "utf8").trim().split("\n")) {
    assert.equal(de.otherLanguage(line), true);
    assert.equal(us.otherLanguage(line), false);
  }
});

const knownMisses = {
  "de-DE": [],
  "en-US": [],
  "en-GB": ["envi-ronment", "infor-mation", "edi-tor"],
};

for (const [profile, expected] of Object.entries({
  balanced: require("../fixtures/english-balanced.json"),
  compact: require("../fixtures/english-breaks.json"),
})) test("Englische PDF-Stellen sind zulässig und vertauschte Pakete fallen auf (" + profile + ")", () => {
  const fixture = fs.readFileSync(path.join(__dirname, "../fixtures/english.txt"), "utf8");
  for (const [locale, words] of Object.entries(expected)) {
    const lang = languages.select(locale);
    let text = fixture;
    for (const marked of words) {
      const word = marked.replace("-", "");
      assert.ok(lang.breaks(word).includes(marked.indexOf("-")), marked);
      assert.ok(text.includes(word), word);
      text = text.replace(word, marked.replace("-", "-\n"));
    }
    text += "Die Kreisverwaltung";
    assert.equal(verify(locale, text, profile).lineEnds, words.length);
    assert.throws(() => verify(locale === "en-US" ? "en-GB" : "en-US", text, profile), /POSITIONS/);
    assert.throws(() => verify(locale, text.replace("-\n", ""), profile), /POSITIONS/);
    assert.throws(() => verify(locale, text, profile === "compact" ? "balanced" : "compact"), /POSITIONS/);
  }
});

test("Die Suche nach Wortfugen misst fehlende und benachbarte Stellen getrennt", () => {
  const de = check("de-DE", "Garten\nHaus\nGartenhaus\nToren\nText\nEndes\nTextendes");
  assert.equal(de.checked, 2);
  assert.deepEqual(de.review, [{word:"Textendes",pos:4,breaks:[]}]);
  const us = check("en-US", "stale\nstaleness\nStaleness\ncourt\ncourtship\ncourtship");
  assert.deepEqual([us.checked, us.missing, us.adjacent], [2,1,0]);
  assert.deepEqual(us.review.map(e => e.word), ["courtship"]);
  const gb = check("en-GB", "busy\nbusyness\npainless");
  assert.deepEqual([gb.checked, gb.missing, gb.adjacent], [1,0,0]);
});
for (const locale of languages.locales) test(locale + " – jede zusätzliche oder neu verpasste Stelle schlägt fehl", () => {
  const scores = score(locale);
  assert.deepEqual(scores.critical.missed, []);
  assert.equal(Object.values(scores).reduce((n,r) => n + r.words,0), {"de-DE":145, "en-US":184, "en-GB":180}[locale]);
  for (const row of Object.values(scores)) {
    assert.deepEqual(row.falseBreaks, []);
    assert.deepEqual(row.missed.filter(w => !knownMisses[locale].includes(w)), []);
  }
});
