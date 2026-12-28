// Konservative, lokale Prüfung der Wortform. Keine Dokumentwörter im Modulzustand.
(function (root) {
  "use strict";
  const data = typeof module === "object" && module.exports ? require("./wordnet.js") : root.HyphenwiseWordnet;
  const index = typeof module === "object" && module.exports ? require("./names.js") : root.HyphenwiseNames;
  const names = new Set((data.names+" "+index.other+" "+index.given).split(" "));
  const deNames = new Set((
    "Augsburg Bielefeld Bochum Bonn Bremen Bremerhaven Chemnitz Darmstadt Dortmund Dresden Düsseldorf Duisburg "+
    "Erlangen Erfurt Essen Flensburg Freiburg Friedrichshafen Göttingen Gütersloh Hamburg Hannover Heidelberg "+
    "Heilbronn Hildesheim Ingolstadt Karlsruhe Kassel Koblenz Konstanz Leipzig Lübeck Magdeburg Mainz Mannheim "+
    "Marburg Mülheim München Münster Nürnberg Oberhausen Oldenburg Osnabrück Paderborn Potsdam Ravensburg "+
    "Regensburg Rostock Saarbrücken Salzburg Schwerin Stuttgart Tübingen Wiesbaden Wilhelmshaven Wolfsburg "+
    "Wuppertal Würzburg Zürich Österreich Deutschland Schweiz Brandenburg Thüringen Bayern Sachsen "+
    "Andreas Alexander Alexandra Angelika Annette Benjamin Bernhard Brigitte Carina Christian Christine Christoph "+
    "Claudia Daniel Daniela Dieter Elisabeth Florian Friedrich Gabriel Gabriele Günther Hannah Heinrich Helmut "+
    "Johannes Johanna Katharina Kathrin Leonie Ludwig Manfred Marcel Markus Martin Matthias Maximilian Michael "+
    "Michaela Melanie Monika Nicole Philipp Richard Robert Sabine Sandra Sebastian Stefanie Susanne Thomas Tobias "+
    "Veronika Wolfgang Schmidt Schneider Fischer Weber Wagner Schulz Becker Hoffmann Richter Schubert Kleinmann "+
    "Hyphenwise Microsoft Siemens Volkswagen Google Saarland Niedersachsen Schleswig Holstein Mecklenburg "+
    "Vorpommern Westfalen Hessen Rheinland Baden Württemberg Berlin Europa Amerika Australien Afrika Kanada "+
    "Frankreich Italien Spanien Polen Japan China England "+
    "Süderoog Sindhudesh Kliemann Pfeuti Skiathos Shangrao Jaisalmer Haryana"
  ).split(" "));
  // Häufige deutsche Homographen. Erst ein ausdrückliches Namenssignal hat Vorrang.
  const ambiguous = new Set(("August Arbeit Arzneimittel Bahnhof Bücher Bürger Fenster Fischer Garten "+
    "Gebäude Gemeinde Gericht Geschichte Gesellschaft Gruppe Handel Häuser Himmel Hochschule Kaiser Kinder Kirche "+
    "Klasse König Kreise Leitung Lehrer Markt Meister Müller Muster Ordnung Organisation Partei Personen "+
    "Platz Polizei Richter Schule Schutz Sommer Sprache Staaten Straße System Tabelle Technik Theorie Verfahren "+
    "Vertrag Wasser Weber Winter Wirtschaft Zeitung Zentrum Wetter Speicher Analyse Anlage Arbeit Bereich Ausbildung "+
    "Technologie Verkehr Anfang Bericht Bildung Einheit Energie Entwicklung Ende Erfahrung Familie Fragen Freiheit "+
    "Gemeinschaft Gewalt Kinder Kultur Leistung Mensch Menschen Mittel Möglichkeit Regierung Station Verwaltung "+
    "Verbindung Vergleich Angebot Nachfrage Kapitel Kontakt Auswahl Beispiel Lösung Zukunft Erfolg").split(" "));
  const title = /^(?:\p{Lu}|\p{Lt})\p{Ll}+(?:-\p{Lu}\p{Ll}+)*$/u;
  // Common nouns need context even when a spelling also occurs in the name data.
  for (const w of ("Samstag Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Januar Februar April September "+
    "Oktober November Dezember Ostern Gebäude Kunde Kunden Produkte Schalter Schornstein Baustein Edelstein "+
    "Gallenstein Kalkstein Kieselstein Grabstein Ziegelstein Grenzstein Feuerstein Taufstein Wetzstein Hacken "+
    "Hacker Bildhauer Aufschneider Weinbauer Ackerbauer Packer Schauer Hochhäuser Holzhäuser Rathäuser "+
    "Sommerhäuser Waldhäuser Fliesen Felsen Kassen Rosen Ameisen Fersen Gassen Riesen Thesen Hülsen "+
    "Hufeisen Brecheisen Klasse Klassen Finger Saison Spital Werkstatt Wissen "+
    "Reisen Niesen Schiffbauer Schiffsbauer Maschinenbauer Autobauer Modellbauer "+
    "Fransen Bussen Bossen Kasten Kammern Versen Trossen Mündern Münder Haltern "+
    "Braunstein Eckstein Hartstein Mühlstein Wasserstein Stahleisen Gottesacker "+
    "Freischneider Herrenschneider Zuschneider Landsknecht Stallknecht Chanson Macker").split(" ")) ambiguous.add(w);
  const ambiguousEN = new Set(("Battlefield Coalfield Downtown Hometown Midfield Midtown Redwood Reason "+
    "Lessen Loosen Backer Packer Hacker Inning Resources Development Technology Security Conditions Performance "+
    "Reliability Research Science Privacy Support Information Documentation Education Management "+
    "Payment Payments Attendance Processing Status History Services Software Training").split(" "));
  const familyClues = new Set(("Müller Schmidt Meyer Meier Schulz Fischer Richter König Lehmann Braun Lange "+
    "Wagner Schneider Becker Weber Schmitt Klein Wolf Schäfer Sommer Winter Koch Hoffmann Kaiser Maier "+
    "Schmitz Schulze Zimmermann Schröder Krüger Schuster Brandt Werner Bauer Schwarz Groß Schmid Schäffer "+
    "Hofmann Hartmann Simon Smith Jones Brown Miller Clark Johnson Wilson Moore Taylor").split(" "));
  const firstNames = new Set(("Anna Ana Ann Anja Anne Axel Ben Bernd Bert Carl Clara David Dieter Dirk Emma Erik Erika "+
    "Eva Felix Franz Fred Fritz Hans Heinz Hugo Ida Ines Jan Jens Jonas Julia Kai Karl Lara Laura Lea Leo Lisa Luca "+
    "Lukas Luis Marie Mark Max Mia Mila Nina Noah Otto Paul Petra Ralf Rolf Rosa Sara Sven Theo Tim Tom Udo Uwe Vera "+
    "Adam Alan Alex Amy Bill Beth Bob Chris Dan Dave Emily Helen Jack James Jane Jean Joe John Kate Liam Linda "+
    "Lucy Mary Peter Sam Sarah Steve Susan Will Jörg Frank Georg Lena Leni Maria Klaus Rainer "+
    "Ute Elias Leon Luise Finn Paula Elise Alice Joan Robin Hugh Ellie Henry Lucas Leah Harry "+
    "Jana Lars Karin Helga Inga Ruth Nils Hanna Jakob Anton Pia Kurt Rudi Simon Oskar "+
    "Andrea Benno Sonja Anke André René Björn Jürgen Martin Grace Brian Oscar Chloe Céline Élodie Noémie Chloé Gaëlle Amélie Émilie José María François Anaïs Andréa").split(" "));
  const commonEnglish = new Set(["Will","Mark","Bill","Grace","Rose","May"]);
  for (const w of index.given.split(" ")) firstNames.add(w);
  const attribution = /(?:^|\s)(?:(?:written|edited|translated|illustrated|reviewed|prepared|presented|reported|interviewed|designed|published|directed|produced|approved|signed|created|endorsed|read)\s+by|(?:according|(?:with\s+)?thanks)\s+to|(?:heard(?:\s+back)?|statement|letter|message|report|quote|response|reply|note|feedback|advice)\s+from)\s+$/iu;
  const surnameEnd = /(?:scheidt|scheid|thaler|berger|dorfer|mann|stein|meier|mayer|witz|schmidt|huber|müller|häuser|bach|berg|burg|son|sen)$/u;
  const cueDE = /(?:^|[\s(])(?:Herrn?|Frau|Doktor(?:in)?|Prof(?:essor(?:in)?)?\.?|Dr\.(?:-Ing\.|\s+(?:med(?:\.\s+dent)?|jur|rer\.\s+(?:nat|pol)|phil|habil|iur|theol|techn)\.)?|Dipl\.-(?:Ing|Kfm|Psych|Phys|Math|Biol|Päd)\.|Stadt|Landkreis|Gemeinde|Familie|Firma|Universität)[^\S\r\n]+$/iu;
  const cueEN = /(?:^|[\s(])(?:Mr|Mrs|Ms|Miss|Prof|Professor|Dr|Sir|Dame|Lord|Lady|city of|town of|village of|University of)\.?[^\S\r\n]+$/iu;
  const initial = /(?:^|[\s(])\p{Lu}\.(?:[-‐‑]?\p{Lu}\.)?[\t \u00a0\u202f]+$/u;
  const abbrev = /(?:^|\s)(?:z\.\s*B|u\.\s*[aU]|i\.\s*d\.\s*R|i\.\s*V|o\.\s*Ä|d\.\s*h|z\.\s*T|a\.\s*D|v\.\s*a|s\.\s*o)\.\s+$/u;
  const corporate = /^(?:\s*,)?\s+(?:GmbH|AG|KG|KGaA|GbR|gGmbH|OHG|SE|UG|Ltd|Limited|Inc|Corp|Corporation|LLC|LLP|plc|PLC)(?![\p{L}\p{M}\d])/u;
  const linkWord = /(?:^|\s)(?:and|or|of|the|to|in|by|for|on|at|from|with|without|a|an|as|vs|into|about)\s+$/u;
  const surnamePrefix = /(?:^|\s)(?:v[oa]n(?:\s+(?:der|den|de|dem))?|de(?:\s+(?:la|los))?|del|da|zu|zur|zum)\s+$/u;

  function ambiguousName(locale, raw) {
    const term = raw.normalize("NFC");
    return (locale === "de-DE" ? ambiguous : ambiguousEN).has(term) &&
      (familyClues.has(term) || names.has(term) || deNames.has(term));
  }
  function personal(locale, spelling, following) {
    const de = locale === "de-DE";
    if (!de && commonEnglish.has(spelling)) return !ambiguousEN.has(following);
    return spelling.split("-").every(part => firstNames.has(part) &&
      !(de ? ambiguous : ambiguousEN).has(part));
  }
  function known(lang, term) {
    if ((lang === "de-DE" ? ambiguous : ambiguousEN).has(term)) return false;
    return names.has(term) || deNames.has(term);
  }
  // Distinguish an explicit credit from an ordinary preposition ("by", "von")
  // and a date in a citation from an arbitrary number after a word.
  const creditDE = /(?:^|[\s(])(?:(?:Familienname|Nachname|Vorname)\s+(?:ist|lautet)|(?:Gesprächspartner(?:in)?|Ansprechpartner(?:in)?|Verfasser(?:in)?|Autor(?:in)?)\s+heißt|(?:Nachname|Familienname|Vorname|Name|Autor(?:in)?(?:\s+des\s+(?:Vorworts|Nachworts|Beitrags))?|Verfasser(?:in)?|Herausgeber(?:in)?|Ansprechpartner(?:in)?|Kontakt|Redaktion|Übersetzung)(?:\s*\((?:Pflichtfeld|optional)\))?\s*[:：]|(?:Bericht|Text|Beitrag|Übersetzung|Foto|Brief|Artikel|Buch|Studie|Interview|Kommentar|herausgegeben|übersetzt|verfasst|geschrieben|erstellt|bearbeitet|geprüft|vorgelegt|unterzeichnet|korrigiert|betreut|gelesen)\s+von)\s+$/iu;
  const creditEN = /(?:^|[\s(])(?:(?:surname|last name|family name|first name)\s+is|(?:surname|last name|family name|first name|name|author|editor|contact|reporter|translator|by)(?:\s*\((?:required|optional)\))?\s*[:：]|(?:proofread|checked|compiled|contributed|submitted|authored|co-authored|co-written|adapted|revised|text|report|article|chapter|photo|photograph|photography|translation|interview|foreword|preface)\s+by)\s+$/iu;
  const roleDE = /(?:^|[\s(])(?:Liebe[rn]?|Guten Tag|Hallo|Bürgermeister(?:in)?|(?:Bundes)?(?:[Kk]anzler|[Pp]räsident|[Mm]inister|[Vv]orsitzende[rn]?)(?:in)?|Professorin|(?:Rechts)?(?:[Aa]nwalt|[Aa]nwältin)|Pfarrer(?:in)?|Graf|Gräfin|Prinz(?:essin)?|Freiherr|Richter(?:in)?|Trainer(?:in)?|Direktor(?:in)?|Gutachter(?:in)?|Autor(?:in)?|Kolleg(?:e|in))\s+$/u;
  const roleEN = /(?:^|[\s(])(?:Dear|Hello|Hi|Mx|Revd?|Reverend|Ambassador|Detective|Principal|Inspector|Senator|President|Chancellor|Mayor|Councillor|Counsel|Justice|Judge|Captain|Capt|General|Doctor|Father|Prince|Princess|King|Queen|Governor|Secretary|Minister|Coach)\.?\s+$/u;
  const citation = /^(?:\s+et\s+al\.|,\s+(?:Prof\.|Dr\.|geb\.|geboren|Dipl\.-(?:Ing|Kfm|Phys)\.|Ph\.?D|MdB|MdL|MD|MA|MSc|MP|KC|OBE|MBE|Jr\.?|Sr\.?|Esq\.?)(?![\p{L}\d]))/u;
  const speechDE = /^(?:\s+(?:sagte|sagt|erklärt(?:e)?|schreibt|schrieb|betont(?:e)?|berichtet(?:e)?|antwortet(?:e)?|meint(?:e)?|fragte|warnte|zufolge))\b/u;
  const speechEN = /^\s+(?:said|says|reported|wrote|writes|explained|replied|responded|argued|asked|added|stated|noted|commented|suggested|claims)\b/u;
  const speakerDE = /(?:^|\s)(?:sagte|erklärte|schrieb|antwortete|fragte|meinte|betonte|berichtete|unterschrieb|unterzeichnete|(?:Korrektur|Übersetzung|Bearbeitung|Redaktion)\s+durch)\s+$/iu;
  const speakerEN = /(?:^|\s)(?:said|replied|explained|asked|wrote|added|noted|argued|stated|(?:spoke|speaking|talked)\s+(?:to|with))\s+$/iu;
  const particleGroup = /(?:^|\s)(?:van (?:der|den|de)|von und zu|de la|de los)\s+$/u;
  // Invitations, subject headings and "by" phrases routinely address groups
  // or label columns. A title like Dr. still overrides this local filter.
  const ordinaryDE = /(?:innen|enden|ungen|itäten|verbände[n]?|schaften|vorschriften|richtlinien|personal|abteilung|bedingungen|gruppen|behörden|mitglieder|leser|kunden|teilnehmer)$/iu;
  const ordinaryEN = /(?:ants|ents|ees|eers|tions|ities|ments|ories|ponents|colleagues|members|students|teachers|readers|guests|experts|staff|team|department|committee|assembly|board|council|programme?|subject|region|year)$/iu;
  function weakCue(de, term, left, after) {
    if ((de ? ordinaryDE : ordinaryEN).test(term) ||
        (de && /(?:^|\s)(?:der|die|dem|den|das|des|ein|eine|einer|einem|eines|einen)\s+$/iu.test(left))) return false;
    // A year alone labels many reports. Require an actual reference context.
    if (/^\s+\((?:18|19|20)\d\d[a-z]?\)/u.test(after) &&
        ((de ? /(?:^|\s)(?:bei|nach|vgl\.|siehe)\s+$/iu : /(?:^|\s)(?:see|cf\.)\s+$/iu).test(left) ||
        /^\s+\(\d{4}[a-z]?\)\s+(?:describes|suggests|reports|argues|writes|notes|beschreibt|berichtet|schreibt|zeigt)\b/u.test(after))) return true;
    if (de) return creditDE.test(left) || roleDE.test(left) ||
      speakerDE.test(left) || speechDE.test(after);
    return creditEN.test(left) || roleEN.test(left) || attribution.test(left) ||
      /^By\s+$/u.test(left) || speakerEN.test(left) || speechEN.test(after);
  }
  // A single initial can be a section number, a year can be a report date
  // and a salutation can address an entire audience. Keep these cues local.
  const personDE = /(?:^|[\s(])(?:Nachname|Familienname|Vorname|Autor(?:in)?|Verfasser(?:in)?)(?:\s*\((?:Pflichtfeld|optional)\))?\s*[:：]\s+$/iu;
  const placeDE = /(?:^|[\s(])(?:Stadt|Landkreis|Gemeinde|Universität)\s+$/iu;
  const personEN = /(?:^|[\s(])(?:(?:Mr|Mrs|Ms|Miss|Prof|Professor|Dr|Mx)\.?|(?:surname|last name|family name|first name|author)(?:\s*\((?:required|optional)\))?\s*[:：])\s+$/iu;
  // Never change offsets in the original text. For document-wide evidence we
  // use the narrower set of cues and exclude known homographs.
  function isName(locale, raw, text = "", at = 0, carry = false) {
    const term = raw.normalize("NFC");
    if (term.length > 128 || !title.test(term)) return false;
    const de = locale === "de-DE", cue = de ? cueDE : cueEN;
    const common = (de ? ambiguous : ambiguousEN).has(term);
    if (carry && common) return false;
    if (known(locale, term) || (firstNames.has(term) && term.length < 6 && !commonEnglish.has(term))) return !carry;
    if (term.includes("-")) {
      const parts = term.split("-");
      if (parts.some(part => familyClues.has(part)) &&
          parts.every(part => familyClues.has(part) || known(locale,part) ||
            (!ambiguous.has(part) && surnameEnd.test(part)))) return true;
    }
    if (!text) return false;
    const left = text.slice(Math.max(0,at-96),at).normalize("NFC").split(/[\r\n]/).pop()
      .replace(/[„“”"'»«(\[]+$/u,"");
    const after = text.slice(at+raw.length,at+raw.length+64).normalize("NFC").split(/[\r\n]/,1)[0];
    if (carry) {
      const withoutParticle = left.replace(surnamePrefix," ");
      const person = s => de ? (personDE.test(s) || (cueDE.test(s) && !placeDE.test(s))) : personEN.test(s);
      if (person(left) || person(withoutParticle) || corporate.test(after)) return true;
      const prev = /(?:^|\s)(\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)*)\s+$/u.exec(withoutParticle);
      return !!prev && !commonEnglish.has(prev[1]) && personal(locale,prev[1],term) &&
        person(withoutParticle.slice(0, prev.index).trimEnd() + " ");
    }
    if (corporate.test(after) || cue.test(left) || (de ? personDE : personEN).test(left) ||
        citation.test(after) || particleGroup.test(left)) return true;
    if (!common && weakCue(de,term,left,after)) return true;
    // Ranks can themselves be in the first-name index. Do not turn a plural
    // heading into a person in the fallback pass ("General Requirements").
    if (!de && ((ordinaryEN.test(term) && roleEN.test(left)) ||
        /(?:^|\s)(?:section|chapter|part|table|column|file|report)\s+(?:is|was)\s+(?:called|named|titled)\s+$/iu.test(left))) return false;
    if (abbrev.test(left)) return false;
    // Keep the blank before a particle, and only remove complete words.
    // In particular, "Alexander" must never lose "der" or "Linda" lose "da".
    const particle = surnamePrefix.exec(left);
    const before = (particle ? left.slice(0, particle.index).trimEnd() + " " : left)
      .replace(/(?:^|\s)h\.\s+c\.\s+$/iu," ");
    if (cue.test(before) || (initial.test(before) && !abbrev.test(before))) return true;
    const reversed = /^,\s+(\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)*)(?![\p{L}\p{M}-])/u.exec(after);
    if (reversed && personal(locale,reversed[1],term)) return true;
    if (/^,\s+\p{Lu}\.(?!\p{L})/u.test(after)) return true;
    const prev = /(?:^|[\s("„“«»])(\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)*)\s+$/u.exec(before);
    if (prev) {
      const prefix = before.slice(0, prev.index).trimEnd() + " ";
      if (cue.test(prefix) || personal(locale,prev[1],term)) return true;
    }
    // Title case is common around short function words in headings.
    return !de && /(?:^|\s)\p{Ll}+\s+$/u.test(left) && !linkWord.test(left);
  }
  function documentNames(locale, paragraphs) {
    const found = new Set();
    for (const {text} of paragraphs) {
      for (const {0:word,index} of text.matchAll(/(?<![\p{L}\p{M}\d_@./-])[\p{Lu}\p{Lt}][\p{L}\p{M}-]+(?![\p{L}\p{M}\d_@/-]|\.\p{L})/gu)) {
        if (word.length >= 6 && word.length <= 256 && isName(locale,word,text,index,true))
          found.add(word.normalize("NFC"));
      }
    }
    return found;
  }
  const en = new Map(), loans = new Map();
  function add(map, item) {
    const pos = item.indexOf("-"), word = item.replace("-", "");
    if (pos<3 || word.length-pos<3 || (map.has(word) && map.get(word)!==pos)) throw Error("HW_LANGUAGE");
    map.set(word,pos);
  }
  for (const w of data.compounds.split(" ")) add(en,w);
  // Geschlossene Formen, auch wenn sie in der Datenbank nur mit Leerzeichen stehen.
  const shared = "whistle-blower hand-book note-book foot-ball soft-ware hard-ware work-shop home-page home-town";
  for (const w of shared.split(" ")) { add(en,w); add(loans,w); }
  for (const w of ("bed-room door-step class-room blow-out drop-out fall-out print-out break-out wash-out "+
    "black-out hand-out lay-out look-out turn-out work-out stand-out knock-out walk-out take-out roll-out "+
    "rain-coat sun-light star-light moon-light flash-light tooth-brush child-care foot-wear kitchen-ware "+
    "head-phone wall-paper key-board life-time time-table night-time lunch-time news-paper back-ground "+
    "air-port water-fall earth-quake birth-day mail-box post-box week-end bath-room living-room "+
    "smart-phone gold-fish play-ground world-wide land-mark back-pack skate-board under-ground "+
    "snow-ball sun-flower eye-sight eye-brow eye-lash sea-food light-house book-shelf hair-cut").split(" ")) add(en,w);

  // Die Fugenelemente stehen im bestätigten Erstglied. Ein bloßer Treffer am
  // Wortende reicht nicht aus, um eine Trennstelle zu erfinden.
  const first = new Set(("amts arbeits arznei aufgaben ausbildungs bahn bau baum betriebs bildungs bundes "+
    "buch daten dorf dienst druck einrichtungs energie entwicklungs erd familien feuer finanz fluss forschungs "+
    "garten gebäude gemeinde gesundheits grund hand handels haupt haus haushalts herstellungs hoch industrie "+
    "informations jahres kinder kirchen kontakt kreis kranken land landes lebens lehr licht luft markt maschinen "+
    "menschen miet mitarbeiter mittel müll natur netz notfall papier personal pflege planungs prüfungs rechts "+
    "reise schul sicherheits sonnen sozial stadt staats steuer straßen strom studien tages tier umwelt unternehmens "+
    "verkehrs versicherungs versorgungs verwaltungs wald wasser weihnachts welt werk wirtschafts wohnungs wort zeit zugangs "+
    "schiff spiel schreib sport bank berg blumen brot dach druck elektro fach fern flug fuß garten gericht geschäfts gestern "+
    "glas groß holz immobilien kinder klein kraft kunst kultur laden lese marken maschinen musik nachrichten ober orts "+
    "post produktions qualitäts rechen regierungs reinigungs renten sach schutz sommer sprach stunden tarif team "+
    "telefon text trink unterrichts verkaufs vertrags volks weiter winter wochen wohn zug").split(" "));
  const last = new Set(("amt arbeit aufgabe aufgaben bahn bau baum bedarf bereich bereiche bericht berichte betrieb "+
    "betriebe bild buch dienst dienste einrichtung einrichtungen ende entwicklung ergebnis ergebnisse feld feuer "+
    "fläche form gebäude geld gerät gesetz gesetze grund gruppe gruppen haus hauses häuser kosten kraft land "+
    "leitung licht liste markt mittel ordnung park pflicht pflichten plan planung platz preis prüfung räume raum "+
    "recht schule schulen schutz stelle stellen straße straßen system systeme tag technik teil text unternehmen "+
    "verfahren verkehr versorgung vertrag verwaltung wasser weg werk werke wesen wirtschaft zeit zeiten zentrum "+
    "garten gärten regierung regierungen verarbeitung versicherung versicherungen gemeinschaft gemeinschaften fahrt fahrten "+
    "kasse kassen wehr wehren dienstleistung dienstleistungen auftrag aufträge fahrzeug fahrzeuge anlage anlagen "+
    "nummer nummern abteilung abteilungen bestand buch bücher bildung stelle stellen plan pläne platz plätze "+
    "schutz sicherheit forschung gruppe ordnung woche zeitung zeitungen tür türen fenster verband verbände "+
    "wagen zimmer netz netze standort standorte management qualität prüfer angebot angebote schlüssel").split(" "));

  function boundary(locale, word) {
    const w=word.normalize("NFC").toLowerCase();
    if (w.length < 6 || w.length > 64 || w.length !== word.normalize("NFC").length) return -1;
    const lex = locale==="de-DE" ? loans : en;
    let k=lex.get(w);
    if (!k && w.endsWith("s")) k=lex.get(w.slice(0,-1));
    if (!k && locale!=="de-DE" && /(?:sh|ch|x|s)es$/.test(w)) k=lex.get(w.slice(0,-2));
    if (!k && locale==="de-DE") {
      for (let i=3;i<=w.length-3;i++) {
        if (!first.has(w.slice(0,i)) || !last.has(w.slice(i))) continue;
        if (k) return -1;
        k=i;
      }
    }
    if (!k) return -1;
    if (w.length===word.length) return k;
    let n=0;
    for (const m of word.matchAll(/\p{L}\p{M}*/gu)) if (++n===k) return m.index+m[0].length;
    return -1;
  }
  const api = { isName, documentNames, ambiguousName, boundary };
  if (typeof module === "object" && module.exports) module.exports=api;
  else root.HyphenwiseStructure=api;
})(typeof globalThis !== "undefined" ? globalThis : this);
