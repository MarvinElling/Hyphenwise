// Zufällige Absätze in schmalen und breiten Spalten. Gesetzt werden sie von einem eigenen kleinen Umbruch, der
// nichts aus src/ nutzt: Er kennt Ligaturen und Unterschneidung und bricht wie Docs so spät wie möglich um.
// Danach plant der Planer Striche, und derselbe Umbruch setzt den Text mit ihnen neu. Welche Trennstellen
// erlaubt sind, kommt aus core.js; das prüft core.test.js.
// Langer Lauf: ABSAETZE=1500 STARTWERT=2 node --test tests/random.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const src = path.join(__dirname, "..", "src");
const Core = require(path.join(src, "core.js"));
const Planner = require(path.join(src, "planner.js"));
const Patterns = require(path.join(src, "patterns-de-1996.js"));
const hyphenator = Core.createHyphenator(Patterns.patterns, { leftMin: Patterns.leftMin, rightMin: Patterns.rightMin });

const WORDS = ("der die das und oder mit für von bei nach im am ein eine wird werden kann ist Behörde Überwachung Arzneimittel " +
  "Herstellungserlaubnis Qualitätssicherung Auflagen Auffindbarkeit Schifffahrt Pflichten Prüfung Verwaltungsvorschrift " +
  "Haushaltskonsolidierung Genehmigungsverfahren Bundesinstitut Arzneimittelüberwachungsverordnung EUDAMED fließend finden " +
  "Inspektionsberichte, Verfahrensanweisung; (Risikobewertung) „Maßnahmenplan“ Arzneimittel-Herstellungsbetriebe " +
  "Medizinprodukte-Hersteller Kfz-Zulassungsstelle Change-Control-Verfahren Online-Terminvergabe GMP-Verordnung Betriebs- " +
  "Dokumentations- -anlagen -anordnungen Nicht-Einhaltung IT-Sicherheitsbeauftragte").split(" ");

// Erfundene Schrift, Breiten je 1000: Ligaturen sind nicht so breit wie ihre Buchstaben, Paare rücken zusammen,
// auch solche, zwischen denen oft getrennt wird („ll“, „tt“, „gs“)
const WIDTH = { " ": 250.3, "-": 333, ",": 250.1, ";": 278.2, "(": 333.3, ")": 333.3, "„": 444.4, "“": 444.4 };
[..."abcdefghijklmnopqrstuvwxyzäöüßABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ"].forEach((ch, i) => { WIDTH[ch] = 380 + ((i * 97) % 260) + (i % 7) * 0.31; });
const LIGATURE = { fl: WIDTH.f + WIDTH.l + 27.3, fi: WIDTH.f + WIDTH.i - 11.9 };
const KERN = { ll: -22.3, tt: -25.1, gs: -19.6, ff: -18.2, rg: -17.1, Ve: -60.4, av: -12, fla: -6, "r-": -20.2, "k-": -9.1, "f-": -14.4 };
const SIZE = 10.5, LEFT = 70, FONT = "AAAAAA+Zufall";
const chars = Object.keys(WIDTH);
const ctx = {
  hyphenator,
  scales: 1,
  pdfFonts: { [FONT]: { toUnicode: new Map(chars.map((ch, i) => [i, ch])), widths: new Map(chars.map((ch, i) => [i, WIDTH[ch]])) } },
};

/** Zeichnet eine Zeile: Zeichen mit ihren Orten und das Ende der Zeile (pt). */
function draw(text) {
  const items = [];
  let x = LEFT;
  for (let i = 0; i < text.length; ) {
    const ch = LIGATURE[text.slice(i, i + 2)] ? text.slice(i, i + 2) : text[i];
    const w0 = LIGATURE[ch] || WIDTH[ch];
    items.push({ ch, x, y: 100, w0, size: SIZE, font: FONT, actual: ch.length > 1 });
    i += ch.length;
    x += ((w0 + (KERN[ch + (text[i] || "")] || 0)) / 1000) * SIZE;
  }
  return { items, end: x };
}

const widthOf = (text) => draw(text.replace(/ +$/, "")).end - LEFT;

