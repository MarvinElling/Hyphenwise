// Synthetische Gegenprobe für den Namensschutz und Versionsvergleich mit RC2.
// Aufruf aus spike/stufe-0: node audit/language/independent-rc3.js [--check]
// Alternativ den Pfad zu spike/stufe-0 als erstes Argument angeben.
// --baseline bestätigt die gespeicherten Werte am entpackten RC2-Quellpaket.
// Nur Testwörter, keine Dokumente, Netzaufrufe, externen Module oder Schreibzugriffe.
"use strict";
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const path = require("node:path");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");

// Alle 12 Formen waren in RC2 isoliert trennbar, im Namensindex und in
// der optionalen Familienliste unbekannt. US und UK nutzen dieselben Beispiele.
// Jede Zeile wird separat ausgewertet. Gleichlautende Namen in einer anderen
// Zeile dürfen die Bewertung der Kontexthinweise nicht beeinflussen.
const names = {
  de: ["Buchenröder", "Schönfeder", "Vogtensen", "Eibenfelder", "Beerenbach", "Moosenthaler"],
  en: ["Clearingshaw", "Roseworthy", "Bluehillford", "Alderridge", "Clearingsworth", "Ashburndale"],
};
const de = {
  cue: [
    "Nachname: [X]",
    "Verfasserin: [X]",
    "Herausgegeben von [X] und anderen.",
    "Die Gutachterin [X] widersprach dem Ergebnis.",
  ],
  title: [
    "Die Professorin [X] sprach zuerst.",
    "Wir befragten Rechtsanwältin [X].",
    "Der Chefredakteur [X] antwortete.",
    "Das Protokoll unterschrieb Bürgermeister [X].",
    "Vertreten durch Rechtsanwalt [X].",
    "Sprecherin der Jury ist Dr. rer. pol. [X].",
    "Es folgte die Antwort von Prof. Dr. med. dent. [X].",
    "Dipl.-Phys. [X] referierte.",
  ],
  attribution: [
    "Familienname (Pflichtfeld): [X]",
    "Autor des Vorworts: [X]",
    "Die Redaktion dankt der Autorin [X].",
    "Übersetzt von [X].",
    "Laut [X] ist der Entwurf fertig.",
    "Nach Auffassung von [X] genügt das.",
    "Wir danken Frau Dr. med. [X].",
    "Der Entwurf stammt von [X].",
  ],
  surname: [
    "Die Witwe von Herrn J. G. [X] schrieb.",
    "Frau Uta von und zu [X] traf ein.",
    "Die Bewerberin L.‑M. [X] kam rechtzeitig.",
    "A.\u202fJ.\u00a0[X] bestätigte das.",
    "Der Zeuge [X], Max J., unterschrieb.",
    "Den Brief schrieb Günter [X].",
    "Céline [X] war anwesend.",
    "Verantwortlich ist Carla de la [X].",
  ],
  post: [
    "[X], geb. Silberfink, wurde aufgenommen.",
    "Dr. „[X]“ hielt einen Vortrag.",
    "[X], Dipl.-Ing., war anwesend.",
    "[X], MdB, sprach zuerst.",
  ],
  neutral: [
    "Zur [Verwaltung] gehören drei Abteilungen.",
    "Die Stadt der [Wissenschaft] öffnet ihre Tore.",
    "Bericht über die [Entwicklung] neuer Methoden.",
    "Das Gesetz wurde von [Unternehmen] kritisiert.",
  ],
  control: [
    "Die Lieferzeit reicht von [September] bis Oktober.",
    "Eine von [Menschen] geschaffene Umgebung.",
    "Das Werk wurde von [Fachleuten] geprüft.",
    "Der Bedarf an [Übersetzungen] steigt.",
    "Die [Regierung] kündigte Änderungen an.",
    "Fragen zu [Gebäuden] und Anlagen.",
    "Laut [Verfassung] ist die Wahl geheim.",
    "Von [Fachkräften] lernen wir viel.",
    "Die Kosten laut [Rechnung] sind niedriger.",
    "Bericht der [Prüfung] liegt vor.",
    "Zuerst die [Anschrift], anschließend die Postleitzahl.",
    "Beruf: [Facharbeiter]",
    "Funktion: [Stellvertretung]",
    "Herausgegeben von der [Universität].",
    "Die Autorin der [Untersuchung] war verhindert.",
    "Dies gilt z. B. für [Dienstleistungen].",
    "Abschnitt B. [Weiterbildung] im Betrieb",
    "Vgl. Abb. [Entwicklung] der Nachfrage.",
    "Das Protokoll der [Konferenz] liegt vor.",
    "Lesen Sie die [Vorbemerkung], Berlin 2024.",
    "Von den [Mitarbeitenden] vorgeschlagen.",
    "Der Gutachter sah [Widersprüche] im Bericht.",
    "Die Rede handelt von [Kinderrechten].",
    "Kapitel IV. [Verantwortung] im Alltag",
    "Der Name der [Veranstaltung] steht fest.",
    "Ein Überblick über [Forschung] und Lehre.",
    "Vorgetragen von einer [Teilnehmerin].",
    "Ziel der [Befragung] war ein Vergleich.",
  ],
};

