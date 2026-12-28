// Explizite Sprachwahl. Nur der Index der tatsächlich verwendeten Sprache wird aufgebaut.
(function (root) {
  "use strict";
  const node = typeof module === "object" && module.exports;
  const core = node ? require("./core.js") : root.HyphenwiseCore;
  const structure = node ? require("./structure.js") : root.HyphenwiseStructure;
  const packs = new Map([
    ["de-DE", node ? require("./patterns-de-1996.js") : root.HyphenwisePatternsDe1996],
    ["en-US", node ? require("./patterns-en-us.js") : root.HyphenwisePatternsEnUs],
    ["en-GB", node ? require("./patterns-en-gb.js") : root.HyphenwisePatternsEnGb],
  ]);

  // Zusätzliche redaktionelle Regeln, getrennt von den unveränderten Quelldaten.
  // Rechtschreibrat §84, tex-hyphen #15 und die unter SPRACHEN.md belegten Wortformen.
  const editorial = {
    // „Textende“ kann auch eine schreibende Person bezeichnen.
    "de-DE": ["na-ti-o-nal", "textende", "textendes", "textenden"],
    "en-US": [
      "dem-o-crat", "dem-o-crats", "dem-o-crat-ic", "dem-o-crat-i-cal-ly",
      "stale-ness", "homey-ness", "chilli-ness", "pain-ful", "spell-ing",
    ],
    // Documented UK settings. Keep the upstream patterns and the US data separate.
    "en-GB": ["smaller", "in-for-ma-tion", "en-vi-ron-ment", "busy-ness", "spell-ing",
      "pris-tine"],
  };
  // BSI 4.2 and printed British examples. Only a narrow set of productive
  // endings is covered. A bare -ness or -ment match would split lioness or cement.
  const britishStem = new Map();
  for (const [ending,roots] of [
    ["ness","brisk calm cheap clever crass extreme flaccid foreign gibbous ironical odd severe solemn supreme"],
    ["ment","amaze debar embalm encircle odd"],
    ["less","brief loss"],
    ["able","adjust arrest assign charge clean close interpret loan recharge sing spell spill use"],
  ]) {
    for (const stem of roots.split(" ")) {
      const word = stem + ending;
      britishStem.set(word,stem.length);
      if (ending==="ment") britishStem.set(word+"s",stem.length);
      if (ending==="ness") britishStem.set(word+"es",stem.length);
    }
  }
  const britishClusters = [
    /[cp](tiv(?:e(?:s|ly|ness)?|it(?:y|ies)))$/,
    /(?:n|ces|pos)(sib(?:le|ly|ilit(?:y|ies)))$/,
    /l(tations?)$/,
  ];
  function britishBreaks(word, base) {
    let at = britishStem.get(word);
    // At an explicit stem boundary keep solemn-ness, never solem-nness.
    if (at) return [...base.filter(p=>Math.abs(p-at)>1),at].sort((a,b)=>a-b);
    // Alternative divisions (e.g. effect-ive and the attested effec-tive)
    // remain alternatives. A row is allowed to receive only one break.
    for (const re of britishClusters) {
      const match = re.exec(word);
      if (match) { at = word.length - match[1].length; break; }
    }
    if (!at || at < 3 || word.length-at < 3 || base.includes(at)) return base;
    return [...base,at].sort((a,b)=>a-b);
  }
  const hints = {
    de: new Set("der das dem ein eine einer eines einem einen im auf mit bei durch für sowie und oder ist sind werden wird nicht auch sich zum zur aus nach über vom von zu als können haben".split(" ")),
    en: new Set("the this that these those each every and or but for from of with into their they we our your you which who when where while are is were have has been can would should to without about".split(" ")),
  };
  const skipInGerman = new Set("nowhere learning database databases machine software hardware cloud computing workflow workflows online offline update updates management business research design".split(" "));

  // Zwei verschiedene Funktionswörter der anderen Sprache genügen zum Auslassen.
  // Das ist eine Vorsichtsmaßnahme, keine automatische Wahl der Sprachvariante.
  function otherLanguage(text, locale) {
    const clues = locale === "de-DE" ? hints.en : hints.de;
    let first;
    for (const m of text.toLowerCase().matchAll(/[\p{L}\p{M}]+/gu)) {
      if (!clues.has(m[0])) continue;
      if (first && first !== m[0]) return true;
      first = m[0];
    }
    return false;
  }

  function get(locale) {
    const p = packs.get(locale);
    if (!p || p.locale !== locale || p.format !== 1) throw new Error("HW_LANGUAGE");
    return p;
  }
  const cache = new Map();
  function select(locale, protectedText = "", keepCapitals = false) {
    const p = get(locale);
    const key = s => s.normalize("NFC").toLowerCase();
    const protectedWords = new Set(key(protectedText).split(/[\s,;]+/).filter(Boolean));
    if (protectedWords.size > 500 || [...protectedWords].some(w => w.length > 128 ||
        !/^\p{L}[\p{L}\p{M}]*(?:-\p{L}[\p{L}\p{M}]*)*$/u.test(w))) throw new Error("HW_WORDS");
    if (!cache.has(locale)) {
      cache.set(locale, core.createHyphenator(p.patterns, {
        leftMin: p.leftMin, rightMin: p.rightMin, alphabet: p.alphabet, minWordLength: p.leftMin + p.rightMin,
        exceptions: [...p.exceptions, ...editorial[locale]],
      }));
    }
    const engine = cache.get(locale);
    const exceptions = new Set([...p.exceptions,...editorial[locale]].map(x=>x.replaceAll("-","")));
    const isName = (term, text, start) => structure.isName(locale,term,text,start);
    const boundary = word => structure.boundary(locale,word);
    const protects = token => (keepCapitals && /(?:^|-)[\p{Lu}\p{Lt}]/u.test(token)) ||
      protectedWords.has(key(token)) || (locale === "de-DE" && skipInGerman.has(key(token)));
    function breaks(word) {
      if (protects(word) || isName(word)) return [];
      const base = engine.breaks(word), normalized = key(word);
      if (exceptions.has(normalized) || !/^[a-zäöüß]+$/.test(normalized)) return base;
      const joint = boundary(word);
      // Supplement plain ASCII only. Never introduce a rival next to a
      // compound boundary or change positions in a decomposed Unicode word.
      if (joint < 0) return locale==="en-GB" && /^[A-Za-z]+$/.test(word)
        ? britishBreaks(normalized,base) : base;
      // Fremdsprachige Zeichen, nicht unterstützte Akzente und explizite
      // Ausnahmen bleiben gesperrt. Positionen gelten immer im Eingangstext.
      if (locale !== "de-DE" && /[^a-z]/.test(normalized)) return base;
      const position = p => word === normalized || word.length === normalized.length ? p :
        word.slice(0,p).normalize("NFC").length;
      const split = position(joint);
      return [...base.filter(p => Math.abs(position(p)-split)>1),joint].sort((a,b)=>a-b);
    }
    const layout = { protects, isName, boundary,
      breaks: word => word.normalize("NFC").length < 6 ? [] : breaks(word) };
    const foreign = text => otherLanguage(text, locale);
    // Nothing here goes into the cached engine or into the report. One pass
    // over the current snapshot also covers references preceding the byline.
    function forDocument(paragraphs) {
      if (keepCapitals) return layout;
      const evidence = paragraphs.filter(p=>!p.skip && p.text.length<=12000 && !foreign(p.text));
      const names = structure.documentNames(locale, evidence);
      if (!names.size) return layout;
      return { ...layout, isName: (term, text, at) =>
        names.has(term.normalize("NFC")) || isName(term,text,at) };
    }
    return { locale, source: p.source, breaks, otherLanguage: foreign, forDocument,
      hyphenator: { ...layout, forText: text => forDocument([{text}]) } };
  }
  const api = { locales: Object.freeze([...packs.keys()]), get, select };
  if (node) module.exports = api;
  else root.HyphenwiseLanguages = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
