# Externer Sprachvergleich

[Ergebnisse und Grenzen vom 26. Dezember 2026](../../../../docs/evidence/2026-12-26-sprachpruefung.md) ·
[Messwerte](metrics.json) · [Positionen im PDF](observations.json)

Der Vergleich trennt die Auswahl der Daten, den unveränderten Sprachkern und die
Beobachtung echter Google-Docs-Umbrüche. Der normale Build und die automatischen
Tests brauchen keine Wörterbücher. Die Werkzeuge hier stellen keine Netzwerkanfragen.
Beispiele ab `spike/stufe-0` ausführen. Für Dokumenttests gelten die
[Sicherheitsregeln der privaten Testbereitstellung](../../TEST-ADDON.md).

## Eingaben und Herkunft

Die Rohdateien und die daraus erzeugten Einzelbeispiele bleiben außerhalb der
öffentlichen Quelltexte und des Add-ons. Die Prüfsummen in [sample.py](sample.py)
und [targets.py](targets.py) legen den Stand fest. Die Nutzungsbedingungen der
jeweiligen Daten gelten auch bei einer lokalen Neuauswertung.

| Lokale Datei in `$QUELLEN` | Quelle und Verwendung |
| --- | --- |
| `de.gz` | [Wiktionary-Mitwirkende](https://de.wiktionary.org/wiki/Wiktionary:Lizenzbestimmungen), Auszug mit Wiktextract von [Kaikki](https://kaikki.org/dewiktionary/rawdata.html), Datei [raw-wiktextract-data.jsonl.gz](https://kaikki.org/dewiktionary/raw-wiktextract-data.jsonl.gz) vom 18.12.2026. Nur Trennungen deutscher Einträge. Auswahl, Filter und Umwandlung in Positionen, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die Downloadadresse wird aktualisiert. |
| `files.zip` | [Grady Ward, Moby Hyphenation List](https://www.gutenberg.org/cache/epub/3204/pg3204-images.html), [Archiv](https://www.gutenberg.org/files/3204/files.zip), `mhyph.txt` mit Byte 165 als Trenner. Laut Autor gemeinfrei freigegeben. |
| `ngerman` | [igerman98](https://www.j3e.de/ispell/igerman98/dict/), Björn Jacke und Mitwirkende. Ubuntu-Paket `wngerman 20161207-12`, nur Wortschatzfilter. |
| `american-english-large`, `british-english-large` | [SCOWL](https://wordlist.aspell.net/scowl_v1-readme/), Kevin Atkinson und Mitwirkende. `wamerican-large` und `wbritish-large` in Version `2020.12.07-2`, nur Wortschatzfilter. |
| `LADECv1-2019.csv` | [Gagné, Spalding und Schmidtke, LADEC, 2019](https://doi.org/10.7939/r3-dyqx-9b36), [Datei](https://ualberta.scholaris.ca/bitstreams/61f74459-f332-4bbe-bf9f-92c97480f5c2/download). Auswahl und Wortteilgrenzen ausschließlich für die nichtkommerzielle Forschungsprüfung, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). |

Die drei Linux-Wortlisten befinden sich nach Entpacken der passenden Pakete unter
`usr/share/dict/`. Die Hinweise in `usr/share/doc/<Paket>/copyright` aufbewahren.
Die Namensnennung und Versionsgeschichte einzelner Wiktionary-Einträge ist über
`https://de.wiktionary.org/wiki/<Wortform>` erreichbar. Ein anderer Dateistand
erfordert eine neue Stichprobenversion. Die ursprüngliche Auswertung lässt sich
mit den sechs lokal gesicherten JSON-Dateien auch ohne die Rohdaten wiederholen.

## Nachrechnen

Benutzt wurden Node 26, Python 3, Poppler 24.02, Liberation Sans Regular
und FontTools 4.69.1. Die Schrift und FontTools werden nur zur Erzeugung der
Zielzeilen gebraucht. Die Hauptprüfung funktioniert ohne LADEC. Die Variablen
bezeichnen lokale Ordner. `$PROBE` ist der Ordner mit den sechs eingefrorenen
Dateien oder ein neuer leerer Ordner für die Erzeugung.

```bash
# Nur bei Neuerzeugung aus den passenden Rohdaten
python3 audit/language/sample.py "$QUELLEN" "$PROBE"
python3 -B audit/language/targets.py "$QUELLEN" "$PROBE"

# Einzelne Messungen und Abgleich mit den archivierten 15 Läufen
node audit/language/score.js "$PROBE" main
node audit/language/score.js "$PROBE" holdout
node audit/language/score.js "$PROBE" all
node audit/language/report.js "$PROBE" --check
node --test tests/language-audit.test.js

# Lokale Einzelansicht und zwei leere, unterschiedlich sortierte Bögen
node audit/language/review.js "$PROBE" "$NEUER_ORDNER"
```

`score.js` und `focus.js` prüfen die SHA-256-Werte der gezogenen Eingaben.
`report.js` kontrolliert auch die gespeicherten Zeilen- und Zeichenpositionen.
Ein anderer Sprachkern kann bewusst zu einem Abbruch führen. Neue
Läufe getrennt speichern. Der kombinierte Bericht ist an den getesteten Build
gebunden. Die gespeicherten Stellen belegen die Messung dieses Stands. Für einen
neuen Build müssen die Live-Läufe erneut stattfinden.

### Auswahl und Zählung

- Nur 6 bis 22 Buchstaben. Pro Variante und Hauptstichprobe genau einmal je
  kleingeschriebener Wortform. Uneindeutige Zerlegungen sind ausgeschlossen.
  Aus `data/quality.json`, `fixtures/english.txt` und `fixtures/control-de.txt`
  bekannte Formen sind gesperrt. Das betrifft Einzelwörter, keine Wortfamilien.
- `sample.py` greift auf keine Muster zu. SHA-256 mit dem festen Startwert
  `Hyphenwise-independent-v1`, Gruppe und Wort legt die Reihenfolge fest.
  Pro Gruppe werden die ersten n Formen gewählt. Jede fünfte gehört zur
  Schlussprüfung. Die Reihenfolge für die Übertragung wird separat gemischt.
  Die Gruppen sind disjunkt und nach den im Skript angegebenen Regeln klassifiziert.
  Die englische Gruppe `compound` beruht auf zwei eigenständig bekannten Teilen.
- `score.js` benutzt denselben Aufruf wie der Absatzplaner und keine persönliche
  Schutzliste. Gewertet werden Positionen innerhalb der Randminima links/rechts
  2/2 für Deutsch und 2/3 für Englisch. Keine Division durch null.
  `report.js` zieht im geschichteten Bootstrap jeweils gleich viele Wörter pro
  Gruppe neu. Fester Startwert `0x48595731`, 5.000 Wiederholungen, Quantile 2,5 und 97,5 %.
- `targets.py` wählt deutsche Stellen mit mindestens drei Buchstaben links
  und rechts. Bei Gleichstand gewinnt die frühere Fuge. Englische Zielwörter sind
  aus beiden Hauptlisten ausgeschlossen. Erforderlich sind u. a. `nparses=1`,
  `correctParse=yes`, `ratingcmp≥50`, die unveränderte Zusammensetzung beider
  Wortteile, mindestens drei Buchstaben je Teil und ein Eintrag im betreffenden
  Lexikonprojekt (`inELP` oder `inBLP`). Die Zuordnung zu den Projekten stammt
  aus [LADEC](https://doi.org/10.7939/r3-dyqx-9b36).

## Wiederholung im privaten Add-on

Mit dem funktionierenden privaten Build in getrennten synthetischen
Arbeitskopien arbeiten. Vor jeder Änderung Identität der Kopie und Revision
prüfen. Die folgenden Befehle erzeugen nur Eingabetext oder vergleichen
lokale Dateien. Die Seitenleiste führt Vorprüfung, Setzen und Rücknahme aus.

```bash
node audit/language/score.js "$PROBE" all --text
node audit/language/focus.js "$PROBE" en-GB a > "$NEUER_ORDNER/erste.txt"
node audit/language/focus.js "$PROBE" en-GB b > "$NEUER_ORDNER/zweite.txt"
```

`--text` schreibt für jede Sprache die **vollständigen** 60 Absätze inklusive
Schlussstichprobe. Die Trennangaben bleiben lokal. Für die Blocktests im ersten
Fließtextabschnitt A4, 72 pt Ränder, Arial 11 pt und Blocksatz verwenden.
Die ursprünglichen Kontrollabsätze nach der Probe erhalten. Die Werkzeuge
erwarten ein weiteres Absatzelement hinter der Probe. Die Absätze sind ab null
nummeriert.

| Reihe | Modus | Einzug rechts |
| --- | --- | --- |
| `wide` | Ausgewogen | 160 pt |
| `narrow` | Ausgewogen | 232 pt mit den unten aufgeführten Ausnahmen |
| `compact` | Kompakt | dieselbe Anordnung wie `narrow` |
| `a` und `b` | Kompakt | je 600 linksbündige Zielzeilen, 285,27559 pt Einzug für 166 pt Satzbreite |

Die zweite Anordnung korrigiert im Vorabgleich festgestellte Breitenkonflikte.
Sie hält die Wortreihenfolge und die sprachlichen Erwartungen fest.

- de-DE mit 200 pt bei 5, 6, 14, 19, 42, 54 und 180 pt bei 9, 57.
- en-US mit 200 pt bei 20, 23, 30, 32, 39, 40, 55, 58.
- en-GB mit 200 pt bei 0, 14, 16, 35, 37, 48, 51, 54.

Jeweils vollständige Docs-API-Antwort und PDF vor dem Setzen, nach dessen
Bestätigung sowie nach Rücknahme mit identischem Dateistamm sichern.
Die drei Dateistämme in den Beispielen sind `vor`, `gesetzt` und `zurueck`.
Nur in einem zugriffsbeschränkten temporären Ordner speichern. Die PDF-Prüfsumme
der Seitenleiste mit dem zweiten Export vergleichen. Zielreihen haben dieselben
Anforderungen. Beispiel für `en-GB`, die Präfixe je Lauf ersetzen.

```bash
node audit/roundtrip.js vor.json gesetzt.json zurueck.json vor.pdf gesetzt.pdf zurueck.pdf
node audit/language/live.js "$PROBE" en-GB balanced vor gesetzt zurueck breit.json
node audit/language/focus.js "$PROBE" en-GB a vor gesetzt zurueck ziele-a.json
```

`live.js` rekonstruiert den Vorabplan, ordnet jede eigene Docs-Markierung nach
Abzug vorheriger Einfügungen dem richtigen Wort zu und kontrolliert die Brüche
am echten PDF. `pdftotext -layout` vergleicht die Wortfragmente separat. Die
Messung stoppt bei falschem Text, unplanmäßigen Strichen oder falscher Rücknahme.
Das optionale letzte Argument schreibt Paare aus nullbasiertem Wortindex und
Zeichenanzahl vor dem Strich. Nach Vergleich mit den Seitenleistenwerten wurden
nur diese Paare, Statusangaben, Laufzeiten und Zähler in `observations.json` erfasst.
`verified` umfasst den Kontrolltext. `hits` erfasst ausschließlich die Stichprobe.
`skipped` nennt ausgelassene Absätze innerhalb der Probe. Die PDF- und
Dokumentdateien gehören weder in den Ergebnisordner noch in Git.

## Sprachkundige Nachprüfung

Die erzeugten TSV-Dateien sind unbewertet. Vor einem Durchgang dieselben
eindeutigen Beispielsätze für beide Bögen ergänzen. Leser A und B getrennt
arbeiten lassen. Die HTML-Ansicht und die Positionsdaten bleiben bis zum Abschluss
verdeckt. Die Bewertung sollte zulässige Positionen, bevorzugte Positionen,
irreführende Trennungen, gänzlich geschützte Formen und ungeklärte Fälle
unterscheiden. Varianten der Wortbedeutung brauchen unterschiedliche Sätze.
Die Übereinstimmung vor einer gemeinsamen Besprechung messen und verbleibende Streitfälle
mit Belegen entscheiden. Personen, deren Muttersprache zur jeweiligen Variante
passt, sollten auch zufällige Kontrollfälle ohne Quellenkonflikt sehen.

## Neue Probe zu Wortfugen und Namen

[Live-Ergebnisse](../../../../docs/evidence/2026-12-26-wortfugen.md) ·
[Vergleich mit der älteren Stichprobe](regression.md)

Die Rohquellen entsprechen der Tabelle oben. Die neue Auswahl schließt zusätzlich alle früheren Listen aus. Das Skript filtert Wortformen, gleicht die Quellen ab und ordnet die Kandidaten nach einem vorgegebenen Hash. Die Auswertung nutzt unabhängig davon feste Prüfsummen für die drei vollständigen Eingabedateien. Die Namengruppe besteht aus je 200 Orts- und Personennamen, die übrigen Gruppen aus je 400 Komposita und Kontrollen. Im englischen Test stehen 200 Kontrollen mit großem Anfangsbuchstaben. Die britischen und amerikanischen Namen und Kontrollen überschneiden sich vollständig.

```bash
mkdir -p "$NEU/positionen"
python3 -B audit/language/fresh.py "$QUELLEN" "$PROBE" "$NEU/stichprobe"
node audit/language/fresh.js "$NEU/stichprobe" de-DE compact
node audit/language/fresh.js "$NEU/stichprobe" en-US --text > "$NEU/zeilen.txt"
node audit/language/fresh.js "$NEU/stichprobe" en-US balanced "$VOR" "$GESETZT" "$DANACH" "$NEU/positionen/us-bal-facts.json"
node audit/language/fresh-report.js "$NEU" --check
```

Die drei Dateistämme stehen jeweils für die geprüfte Docs-JSON und PDF-Datei vor, während und nach dem Lauf. Für jeden Lauf benötigt die Prüfung eine eigene, private Arbeitskopie oder einen exakt wiederhergestellten Ausgangsstand. In der Testkopie wurden vor dem ersten normalen deutschen Absatz nach der Überschrift 1.200 Absätze mit Arial 11 pt, 285,27559 pt rechtem Einzug und einem Zeilenplatz von etwa 166 pt eingefügt. Die Zeilen haben einen künstlichen Vorspann und enden mit „ ok.“. Ein exakter Fund am Übergang ist ein Treffer. „adjacent“ liegt ein Zeichen daneben. Andere Stellen werden separat gezählt. „whole“ bedeutet, dass das Wort ganz blieb.

`--check` erwartet neun lokale Positionsdateien unter `positionen/` mit den Schlüsseln de, us, uk und base, set, bal. Der frühere Lauf wurde vor der Änderung mit der damaligen Engine ausgewertet. Die früheren Angebote werden über die damals festgehaltenen [Positionsprüfsummen](rc1-proposals.json) geprüft. Das gilt auch für die drei Zusatzläufe mit Namensliste. Der aktuelle Sprachkern hat eine eigene Prüfung. Die Zeiten im Bericht sind manuell aus den jeweiligen Add-on-Berichten übernommen. Die eingecheckten Summen enthalten weder Dokumentkennungen noch einzelne Wörter. Die Rohquellen und die lokalen Prüfunterlagen gehören nicht ins Release.

## Zusätzliche Namensprüfung

Für die drei weiteren Durchläufe wurden alle Hinweise in der Vorschau freiwillig übernommen. Die geprüfte Liste enthält 389.976 Schreibweisen. Das Werkzeug rekonstruiert zunächst den ausgewogenen Plan. Danach bestimmt es mögliche Treffer aus den Wörtern mit geplanten Trennungen und prüft einen zweiten Plan mit diesen Wörtern auf der Schutzliste. Die Wortklassen werden nur zur Auswertung verwendet.

```bash
node audit/language/fresh.js "$NEU/stichprobe" de-DE reviewed "$VOR" "$GESETZT" "$DANACH" "$NEU/positionen/de-review-facts.json"
node audit/language/review-report.js "$NEU" --check
```

Der zweite Befehl erwartet die Paare für alle drei Sprachvarianten sowie die früheren Dateien zum ausgewogenen Profil. Er prüft die Stichproben, die unveränderten Trennstellen aller übrigen Wörter, die Summen und die gespeicherten Positionsprüfsummen. Die Zeitwerte stammen aus dem Testbericht der Seitenleiste und sind nicht aus den Wortpositionen ableitbar. Die [Ergebnisse](../../../../docs/evidence/2026-12-26-wortfugen.md) unterscheiden Kontextschutz, freiwillige Prüfung und reguläre Wörter.

## Getrennte Beurteilung der 3.600 neuen Fälle

Das [Werkzeug für die Blindprüfung](blind.js) erzeugt aus den drei lokalen Dateien je einen Bogen für zwei Personen und jede Sprachvariante. Die Reihenfolge ist unterschiedlich. Die Liste zeigt das echte Präfix des Testfalls ohne Füllzeichen. Wortklasse, Trennvorschläge und Wörterbuchantworten sind verborgen. Die Unterlagen unterliegen den Bedingungen der Prüfquellen. Keine Rohdaten in ein Release oder die Versionsverwaltung übernehmen.

```bash
node audit/language/blind.js "$NEU/stichprobe" --prepare "$NEU/Blindpruefung"
node audit/language/blind.js "$NEU/stichprobe" --compare "$NEU/Blindpruefung" de-DE
```

Der zweite Befehl setzt zwei vollständig und unabhängig ausgefüllte Bögen derselben Sprache voraus. Für die anderen Varianten `en-US` und `en-GB` einsetzen. Abgabe als UTF-8-TSV, Reihenfolge beliebig, Spalten unverändert. Keine Zeilenumbrüche oder Tabulatoren in den Feldern.

- **Verdict** erwartet `split` für trennbar, `keep` für den vollständigen Schutz des Wortes oder `unsure` für fehlenden Kontext oder unklare Regeln.
- **Allowed** enthält nur bei `split` das ausgeschriebene Wort mit allen erlaubten Stellen, etwa `Mu-si-ker`. Großschreibung und sämtliche Buchstaben bleiben erhalten.
- **Preferred** enthält optional eine Teilmenge in derselben Schreibweise, etwa `Mu-siker`. **Notes** bleibt für Quellen oder Begründungen frei.
- Die Ausgabe enthält die Übereinstimmung der drei Urteile und Cohens ungewichtetes Kappa. Bei nur einer gemeinsam verwendeten Klasse ist der Nenner null. Die Auswertung gibt dann `null` zurück. Die Positionsvergleiche beschränken sich auf Fälle, bei denen beide `split` gewählt haben. `samePreferred` zählt nur ausgefüllte Übereinstimmungen. `review` nennt anonyme Kennungen mit offenen oder verschiedenen Antworten. Freitext wird nicht ausgewertet. Das Werkzeug kann die Unabhängigkeit der Personen nicht feststellen.

## Historische britische Druckausgaben

[Ergebnisse und Einschränkungen](../../../../docs/evidence/2026-12-26-britischer-druck.md) · [Datenquellen](uk-print-inputs.json) · [Sollwerte](uk-print-results.json)

Für die freiwillige lokale Gegenprobe die 21 öffentlich zugänglichen PDF-Dateien aus der Quellenliste unter ihrem ursprünglichen Dateinamen in einem eigenen Ordner bereithalten. Zusätzlich werden die oben beschriebene britische Wortliste und das Moby-Archiv in `$QUELLEN`, die sechs ersten JSON-Dateien sowie die drei neuen Eingaben benötigt. Die Messung wurde mit Poppler 24.02.0 unter Linux durchgeführt. Andere Versionen können die Textblöcke anders ordnen und die Prüfung abbrechen. Die Ausgabe enthält nur Zähler und die Prüfsumme über Positionen und Fundorte. Die PDF-Dateien und Einzelfundstellen bleiben außerhalb der Veröffentlichung.

```bash
python3 -B audit/language/uk_print.py "$DRUCK" "$QUELLEN" "$PROBE" "$NEU/stichprobe" --check
```

`$PROBE` zeigt direkt auf den Ordner mit den früheren JSON-Dateien einschließlich der drei Dateien mit der Endung `-targets.json`. Das Programm liest und prüft alle Eingaben lokal. Bei geänderten Trennregeln den Vergleich ohne `--check` starten und die Unterschiede mit einer unabhängigen Kontrollgruppe prüfen. Frühere Messungen für Nachprüfungen erhalten. Die synthetischen Tests für diese Auswertung laufen auch ohne PDF-Archiv mit `python3 -B audit/language/test_uk_print.py`.

## Namen und mehrdeutige Wörter in RC2

Für einen identischen Nachbau der vier historischen Messungen einschließlich der beiden Befehle mit `name-live.js` den Quellstand von RC2 verwenden. RC3 schützt wiederkehrende Schreibweisen anders. Der Befehl `name-report.js --check` prüft die isolierten Wörter jeweils gegen den Stand des ausgeführten Pakets.

[Messbericht](../../../../docs/evidence/2026-12-27-namen.md) · [Vier echte Läufe](name-runs.json) · [Wortprüfung RC2](name-rc2.json)

Die Stichprobe setzt die oben erläuterten lokalen Quellen und die früheren Auswahldateien voraus. `$NAMEN` ist ein neuer Ordner außerhalb des Quellbaums. Der Generator prüft die Quellstände und schließt die bisherigen Prüfwortlisten aus. Auf beiden englischen Paketen wird dieselbe Liste ausgewertet. Für die britische Schreibweise ist das keine gesonderte britische Referenz.

```bash
python3 -B audit/language/name_sample.py "$QUELLEN" "$PROBE" "$NEU/stichprobe" "$NAMEN"
node audit/language/name-report.js "$NAMEN" --check
mkdir -m 700 "$NAMEN/zeilen"
python3 -B audit/language/name_lines.py "$NAMEN" "$NAMEN/zeilen"
```

[RC1](name-rc1.json) und [RC2](name-rc2.json) verwenden die gleichen Wortformen. Der Vergleich mit RC1 entstand mit den Sprachmodulen des archivierten RC1-Pakets. `name-report.js` exportiert dazu `summarize(dir, core, languages)`. Das Programm prüft zunächst das Einzelwort und dann ein vorgegebenes Beispiel für die jeweilige Gruppe. `markedName` zählt den expliziten Namenstreffer, `offered` ein vorhandenes Angebot und `inContext` ein Angebot nach dem Präfix. Das [frühere Vergleichsergebnis](regression-rc1.json) der großen Wortprüfung bleibt erhalten.

Für die Echtprüfung wurde je Zeile der vierte Wert der erzeugten Zeile, das Wort und „ ok.“ in derselben Formatierung wie in der vorangehenden Probe eingesetzt. Die 90 Familiennamen erscheinen zweimal, mit und ohne Initiale. Die drei Dateistämme bezeichnen wieder private JSON- und PDF-Paare. Für die zweite deutsche Messung unter „Geplante Trennungen ansehen“ die Familiennamenprüfung starten, alle Vorschläge schützen und die Vorprüfung wiederholen. Die Beispielbefehle setzen bereits gesicherte Eingabe-, Ergebnis- und Rücknahmestände aus dem passenden Lauf voraus. Für die englischen Varianten den Sprachcode austauschen.

```bash
node audit/language/name-live.js "$NAMEN/zeilen" de-DE "$VOR" "$GESETZT" "$DANACH" --check
node audit/language/name-live.js "$NAMEN/zeilen" de-DE "$VOR" "$MIT_LISTE" "$DANACH_LISTE" review --check
```

Die Prüfung rekonstruiert den Plan aus dem tatsächlichen Eingangs-PDF. Sie prüft die Positionen über markierte Bereiche, das PDF und zusätzlich die sichtbaren Fragmente mit Poppler. Die Summen enthalten die Testzeilen und getrennt davon den Gesamtumfang der jeweiligen Datei. Bei der Auswahl für die Zusatzliste berücksichtigt die Rekonstruktion ausschließlich Wörter aus den Probezeilen. Neue unabhängige Messungen ohne `--check` ausführen und gesondert beurteilen. Dokumente, Positionen, Rohlisten und Kontodaten verbleiben außerhalb der Pakete.

## Unbekannte Namen und britische Druckstellen in RC3

[Messbericht](../../../../docs/evidence/2026-12-27-kontext-uk.md) · [Docs-Ergebnisse](context-runs.json) · [Neue Wortprüfung](name-current.json) · [Frühere Wortprüfung](name-rc2.json) · [Vergleich RC2](regression-rc2.json) · [Vergleich RC3](regression.json)

Die folgenden Befehle laufen in `spike/stufe-0`. Die synthetischen Kontrollen brauchen nur Node. Sie enthalten zwei vor der jeweiligen Fehleranalyse festgelegte Sätze und einen Test des Satzplaners. Die erste Gegenprobe wurde durch die zweite um Fälle ergänzt, in denen eine Höflichkeitsform, ein Titel, eine Überschrift oder eine Quellenangabe auch bei einem gewöhnlichen Wort stehen kann.

```bash
node audit/language/independent-rc3.js --check
node audit/language/independent-followup.js
node audit/language/independent-uk-layout.js
node --test tests/context-*.test.js
```

Für den Versionsvergleich bezeichnet `$RC2` das vertrauenswürdige entpackte Verzeichnis `spike/stufe-0` aus dem früheren Quellarchiv. Die Programme laden JavaScript aus diesem Verzeichnis. Die Eingangsstände von Moby und SCOWL sowie die früheren Stichproben sind oben beschrieben. Die [22 PDF-Quellen](uk-modern-sources.json) liegen zusammen mit `files.zip` und `british-english-large` unter `$QUELLEN`, jede PDF-Datei unter der letzten Zahl ihrer URL ohne Endung. `$DRUCKNEU` und `$ZEILEN` bezeichnen noch nicht angelegte lokale Verzeichnisse. `$NAMEN` enthält direkt `de.json` und `en.json` aus der Namensstichprobe. Für die PDF-Auswertung wird Poppler benötigt, für die Satzbreiten zusätzlich FontTools und Liberation Sans Regular. Die vollständigen Fremdtexte und erzeugten Beispielzeilen bleiben lokal.

```bash
node audit/language/independent-rc3.js "$RC2" --baseline
node audit/language/independent-followup.js "$RC2" --baseline
python3 -B audit/language/uk_modern.py "$QUELLEN" "$PROBE" "$NEU/stichprobe" "$NAMEN" "$DRUCKNEU" --check
node audit/language/modern-report.js "$DRUCKNEU" "$RC2" "$QUELLEN" --check
mkdir -m 700 "$ZEILEN"
python3 -B audit/language/context_lines.py "$NAMEN" "$DRUCKNEU" "$ZEILEN"
```

Die [Prüfsummen](uk-modern-lock.json) beziehen sich auf die getrennten Wort-Stellen-Paare und die zugehörigen Fundorte. `dev.json` enthält Belege von 2022 bis 2024. Jede dieser Wortformen entfällt vollständig aus `test.json` für 2025 und 2026. Die Auswertung zählt unterschiedliche Stellen. Ein abweichendes zusätzliches Angebot ist damit noch kein nachgewiesener Fehler. [Ergebnisse](uk-modern-results.json)

### Geschützte lokale Nachprüfung der Docs-Läufe

Jede erzeugte Zeile hat die Felder Wort, Gruppe, Zielposition und Präfix. Die Docs-Zeile besteht aus Präfix, Wort und ` ok.`. Die ersten 400 Zeilen kamen bereits im ersten Testlauf vor. Die folgenden zwölf bilden sechs neue Paare. Einzug am Ende 285,27559 pt bei A4 und 72 pt Rändern, Ausrichtung am Zeilenanfang, 11 pt Arial. Im Add-on das ausgewogene Profil wählen. Beide englischen Varianten erhalten dieselbe Liste. Die normale Vorprüfung und der zusätzliche Schutz von Großanfängen werden jeweils mit Setzen und Rücknahme vollständig durchlaufen. Nie eine nicht bestätigte Änderung wiederholen.

`$VOR`, `$GESETZT` und `$DANACH` sind die lokalen Pfade zu den jeweiligen Docs- und PDF-Exporten ohne Dateiendung. Für die zweite Runde eigene Dateien und zusätzlich `--capitals` verwenden. Der Schalter `--check` verlangt dieselben Prüfsummen und Resultate wie die sechs dokumentierten Läufe. Für unabhängige Wiederholungen mit anderem umgebenden Text ohne diesen Schalter auswerten. Das Programm enthält keine Schreibzugriffe auf Dokumente. Die privaten Exporte sind kein Bestandteil der Quellveröffentlichung.

```bash
node audit/language/context-live.js "$ZEILEN" "$RC2" en-GB "$VOR" "$GESETZT" "$DANACH" --check
node audit/language/context-live.js "$ZEILEN" "$RC2" en-GB "$VOR" "$GESETZT_SCHUTZ" "$DANACH_SCHUTZ" --capitals --check
```