const en = {
  cue: [
    "Surname: [X]",
    "Author: [X]",
    "Proofread by [X].",
    "A reply from [X] appeared.",
  ],
  title: [
    "The chair welcomed Captain [X].",
    "We called Reverend [X].",
    "The panel invited Judge [X].",
    "They asked Senator [X] to comment.",
    "We spoke to Councillor [X].",
    "The office of General [X] replied.",
    "The letter came from President [X].",
    "The visitors thanked Ambassador [X].",
  ],
  attribution: [
    "Family name (required): [X]",
    "The author of this chapter is [X].",
    "A translation by [X].",
    "Research by [X].",
    "Adapted by [X].",
    "With thanks to [X].",
    "A note from [X] arrived.",
    "The team heard back from [X].",
  ],
  surname: [
    "Dr M. A. [X] gave a lecture.",
    "E.‑J. [X] spoke on Tuesday.",
    "A.\u202fJ.\u00a0[X] wrote the note.",
    "The last contributor was [X], Jane E.",
    "Please call Élodie [X] first.",
    "Our host was Adrienne [X].",
    "We spoke to Joan van der [X].",
    "The speaker was Mr E. [X].",
  ],
  post: [
    "[X], PhD, was first to respond.",
    "Dr “[X]” read the report.",
    "[X], Esq., signed it.",
    "[X], MD, gave a talk.",
  ],
  neutral: [
    "The Future of [Education]",
    "Applications in [Engineering]",
    "Before and After [Treatment]",
    "Tools for [Assessment]",
  ],
  control: [
    "The History of [Photography]",
    "Research by [Department]",
    "Results by [Category]",
    "Message from the [Chairman]",
    "New Methods in [Astronomy]",
    "A Proposal for [Sustainability]",
    "Support for [Translation]",
    "Science and [Society]",
    "Managing Public [Resources]",
    "Notes on [Accessibility]",
    "Report on [Healthcare]",
    "Study of [Communication]",
    "Read the [Introduction]",
    "Lessons in [Geography]",
    "These are [examples] of records.",
    "Research by the [University]",
    "The President of the [Assembly]",
    "The judge read the [decision].",
    "Questions about [Registration]",
    "An [explanation] should follow.",
    "Roles and [Responsibilities]",
    "Please mark [attendance] today.",
    "Prepared by the [Committee]",
    "The [Publication] of New Results",
    "A Reply to [Criticism]",
    "What Is [Hyphenation]?",
    "From [Preparation] to Delivery",
    "See Appendix B. [Additional] Methods",
  ],
};