/** Umbruch wie in Docs: nach Leerzeichen und nach „-“ im Wort, ein überbreites Wort mitten im Wort. */
function layout(text, width) {
  const lines = [];
  for (let from = 0; from < text.length; ) {
    let to = -1, e = from + 1;
    for (; e <= text.length; e++) {
      const here = e === text.length || (text[e] !== " " && (text[e - 1] === " " || text[e - 1] === "-"));
      if (!here) continue;
      if (widthOf(text.slice(from, e)) > width) break;
      to = e;
    }
    const forced = to < 0;
    if (forced) for (to = from + 1; widthOf(text.slice(from, to + 1)) <= width; ) to++;
    lines.push({ from, to, forced });
    from = to;
  }
  return lines;
}

for (const profile of ["compact", "balanced"]) test("Zufällige Absätze mit Ligaturen und Unterschneidung (" + profile + ")", () => {
  let seed = Number(process.env.STARTWERT || 1);
  const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000;
  const paragraphs = Number(process.env.ABSAETZE || 250);
  const wrong = [];
  let hyphens = 0, checked = 0;
  for (let n = 0; n < paragraphs; n++) {
    const text = Array.from({ length: 4 + Math.floor(random() * 40) }, () => WORDS[Math.floor(random() * WORDS.length)]).join(" ");
    const width = random() < 0.5 ? 70 + random() * 110 : 180 + random() * 300;
    const before = layout(text, width);
    const lines = before.map(({ from, to }, i) => ({ line: { items: draw(text.slice(from, to)).items,
      page: Math.floor(i / 9) }, start: from, end: to, skip: 0 }));
    const plan = Planner.planParagraph({ text, match: { lines }, rightEdge: LEFT + width,
      alignment: n % 2 ? "JUSTIFY" : "LEFT" }, { ...ctx, profile, locale: "de-DE" });
    // Ein Wort, das breiter ist als die Spalte, bricht Docs mitten im Wort um. Den Abstand der beiden Buchstaben
    // dort kennt der Planer nicht. So ein Absatz darf ungetrennt bleiben oder Platz verschenken.
    const tooWide = before.some((l) => l.forced);
    if (tooWide && ["keine-trennung", "nachbau-weicht-ab"].includes(plan.status)) continue;
    if (plan.status === "keine-trennung") Object.assign(plan, { status: "geplant", hyphens: [], finalText: text });
    if (plan.status !== "geplant") { wrong.push(plan.status + ": " + text); continue; }
    hyphens += plan.hyphens.length;
    checked++;
    const after = layout(plan.finalText, width);
    const ends = plan.hyphens.map((p, i) => p + i + 1); // Zeilenende hinter jedem Strich im gesetzten Text
    for (const end of ends) if (!after.some((l) => l.to === end)) wrong.push("mitten in der Zeile: " + plan.finalText.slice(end - 20, end + 5));
    const original = (pos) => pos - ends.filter((end) => end <= pos).length;
    const places = Core.findBreaks(text, hyphenator).flatMap((w) => w.breaks);
    let run = 0;
    for (const [i, { from, to }] of after.entries()) {
      if (ends.includes(to) && !plan.finalText.slice(from, to).includes(" ")) wrong.push("allein: " + plan.finalText.slice(from, to));
      if (profile === "balanced") {
        run = ends.includes(to) ? run + 1 : 0;
        if (run > 2 || (run && (i + 1) % 9 === 0)) wrong.push("Serie oder Seitenwechsel");
        if (run && !places.includes(original(to))) wrong.push("unzulässige Trennstelle");
        continue;
      }
      if (tooWide || to === plan.finalText.length) continue;
      const a = original(from), b = original(to), wordEnd = text.indexOf(" ", b) < 0 ? text.length : text.indexOf(" ", b);
      for (const p of places) {
        if (p <= b || p > wordEnd || !text.slice(a, p).includes(" ")) continue;
        // Das Heranrücken an den Strich („r-“) kennt der Planer nicht, darum zählt es hier nicht als Platz
        const need = widthOf(text.slice(a, p) + "-") - ((KERN[text[p - 1] + "-"] || 0) / 1000) * SIZE;
        if (need + 0.0501 <= width) wrong.push("verpasst: " + text.slice(a, p) + "-");
      }
    }
  }
  assert.deepStrictEqual(wrong, []);
  console.log(`${paragraphs} Absätze, ${checked} geprüft, ${hyphens} Striche`);
  assert.ok(hyphens > paragraphs && checked > paragraphs / 2); // sonst prüft der Test zu wenig
});
