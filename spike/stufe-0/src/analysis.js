// Public, offline word API. UTF-16 offsets refer to the unchanged input.
(function(root) {
  "use strict";
  const node=typeof module==="object" && module.exports;
  const core=node?require("./core.js"):root.HyphenwiseCore;
  const languages=node?require("./languages.js"):root.HyphenwiseLanguages;
  const structure=node?require("./structure.js"):root.HyphenwiseStructure;
  function analyseWord(word,locale,protectedWords="") {
    if(typeof word!=="string"||word.length>128||!/^\p{L}[\p{L}\p{M}]*$/u.test(word))
      throw new TypeError("HW_WORD");
    if(typeof protectedWords!=="string"||protectedWords.length>65536)throw new TypeError("HW_WORDS");
    const h=languages.select(locale,protectedWords).hyphenator;
    const match=core.findBreaks(word,h)[0];
    const breaks=match?.breaks || [];
    const normalize=s=>s.normalize("NFC").toLowerCase();
    const protectedByList=normalize(protectedWords).split(/[\s,;]+/).includes(normalize(word));
    const builtInExclusion=(protectedByList?languages.select(locale).hyphenator:h).protects(word);
    return {word,locale,breaks,boundary:match?.boundary??null,
      protectedByList,builtInExclusion,possibleName:h.isName(word),
      ambiguousName:structure.ambiguousName(locale,word)};
  }
  const api=Object.freeze({version:1,locales:languages.locales,analyseWord});
  if(node)module.exports=api;
  else root.Hyphenwise=api;
})(typeof globalThis!=="undefined"?globalThis:this);
