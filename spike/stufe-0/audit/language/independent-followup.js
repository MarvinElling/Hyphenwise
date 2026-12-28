// Zusätzliche synthetische Satzpaare für den Namensschutz.
// Aufruf aus spike/stufe-0: node audit/language/independent-followup.js
// Alternativ den Pfad zu spike/stufe-0 als erstes Argument angeben.
// --baseline bestätigt die gespeicherten Werte am RC2-Quellpaket.
// --first prüft den ersten nachgebesserten Stand der großen 447-Zeilen-Probe.
// Ausschließlich frei erfundene Beispiele, keine Dokumente oder Netzaufrufe.
"use strict";
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");

// A nennt unter anderem Anreden und Berufe, B bewusst mehrdeutige Kontexte.
// Eigennamen und Kontrollwörter waren isoliert im RC2 trennbar. Nur der
// markierte Ausdruck wird bewertet. US und UK prüfen dieselben englischen Paare.
// Die Klammern um die Ziele dienen der Kennzeichnung und werden vor dem Test entfernt.
const pairs = {
  de: [
    ["A", "Guten Morgen, Herr [Straßengruber]!", "Guten Morgen, liebe [Teilnehmerinnen]!"],
    ["A", "Liebe [Klosterwenger], vielen Dank für die Nachricht.", "Liebe [Kolleginnen] und Kollegen,"],
    ["A", "Die Anwältin [Straßengruber] war vor Ort.", "Die Anwältin fordert [Nachbesserung]."],
    ["A", "Ihr Familienname ist [Klosterwenger].", "Ihr Zuständigkeitsbereich ist [Finanzplanung]."],
    ["A", "Wir danken Dr. [Straßengruber] für den Hinweis.", "Wir danken dem [Organisationsteam] für den Hinweis."],
    ["A", "Doktorin [Klosterwenger] eröffnet die Sitzung.", "Die Doktorin erklärt den [Versuchsaufbau]."],
    ["A", "Guten Tag, Frau Prof. Dr. phil. [Straßengruber].", "Die Professorin der [Rechtswissenschaft] erklärt das Urteil."],
    ["A", "Unser Gesprächspartner heißt [Klosterwenger].", "Der Abschnitt heißt [Vorbemerkungen]."],
    ["B", "Die Stellungnahme kommt von [Straßengruber].", "Die Stellungnahme kommt von [Mitarbeitenden]."],
    ["B", "Entwurf von [Klosterwenger] eingereicht.", "Entwurf von [Richtlinien] eingereicht."],
    ["B", "Bei [Straßengruber] (2024) steht das auf Seite zwei.", "Die [Bevölkerungsstatistik] (2024) erfasst alle Altersgruppen."],
    ["B", "Die Übersetzung stammt von [Klosterwenger].", "Die Übersetzung stammt von [Ehrenamtlichen]."],
    ["B", "Korrektur durch [Straßengruber].", "Korrektur durch [Fachpersonal]."],
    ["B", "In der Studie von [Klosterwenger] fehlt dieser Absatz.", "Die Studie von [Fachverbänden] liegt vor."],
    ["B", "[Straßengruber] zufolge stimmt die Prognose.", "Dem [Jahresabschluss] zufolge sind die Einnahmen gestiegen."],
    ["B", "Hier unterschrieb [Klosterwenger] persönlich.", "Hier fehlen [Unterschriften] aus dem Team."],
  ],
  en: [
    ["A", "General [Stillengrove] joined the meeting.", "General [Requirements] for Applicants"],
    ["A", "Dear [Meadowthorpe], welcome to the course.", "Dear [Applicants], welcome to the course."],
    ["A", "Principal [Stillengrove] welcomed the new teachers.", "Principal [Components] of the Method"],
    ["A", "Professor [Meadowthorpe] gave a lecture.", "Professor of [Anthropology]"],
    ["A", "Dr [Stillengrove] addressed the team.", "An [Introduction] by Dr Yang"],
    ["A", "Our architect is named [Meadowthorpe].", "The section is called [Materials]."],
    ["A", "His surname is [Stillengrove].", "Surname and [Nationality]"],
    ["A", "We spoke to Detective [Meadowthorpe].", "Detective [Stories] for Children"],
    ["B", "Report by [Stillengrove].", "Report by [Region] and Year"],
    ["B", "Written by [Meadowthorpe] in 2024.", "Written by [Students] for Students"],
    ["B", "We spoke with [Stillengrove].", "Working with [Volunteers]"],
    ["B", "[Meadowthorpe] (2021) describes the method.", "Graduate [Programme] (2021)"],
    ["B", "Feedback from [Stillengrove] arrived.", "Feedback from [Participants]"],
    ["B", "Prepared by [Meadowthorpe] in May.", "Prepared by [Engineers] for Engineers"],
    ["B", "Advice from [Stillengrove] was helpful.", "Advice from [Experts]"],
    ["B", "Chapter by [Meadowthorpe].", "Arranged by [Subject]"],
  ],
};