function cases() {
  const rows = [];
  for (const [lang, blocks] of Object.entries({ de, en })) {
    for (const [group, templates] of Object.entries(blocks)) {
      for (const [i, template] of templates.entries()) {
        const id = lang + "-" + group + "-" + i;
        // Das Zielwort dieser Kontrollzeile hatte in RC2 kein Angebot in beiden Varianten.
        if (id === "en-control-15") continue;
        const key = template.match(/\[([^\]]+)\]/u)[1];
        const isName = key === "X";
        // Die beiden ersten Blöcke cue und neutral sind offene Beispiele.
        // Die übrigen Kontexte wurden bis zur ersten Prüfung des Entwurfs zurückgehalten.
        const hold = !["cue", "neutral"].includes(group);
        const at = template.indexOf("[");
        for (const word of isName ? names[lang] : [key]) {
          const text = template.replace("[" + key + "]", word);
          rows.push({ id, lang, hold, isName, text, word, at });
        }
      }
    }
  }
  assert.equal(rows.length, 447);
  const digest = hash(JSON.stringify(rows, null, 1) + "\n");
  assert.equal(digest, "2019634c601c12195515a50bffe3ff9206b54bfef6cb2d1f413258fba7563329");
  return { rows, digest };
}

// RC2 unterdrückte in diesen Vorlagen sämtliche sechs Namen bzw. das Kontrollwort.
const suppressed = {
  de: "title-0 attribution-6 surname-0 surname-3 surname-4 surname-5 post-1 control-16 control-19",
  en: "title-5 attribution-1 surname-0 surname-2 surname-3 surname-5 surname-6 surname-7 post-1 control-27",
};

// 249 Wörter mit den britischen Vorschlägen in RC2. Dies ist ein Regressionstest.
// Zusätzliche Angebote sind ohne unabhängige Quelle keine Qualitätsverbesserung.
const gb = [
  "uni-ver-sity uni-ver-sit-ies how-ever ma-nu-script ma-nu-scripts re-ci-pro-city through-out",
  "some-thing pro-ject pro-jects busy-ness smaller in-forma-tion en-viron-ment spell-ing",
  "news-pa-per bas-ket-ball land-mark foot-ball fire-wood down-side hand-book earth-worm",
  "green-house day-light sun-light text-book coun-try-side play-ground strengths through",
  "thought straight school worlds streets branch choice friend nights clothes sounds brought",
  "ground watch lights chance plants search spring bright health eight dreams source rooms",
  "main-stream hon-our col-our col-our-fully col-oured neigh-bour-ing la-bour be-ha-viour",
  "be-ha-vi-our-ally or-gan-isa-tion or-gan-ise or-gan-ising re-cog-nise re-cog-nising",
  "pro-gramme stand-ard-isa-tion op-tim-isa-tion em-phas-ise judge-ment main-ten-ance",
  "com-puter re-spons-ib-il-ity com-mu-nic-a-tion in-ter-na-tional iden-ti-fic-a-tion",
  "na-tional ra-tional spe-cific edu-ca-tion train-ing fur-ther study busi-ness com-mit-tee",
  "ticket trav-el-ler trav-el-ling trav-elled mod-el-ling can-cel-la-tion coun-cil",
  "le-gis-lature pub-lic-a-tion au-thor-ised au-thor-isa-tion sta-bil-isa-tion cri-ti-cism",
  "centre theatre metre fibre cata-logue cata-loguing sched-ule demon-stra-tion af-ford-able",
  "per-man-ent de-term-ine pre-ced-ence pre-ced-ent cor-res-pond-ence cer-ti-fic-a-tion",
  "fin-an-cial re-ceive re-ceiv-ing con-sti-tu-tion ad-min-is-tra-tion na-tion-al-isa-tion",
  "min-is-ter pro-ceed-ing dis-tri-bu-tion prob-ab-il-ity sen-tence para-graph ap-plic-a-tion",
  "in-ter-pret-a-tion cir-cum-stances par-lia-ment every-where nev-er-the-less",
  "ac-know-ledg-ment neigh-bour-hood fath-er-hood rail-way bed-rock white-board worth-while",
  "un-der-pass tooth-paste af-ter-noon mo-tor-way frame-work tele-phone post-code rain-fall",
  "health-care le-gis-lat-ive cor-por-a-tion ad-just-ment ac-com-pani-ment im-prove-ment",
  "con-tin-gency grant com-mer-cial pre-scrip-tion primary con-firm-a-tion reas-on-able",
  "dis-posal of-fence pro-ced-ure com-plaint sus-pen-sion dis-agree-ment weekly of-fi-cial",
  "un-der-stand ar-range-ments memor-andum re-serves sub-sequent spe-cial-ist spe-cial po-lice",
  "dis-trict en-clos-ure ar-chipelago cur-riculum centrepiece char-ac-ter-isa-tion",
  "com-pli-ance con-trary op-pos-ite in-dus-trial ac-count-ing trans-port con-tinu-ity",
  "man-u-fac-turer ex-pendit-ure cer-ti-fic-ate de-term-in-a-tion re-com-mend-a-tion",
  "con-fer-ence cent-ral-isa-tion trans-la-tion lead-er-ship as-sess-ment know-ledge",
  "feas-ib-il-ity man-u-fac-ture ar-range-ment sus-tain-able pub-lic-a-tions pos-sible",
  "con-sumer con-sump-tion ab-so-lute con-sid-er-a-tion re-gis-tra-tion ob-lig-a-tion",
  "su-per-vi-sion oc-cu-pa-tion ef-fect-ive re-spect-ive in-sur-ance prop-erty un-cer-tainty",
  "sub-stan-tial man-age-ment proofreader clear-ing-house com-plaints sec-ret-ary read-er-ship",
  "schol-ar-ship ma-ter-i-als pre-par-a-tion de-clar-a-tion im-ple-ment-a-tion sci-entific",
  "eco-nomy abil-ity par-ti-cip-a-tion prin-ciples ele-ment-ary elec-tion labor-at-ory",
  "nu-mer-ical ag-ri-cul-tural in-ter-per-sonal jur-is-dic-tion cal-cu-la-tion ap-point-ment",
].join(" ").split(" ");
const joints = {"newspaper": 4, "basketball": 6, "landmark": 4, "football": 4, "firewood": 4, "downside": 4, "handbook": 4, 
  "earthworm": 5, "greenhouse": 5, "daylight": 3, "sunlight": 3, "textbook": 4, "countryside": 7, "playground": 4};

