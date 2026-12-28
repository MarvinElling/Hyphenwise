// Zusätzlicher Suchtest an lokalen Wortlisten. Eine plausible Wortfuge ist
// eine Prüfspur. Die vollständige Trennung steht nicht in der Wortliste.
"use strict";
const fs = require("node:fs");
const crypto = require("node:crypto");
const languages = require("../src/languages.js");

const nouns = new Set(("Abend Apfel Arzt Auto Bahn Bank Bau Baum Berg Bett Bild Blatt Blut Buch Bund Dach Dorf Druck Eis Fach Fahr Feld Fest Film Fisch Flug Fluss Frau Frei Fuß Garten Gast Geld Glas Gold Grund Hand Haus Haupt Haut Heim Herz Holz Hund Jahr Kaffee Kauf Kind Kopf Kraft Land Licht Luft Markt Meer Milch Mond Motor Nacht Öl Park Post Preis Raum Regen Reise Ring Rot Salz Sand Schiff Schule See Sommer Sport Stadt Stahl Stein Strom Tag Text Tier Tisch Tor Tür Uhr Wald Wasser Weg Wein Welt Werk Wind Winter Wort Zeit Ziel Zug").split(" "));

function boundary(locale, word, dictionary) {
  if (locale !== "de-DE") {
    const m = /^([a-z]{3,})(less|ness|ment|ship|ful|hood)$/.exec(word);
    return m && dictionary.has(m[1]) ? m[1].length : 0;
  }
  if (!/^[A-ZÄÖÜ][a-zäöüß]{6,}$/.test(word)) return 0;
  let found = 0;
  for (let k = 3; k <= word.length - 4; k++) {
    if (!dictionary.has(word.slice(0, k)) || !dictionary.has(word[k].toUpperCase() + word.slice(k + 1))) continue;
    if (found) return 0; // Mehrere mögliche Bestandteile.
    found = k;
  }
  return nouns.has(word.slice(0, found)) ? found : 0;
}

function check(locale, input) {
  const sha256 = crypto.createHash("sha256").update(input).digest("hex");
  const dictionary = new Set(input.trim().split(/\r?\n/));
  const engine = languages.select(locale);
  const review = [];
  let checked = 0, missing = 0, adjacent = 0;
  for (const word of dictionary) {
    const pos = boundary(locale, word, dictionary);
    if (!pos) continue;
    checked++;
    const breaks = engine.breaks(word);
    const missed = !breaks.includes(pos);
    const nearby = breaks.some(b => Math.abs(b - pos) === 1);
    if (missed) missing++;
    if (nearby) adjacent++;
    if (missed || nearby) review.push({ word, pos, breaks });
  }
  return { locale, sha256, checked, missing, adjacent, review };
}
if (require.main === module) {
  const args = process.argv.slice(2);
  const details = args.includes("--review");
  const paths = args.filter(a => a !== "--review");
  if (paths.length !== 3) throw new Error("Drei lokale Wortlisten angeben (Deutsch, US, UK)");
  for (const [i, locale] of languages.locales.entries()) {
    const { review, ...report } = check(locale, fs.readFileSync(paths[i], "utf8"));
    console.log(JSON.stringify(report));
    if (details) for (const item of review) console.log(JSON.stringify(item));
  }
}
module.exports = { check };
