# Sprachen und Trennqualität

**Deutsch**, **English (US)** und **English (UK)** stehen in der Seitenleiste zur Wahl.
Deutsch ist beim Öffnen voreingestellt. US und UK haben unterschiedliche Trennmuster,
auch bei gleich geschriebenen Wörtern. Die Rechtschreibung des Textes bleibt erhalten.

## Vor der Vorprüfung

- Wähle die Sprache des gesamten Dokuments. Ein Wechsel verwirft den Plan und die
  Zustimmung, auch beim Zurückwechseln. Nach dem Setzen zuerst die Striche entfernen.
- Unter **Wörter schützen** je Zeile einen Namen oder Fachbegriff eintragen. Bis zu
  500 Wörter mit je 128 UTF-16-Einheiten, nur Buchstaben und innere Bindestriche.
  Die Liste gilt ohne Rücksicht auf Großschreibung. Sie bleibt im Speicher dieser
  Seitenleiste und wird weder übertragen noch in den kopierbaren Bericht geschrieben.
- Bei eindeutigen Titeln oder Familiennamensfeldern kann eine unbekannte Schreibweise auch an anderen Stellen geschützt werden. Die Vorprüfung nutzt die geeigneten Absätze derselben Momentaufnahme und vergleicht nach NFC-Normalisierung mit gleicher Großschreibung. Die Erkennung behält keine Liste für spätere Läufe. Bekannte Mehrdeutigkeiten wie „Sommer“ brauchen weiterhin einen Hinweis am jeweiligen Vorkommen.
- Für Namenslisten gibt es **Wörter mit großem Anfangsbuchstaben schützen**. Die Option schützt auch Satzanfänge und Substantive und ist daher zunächst aus. Sie gilt auch für groß beginnende Teile von Bindestrichwörtern.
- Zwei unterschiedliche Hinweise aus einer kleinen Liste deutscher bzw. englischer
  Funktionswörter führen zum Auslassen eines Absatzes mit Zähler. Diese Vorsicht kann
  auch einen passenden Absatz auslassen oder eine kurze fremde Passage übersehen.
  Die Variante Englisch US oder UK wählt der Nutzer selbst. Für weitere Sprachen,
  einzelne Wörter und Eigennamen ist die Erkennung unzuverlässig. Mehrsprachige
  Abschnitte mit eigener Sprachwahl sind noch offen.

## Daten und Schnittstelle