function analyse(core, pack, row, form) {
  const text = row.text.normalize(form), word = row.word.normalize(form);
  const at = text.indexOf(word);
  assert.equal(at, row.text.slice(0, row.at).normalize(form).length);
  assert.equal(text.indexOf(word, at + 1), -1);
  const h = pack.forDocument ? pack.forDocument([{ text }]) : pack.hyphenator;
  const found = core.findBreaks(text, h).find(item => item.start === at);
  const points = (found?.breaks || []).map(p => text.slice(at, p).normalize("NFC").length);
  const alone = !!core.findBreaks(word, pack.hyphenator).length;
  return { points, alone };
}

function checkNames(api, rows, locale, baseline) {
  const lang = locale.slice(0, 2), pack = api.languages.select(locale);
  const locked = new Set(suppressed[lang].split(" ").map(id => lang + "-" + id));
  const result = {};
  for (const kind of [true, false]) {
    const labels = new Map(), missed = new Set(), regressed = new Set(), isolatedLoss = new Set();
    let count = 0, passed = 0;
    for (const row of rows.filter(r => r.lang === lang && r.isName === kind)) {
      const current = analyse(api.core, pack, row, "NFC");
      assert.deepEqual(analyse(api.core, pack, row, "NFD"), current, row.id);
      if (!current.alone) isolatedLoss.add(row.word);
      const whole = current.points.length === 0;
      const correct = current.alone && (whole === kind);
      if (baseline) assert.equal(whole, locked.has(row.id), row.id);
      if (!correct) {
        missed.add(row.id);
        if (kind === locked.has(row.id)) regressed.add(row.id);
      }
      labels.set(row.id, (labels.get(row.id) ?? true) && correct);
      count++;
      passed += Number(correct);
    }
    const ids = [...labels.keys()];
    result[kind ? "names" : "controls"] = {
      contexts: ids.length, rc2: ids.filter(id => kind === locked.has(id)).length,
      now: ids.filter(id => labels.get(id)).length, rows: count, passed,
      missed: [...missed], regressed: [...regressed], isolatedLoss: [...isolatedLoss],
    };
  }
  return result;
}