function stimuli() {
  const rows = [];
  for (const [lang, block] of Object.entries(pairs)) {
    for (const [pair, [group, name, control]] of block.entries()) {
      rows.push({ lang, group, pair, name, control, usable: true });
    }
  }
  const bytes = JSON.stringify(rows, null, 2) + "\n";
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(digest, "c6c44b21b25d55e46c7d106687c25e77f85eb90c39466bd4a01479e51fe459f1");
  return { rows, digest };
}

// Nullbasierte Nummern der Paare, in denen das jeweilige Ziel ganz blieb.
const rc2 = {
  de: { name: [0, 4, 6], control: [] },
  en: { name: [0, 3, 4, 5, 6, 9, 13], control: [0, 5, 9, 13] },
};
const first = {
  de: { name: [0, 1, 4, 6, 10, 13, 14], control: [1, 6, 10, 13, 14] },
  en: { name: [0, 1, 3, 4, 5, 6, 8, 9, 11, 13], control: [0, 1, 5, 8, 9, 11, 13] },
};

function trial(core, pack, stimulus, norm, strict) {
  const raw = stimulus.normalize(norm);
  const target = raw.match(/\[([^\]]+)\]/u)[1];
  const text = raw.replace("[" + target + "]", target);
  assert.equal(text.indexOf(target), raw.indexOf("["));
  const offset = raw.indexOf("[");
  const has = (line, paragraphs) => {
    const h = pack.forDocument ? pack.forDocument(paragraphs) : pack.hyphenator;
    return core.findBreaks(line, h).some(w => w.word === target && w.start === (line === text ? offset : 0));
  };
  const full = { text }, bare = { text: target };
  if (strict) {
    assert(!has(text, [full]));
    assert(!has(target, [bare]));
    return;
  }
  assert(has(target, [bare]), "Kein isoliertes Trennangebot");
  const kept = !has(text, [full]);
  const carry = !has(target, [full, bare]);
  assert(has(target, [bare]), "Signal aus einem anderen Dokument übernommen");
  return { kept, carry };
}

function totals(state) {
  return {
    namesKept: state.name.length,
    controlsOffered: 16 - state.control.length,
    bothCorrect: state.name.filter(n => !state.control.includes(n)).length,
  };
}

function compare(rows, core, languages, locale, reference) {
  const lang = locale.slice(0, 2);
  const state = { name: [], control: [] };
  const pack = languages.select(locale);
  const strict = reference === "rc2" ? null : languages.select(locale, "", true);
  const carried = { name: [], control: [] };
  for (const row of rows.filter(r => r.lang === lang)) {
    for (const key of ["name", "control"]) {
      const current = trial(core, pack, row[key], "NFC", false);
      assert.deepEqual(trial(core, pack, row[key], "NFD", false), current);
      if (strict) trial(core, strict, row[key], "NFC", true);
      if (current.kept) state[key].push(row.pair);
      if (current.carry) carried[key].push(row.pair);
    }
  }
  if (reference) assert.deepEqual(state, reference === "rc2" ? rc2[lang] : first[lang]);
  assert.deepEqual(carried.control, [], "Gewöhnliche Wörter auf andere Absätze übertragen");
  const delta = other => {
    const difference = (a, b) => a.filter(n => !b.includes(n));
    return {
      newNamesKept: difference(state.name, other.name),
      namesLost: difference(other.name, state.name),
      newFalsePositives: difference(state.control, other.control),
      recoveredControls: difference(other.control, state.control),
    };
  };
  return {
    rc2: totals(rc2[lang]), first: totals(first[lang]), current: totals(state),
    fromRC2: delta(rc2[lang]), fromFirst: delta(first[lang]), suppressed: state, carried,
  };
}

function evaluate(root, reference) {
  const core = require(path.resolve(root, "src/core.js"));
  const languages = require(path.resolve(root, "src/languages.js"));
  const { rows, digest } = stimuli();
  const result = { digest, pairsPerLanguage: 16, locales: {} };
  for (const locale of ["de-DE", "en-US", "en-GB"]) {
    result.locales[locale] = compare(rows, core, languages, locale, reference);
  }
  return result;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const root = args.find(arg => !arg.startsWith("--")) || path.resolve(__dirname, "../..");
  assert(args.every(arg => [root, "--baseline", "--first"].includes(arg)), "Argument");
  assert(!(args.includes("--baseline") && args.includes("--first")));
  const reference = args.includes("--baseline") ? "rc2" : args.includes("--first") ? "first" : "";
  console.log(JSON.stringify(evaluate(root, reference), null, 2));
}
module.exports = { evaluate };