Die [Sperrdatei](data/sources.lock.json) hält den Stand der drei Quellen fest.
Die [Urheber- und Lizenzhinweise](../../THIRD_PARTY_NOTICES.md) sind Teil des Builds.
Die deutschen Daten stammen aus [tex-hyphen](https://github.com/hyphenation/tex-hyphen/tree/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex).
Die britische Oxford-Wortliste ist nicht enthalten.

| Auswahl | Schlüssel | Quelldaten | Muster | Ausnahmen | links / rechts |
|---|---|---|---:|---:|---:|
| Deutsch | de-DE | de-1996, 2024-02-28 | 36.709 | 0 | 2 / 2 |
| English (US) | en-US | en-us, 2005-05-30 | 4.938 | 14 | 2 / 3 |
| English (UK) | en-GB | en-gb, 1.0a, 18.10.2005 | 8.527 | 8 | 2 / 3 |

Die Zahlen beziehen sich auf die Originaldateien. In der britischen Quelle ist die
Versionsnummer im Änderungsverlauf angegeben. Der Build prüft vor der Erzeugung
SHA-256, Header, Alphabet, Muster, Ausnahmen und Randminima. Unbekannte Formate und
Varianten stoppen den Vorgang. Es gibt keinen stillen Wechsel auf ein anderes Paket.

```js
const languages = require("./src/languages.js");
const us = languages.select("en-US");
const uk = languages.select("en-GB");
us.breaks("manuscript"); // [3, 4]
uk.breaks("manuscript"); // [2, 4]
languages.select("en-GB", "Manuscript").breaks("manuscript"); // []
```

Die Rückgabe zählt UTF-16-Einheiten im Original. Ein Index p bedeutet Einfügen
unmittelbar vor word[p]. Normalisierung findet nur beim Nachschlagen statt.
Die Pakete verarbeiten einfache lateinische Buchstaben und kanonisch zerlegte
Varianten, die sich auf einen unterstützten Buchstaben abbilden lassen.
Unbekannte Zeichen sperren die Trennung. In Docs sind mindestens sechs Buchstaben
erforderlich. Die Funktion `breaks` für einzelne Wörter verwendet die Randminima
des Pakets. Bei `table` ist damit der Unterschied zwischen Wortanalyse und
vorsichtigem Satz sichtbar. Für Absatztexte gelten zusätzliche Filter aus
[core.js](src/core.js) und [docs-snapshot.js](src/docs-snapshot.js).

## Sprachliche Entscheidungen

TeX-Ausnahmen ersetzen die Muster, auch wenn sie keine einzige Stelle erlauben.
Eigene Entscheidungen liegen separat in [languages.js](src/languages.js).
Höchste Priorität hat die persönliche Schutzliste.

- Für deutsche Trennfallen gilt [§ 84 E2](https://grammis.ids-mannheim.de/rechtschreibung/6214).
  Eine eigene Negativprüfung schützt vor irreführenden Trennungen bei „Analphabet“,
  „Urinstinkt“ und „Sprecherziehung“. Die Formen „Textende“, „Textendes“ und
  „Textenden“ bleiben wegen ihrer möglichen unterschiedlichen Lesarten ganz.
- Die US-Daten enthalten einen [gemeldeten Fehler](https://github.com/hyphenation/tex-hyphen/issues/15).
  Für die Wortfamilie wurden die Trennstellen von [democrat](https://www.merriam-webster.com/dictionary/democrat)
  und [democratic](https://www.merriam-webster.com/dictionary/democratic) berücksichtigt.
  Bei Ableitungen wie [staleness](https://www.merriam-webster.com/dictionary/staleness)
  und [busyness](https://www.merriam-webster.com/dictionary/busyness) bevorzugt das
  Projekt die Endungsgrenze. Das ist bei UK eine vorsichtige redaktionelle Wahl.
- Die britische Variante ergänzt unter anderem „infor-mation“, „envi-ronment“ und „pris-tine“. Bei festgelegten Stämmen erhält „solemn-ness“ Vorrang. „effec-tive“ und „effect-ive“ sind alternative Zeilenenden. Der Satzplan wählt höchstens eine Stelle je Wort. „smaller“ bleibt geschützt. „edi-tor“ bleibt gegenüber der Projektliste offen. [Quellen, Abgrenzung und Testdaten](../../docs/evidence/2026-12-27-kontext-uk.md)

## Reproduzieren und erweitern

Der [externe Wörterbuchvergleich](../../docs/evidence/2026-12-26-sprachpruefung.md)
untersucht 2.400 Wortformen je Sprachvariante und die gedruckten Stellen aus
15 Add-on-Läufen. Die [Anleitung zur Nachprüfung](audit/language/README.md)
beschreibt Stichproben, getrennte Schlussprüfung, Zieltests und Bewertungsbögen.
Die Wörterbücher sind nur für die lokale Auswertung bestimmt.

Im Verzeichnis `spike/stufe-0` mit aktuellem Node.js ausführen.

```bash
node tools/build-patterns.js --check
node --test tests/*.test.js
node audit/quality.js
node tools/build-addon.js
```

Für den technischen Vergleich liest LuaTeX die Originaldateien separat ein.
Benötigt werden LuaTeX mit INITEX und optional drei lokale UTF-8-Wortlisten,
ein Eintrag pro Zeile. Die zusätzliche Suche nach Wortfugen gibt mit
`--review` einzelne Wörter aus und ist ausschließlich für öffentliche Wortlisten gedacht.

```bash
node audit/tex.js
node audit/tex.js /usr/share/dict/{ngerman,american-english,british-english}
node audit/boundaries.js /usr/share/dict/{ngerman,american-english,british-english} --review
```

Die [feste Sammlung](data/quality.json) enthält getrennte Gruppen für kritische Wörter,
Alltagsformen und einen Vergleichssatz mit weiteren Zusammensetzungen. Trennzeichen im
Eintrag markieren alle erwarteten Stellen. Ein ungetrenntes Wort verbietet jede Stelle.
Für neue Fälle zuerst die sprachliche Erwartung unabhängig vom Algorithmus begründen,
die Fundstelle festhalten und bei bedeutungsabhängigen Wörtern einen erfundenen
Beispielsatz beilegen. Erst dann eine Regel ändern. Ergänzungen erfordern auch eine
Anpassung der erwarteten Fallzahl in [languages.test.js](tests/languages.test.js).

Beim Aktualisieren der Sprachdaten Originale und Sperrdatei gemeinsam prüfen, dann
`node tools/build-patterns.js` ausführen. Die generierten Dateien gehören zum
Quellstand. Neue oder weggefallene Trennstellen in allen Gruppen prüfen und den
[Live-Test](TEST-ADDON.md) wiederholen. Neue Sprachen brauchen vor der Aufnahme
eine Prüfung von Lizenz, Randminima, Schrift und möglichen Schreibänderungen am
Zeilenumbruch. Der aktuelle Planer kann nur einen Bindestrich einfügen.

## Wort-API v1 und neue Sprachdaten

```js
const { analyseWord } = require("./src/analysis.js");
const result = analyseWord("Schifffahrt", "de-DE");
console.log(result.breaks, result.boundary); // [6], 6
```

Das Modul liefert `version`, `locales` und `analyseWord(word, locale, protectedWords)`. Es verwendet die konservative Einwortprüfung des Add-ons ab sechs Buchstaben. Der Eingabetext bleibt unverändert. `breaks` enthält aufsteigende UTF-16-Positionen. `boundary` ist eine bevorzugte Position oder `null`. `possibleName`, `ambiguousName`, `protectedByList` und `builtInExclusion` sind unabhängige Hinweise. `ambiguousName` kennzeichnet bekannte Mehrdeutigkeiten wie „Müller“. Der Name kann im Satz geschützt sein, obwohl das Einzelwort Stellen anbietet. Ein leerer Positionssatz kann auch auf ein nicht unterstütztes Alphabet zurückgehen. Das optionale dritte Argument ist ein Text mit einem Wort je Zeile. Ungültige Eingaben liefern die Fehlerkennungen `HW_WORD`, `HW_LANGUAGE` oder `HW_WORDS`. Die statische Wortprobe verwendet im Browser `Hyphenwise.analyseWord`.

Für deutsche Komposita behandelt [structure.js](src/structure.js) bestätigte Glieder und Fugenelemente gemeinsam. Beispiele sind Schiff-fahrt, Arbeits-gemeinschaft und Kranken-versicherung. Für Englisch verbindet das Modul eine kuratierte Auswahl mit 1.769 automatisch geprüften Zusammensetzungen aus [WordNet 3.0](https://wordnet.princeton.edu/license-and-commercial-use). Explizite TeX- und redaktionelle Ausnahmen behalten Vorrang. Der Absatzplaner bevorzugt die Fuge, sofern die ganze Zeile passt. Ein Wörterbucheintrag allein belegt nicht jede Lesart im Satz.

Ein lokaler Index von 111.441 unterschiedlichen Schreibweisen ergänzt 6.051 WordNet-Namen. Der Index vereinigt 36.242 Ortsformen und 76.543 Personenbezeichnungen mit Überschneidungen. 47.331 Vornamen sind getrennt gekennzeichnet. Ein Ort nach einem Komma gilt deshalb nicht automatisch als Vorname. Die automatische Auswahl berücksichtigt Familiennamen aus Wikidata mit ausgewählten Endungen. Titel, Initialen, Vornamen, Namenszusätze und Ortsangaben liefern weitere Hinweise. Bei deutschen Substantiven bleibt Großschreibung allein uneindeutig. Die persönliche Liste und die nachträgliche Auswahl in der Wortvorschau helfen bei seltenen Namen.

Im Add-on lädt die freiwillige Zusatzprüfung über `getSurnameIndex()` eine feste Liste aus dem Projekt. Kein Suchwort wird als Parameter übergeben. Die Seitenleiste prüft die SHA-256-Summe der dekomprimierten Datei und gleicht nur die geplanten Trennungen lokal ab. Die Liste enthält 389.976 unterschiedliche Schreibweisen mit einem großen Anfangsbuchstaben und einfachen Kleinbuchstaben, einschließlich deutscher Umlaute und ß. Sie umfasst sechs bis 24 Zeichen je Eintrag. Familiennamen können mit gewöhnlichen Substantiven übereinstimmen. Ihre Aufnahme in die Schutzliste erfordert daher eine bewusste Auswahl. Die öffentliche Wortprobe enthält diese zusätzliche Liste nicht.

### Reproduktion der Daten

Die unveränderte Datei `data.noun` aus dem Paket `wordnet-base` 3.0-37 sowie die unten genannten Downloads müssen den Prüfsummen der [WordNet-Vorgabe](data/wordnet.lock.json) und der [Namensvorgabe](data/names.lock.json) entsprechen. Die Bezugsquellen werden aktualisiert. Einen neuen Stand getrennt bewerten.

- [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip) als `cities.zip` und [cities500](https://download.geonames.org/export/dump/cities500.zip) als `cities500.zip`. Aus der zweiten Quelle stammen Ortsvarianten in DE, AT, CH, LI und LU, darunter „Bad …“ und Zusätze wie „am …“ oder „bei …“. In GB, IE, US, CA, AU und NZ berücksichtigt der Generator Ortsformen mit ausgewählten Endungen. [Datenbeschreibung](https://download.geonames.org/export/dump/readme.txt)
- [Wikidata Names](https://names.toolforge.org/) mit [Familiennamen](https://names.toolforge.org/downloads/familynames.csv.gz) als `familynames.gz` und [Vornamen](https://names.toolforge.org/downloads/givennames.csv.gz) als `givennames.gz`. Der Index enthält nur Schreibweisen.

```bash
node tools/build-lexicon.js --check
node tools/build-lexicon.js "$DATEN/data.noun"
python3 -B tools/build-names.py "$DATEN"
node --test tests/independent-language.test.js tests/independent-regression.test.js
```

Die beiden Erzeuger überschreiben die generierten Dateien. Nur in einer eigenen Arbeitskopie ausführen. Für den normalen Build genügen die eingecheckten Daten. Die unabhängigen Prüfquellen sind kein Teil des Produktlexikons. [Messverfahren](audit/language/README.md)