function checkBritish(api, baseline) {
  const forms = gb.map(w => w.replaceAll("-", ""));
  assert.equal(hash(JSON.stringify(forms)),
    "3ae9b8202f6d0f34ea18905319dd8981953a21fc60ecff743cddf9575be8ac77");
  const { core, languages, words } = api;
  const before = [], after = [], us = [];
  const added = [], removed = [], adjacent = [], headings = [], editorial = [];
  let different = 0;
  for (const [i, word] of forms.entries()) {
    const positions = [...gb[i].matchAll(/-/g)].map((m, n) => m.index - n);
    before.push(positions);
    for (const locale of ["en-US", "en-GB"]) {
      const british = locale === "en-GB";
      const result = words.analyseWord(word, locale), points = result.breaks;
      assert(points.every((n, j) => Number.isInteger(n) && n >= 2 &&
        n <= word.length - 3 && (!j || points[j - 1] < n)), word);
      assert.deepEqual(words.analyseWord(word, locale, word.toUpperCase()).breaks, [], word);
      const h = languages.select(locale).hyphenator;
      const inText = (prefix, token) => (core.findBreaks(prefix + token, h)
        .find(it => it.start === prefix.length)?.breaks || []).map(n => n - prefix.length);
      assert.deepEqual(points, inText("We reviewed ", word), word);
      if ((british ? positions : points).length &&
          !["university", "international", "police"].includes(word) &&
          !inText("Index of ", word[0].toUpperCase() + word.slice(1)).length) {
        headings.push([locale, word]);
      }
      if (!british) {
        us.push(points);
        continue;
      }
      after.push(points);
      if (points.join() !== us[i].join()) different++;
      // 11 Kernfälle, 4 redaktionelle Fälle, 14 Komposita, 27 ungetrennte Wörter.
      if (baseline || i < 11 || (i >= 29 && i < 56)) assert.deepEqual(points, positions, word);
      if (i >= 11 && i < 15 && points.join() !== positions.join()) editorial.push(word);
      if (Object.hasOwn(joints, word)) {
        const joint = joints[word];
        assert.equal(result.boundary, joint, word);
        assert(points.includes(joint) && !points.some(n => Math.abs(n - joint) === 1), word);
      }
      for (const n of positions) if (!points.includes(n)) removed.push([word, n]);
      for (const n of points) if (!positions.includes(n)) {
        added.push([word, n]);
        if (points.some(p => Math.abs(n - p) === 1)) adjacent.push([word, n]);
      }
    }
  }
  assert.equal(hash(JSON.stringify(before)),
    "027c0d8680f6568308483dc49b61922d667edffc0f5456b512cf47e11600fe3f");
  assert.equal(hash(JSON.stringify(us)),
    "33d39b9ac119b14ab547a69b29733af19b8c4adee5ab0571231cec614a0c441d");
  return { words: forms.length, rc2: before.flat().length, now: after.flat().length,
    us: us.flat().length, different, added, removed, adjacent, editorial, headings };
}

// Separate Erweiterungen nach der ersten Messung. Diese Fälle gehören nicht
// zum vorab festgelegten Vergleich der 447 Zeilen.
function checkDocuments(api, locale, rows) {
  const de = locale === "de-DE", lang = locale.slice(0, 2);
  const regular = api.languages.select(locale);
  const strict = api.languages.select(locale, "", true);
  const found = (text, word, h) => api.core.findBreaks(text, h).some(r => r.word === word);
  let uppercase = 0, lowercase = 0;
  for (const row of rows.filter(r => r.lang === lang)) {
    const { text, word } = row, scope = [{ text }];
    const keep = found(text, word, strict.forDocument(scope));
    if (/^[\p{Lu}\p{Lt}]/u.test(word)) {
      uppercase++;
      assert(!keep, row.id);
    } else {
      lowercase++;
      assert.equal(keep, found(text, word, regular.forDocument(scope)), row.id);
    }
  }
  for (const word of names[lang]) {
    const cue = (de ? "Nachname: " : "Surname: ") + word.normalize("NFD");
    const uncued = { text: word };
    const open = paragraphs => found(word, word, regular.forDocument(paragraphs));
    // Späterer Beleg, früherer Beleg, neuer Durchlauf, übersprungene Absätze.
    assert(open([uncued]));
    assert(!open([uncued, { text: cue }]));
    assert(!open([{ text: cue }, uncued]));
    assert(open([uncued]));
    assert(open([uncued, { text: cue, skip: "link" }]));
    assert(open([uncued, { text: cue + " ".repeat(12001) }]));
    const other = (de ? "We should prepare the records. " : "Die Akten sind auf dem Tisch. ") + cue;
    assert(regular.otherLanguage(other));
    assert(open([uncued, { text: other }]));
    assert(!found(word, word, api.languages.select(locale, word.toUpperCase()).hyphenator));
    assert(found(word, word, api.languages.select(locale).hyphenator));
  }
  const ordinary = de ? [
    ["Jahresbericht (2025)", "Jahresbericht"], ["Foto: Sonnenuntergang am See", "Sonnenuntergang"],
    ["Text: Geschäftsbedingungen", "Geschäftsbedingungen"], ["Liebe Leserinnen und Leser,", "Leserinnen"],
    ["Abschnitt B. Weiterbildung", "Weiterbildung"], ["Frau Sommer", "Sommer"], ["Dr. Reisen", "Reisen"],
    ["Quelle: Jahresbericht 2023", "Jahresbericht"], ["Die Verfassung (2026) liegt vor.", "Verfassung"],
  ] : [
    ["The General Assembly meets soon.", "Assembly"], ["Dear Colleagues,", "Colleagues"],
    ["Annual Statement (2025)", "Statement"], ["Appendix B. Additional Methods", "Additional"],
    ["Source: Statistics Office", "Statistics"], ["Dear Students,", "Students"],
  ];
  for (const [cue, word] of ordinary) {
    assert(found(word, word, regular.hyphenator), word);
    assert(found(word, word, regular.forDocument([{ text: cue }, { text: word }])), word);
  }
  return { uppercase, lowercase, repeated: names[lang].length, ordinary: ordinary.length };
}

function evaluate(root, { baseline = false, check = false } = {}) {
  const load = name => require(path.resolve(root, "src", name + ".js"));
  const api = { core: load("core"), languages: load("languages"), words: load("analysis") };
  const { rows, digest } = cases();
  const result = { digest, contexts: {}, british: checkBritish(api, baseline) };
  for (const loc of ["de-DE", "en-US", "en-GB"]) {
    const context = checkNames(api, rows, loc, baseline);
    if (!baseline) context.documents = checkDocuments(api, loc, rows);
    result.contexts[loc] = context;
    if (check || baseline) {
      for (const part of [context.names, context.controls]) {
        assert.deepEqual(part.regressed, []);
        assert.deepEqual(part.isolatedLoss, []);
      }
    }
  }
  if (check || baseline) {
    assert.deepEqual(result.british.removed, []);
    assert.deepEqual(result.british.headings, []);
  }
  return result;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const root = args.find(arg => !arg.startsWith("--")) || path.resolve(__dirname, "../..");
  assert(args.every(arg => [root, "--check", "--baseline"].includes(arg)), "Arguments");
  const result = evaluate(root, { baseline: args.includes("--baseline"), check: args.includes("--check") });
  console.log(JSON.stringify(result, null, 2));
}
module.exports = { evaluate };

