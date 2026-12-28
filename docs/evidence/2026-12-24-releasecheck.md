# Releaseprüfung vom 24. Dezember 2026

[Entscheidung und priorisierte Aufgaben](../RELEASE.md) · [Frühere Versuche](2026-12-06-stufe-0.md)

Geprüft wurde die lokale Arbeitskopie einschließlich der bereits begonnenen Änderungen.
Die folgenden Messungen, das Lesen der vorhandenen Testdokumente und der Vergleich der öffentlichen
Einträge erforderten keine Änderung an einem Google-Dokument, einer Berechtigung oder einem Deployment.

## Stand und Wiederholung

Auf [GitHub](https://github.com/MarvinElling/Hyphenwise) war `main` bei `d6a0b28`, ohne
[veröffentlichtes Release](https://github.com/MarvinElling/Hyphenwise/releases).
Ein getrennt entpackter Stand dieses Commits bestand 14 Tests und erzeugte Build `61568483`.
Die lokale Fassung bestand 33 Tests und erzeugte Build `9a9c5497` mit einer 341 KiB großen
Seitenleiste. Darin enthalten sind neuere Layoutregeln, Ligaturen und Tests, die ein frischer
Checkout von `main` allein noch nicht hat. Die folgenden Befehle setzen genau diese neuere
Fassung einschließlich `runs/testdoc3` voraus.

Vom Projektverzeichnis aus, getestet mit Node 26.12.1. Der letzte Befehl im ersten Block schreibt
die generierten Dateien nach `addon/dist`. Die Diagnoseprogramme nehmen keine Verbindung zu Google auf.

```bash
cd spike/stufe-0
node --test tests/*.test.js
ABSAETZE=2500 STARTWERT=24 node --test tests/random.test.js
node audit/layout.js runs/testdoc3 runs/testdoc2
node audit/safety.js
node tools/build-addon.js
```

Der zusätzliche Zufallslauf bestand mit 1.958 von 2.500 geprüften Absätzen und 7.186 Trennungen.
Der Test lässt bestimmte Fälle mit zu breiten Wörtern aus. Er benutzt eine simulierte Schrift und
einen separaten Umbruch. Er prüft die Platzierung. Die erlaubten Trennstellen kommen aus demselben Kern.

Optional mit `luatex` im Suchpfad, hier Version 1.17.0, TeX Live 2023. Der Test erzeugt und entfernt
seine eigene temporäre Arbeitskopie. Er benötigt keine eingerichtete LaTeX-Distribution.

```bash
node audit/tex.js
```

## PDF und Satzqualität

Das neue [Messprogramm](../../spike/stufe-0/audit/layout.js) verwendet die vorhandenen
Dokumentstände, die Einfügepositionen und den PDF-Leser. Es rekonstruiert den Text nach den
Einfügungen und vergleicht ihn mit dem gespeicherten gesetzten Text. Dann ordnet es die Zeilen
beider Exporte zu. Der Planer entscheidet dabei nicht noch einmal, wo ein Strich hingehört.
Der PDF-Leser und die Absatzzuordnung sind dieselben wie im Projekt.

| Größe | Testdokument 2 | Testdokument 3 |
| --- | ---: | ---: |
| Seiten vor → nach | 24 → 23 | 25 → 24 |
| Ausgewertete Absätze | 65 | 65 |
| Zeilen in diesen Absätzen vor → nach | 836 → 789 | 848 → 798 |
| Untersuchte Blocksatzzeilen vor → nach | 492 → 461 | 499 → 466 |
| Leerzeichen über doppelter Breite vor | 1.861 / 3.222 | 1.815 / 3.233 |
| Leerzeichen über doppelter Breite nach | 225 / 3.506 | 215 / 3.501 |
| 95. Perzentil der relativen Breite vor → nach | 8,36 → 2,23 | 8,75 → 2,09 |
| Neue Striche exakt am Zeilenende | 415 / 415 | 410 / 410 |
| Folgen von 1 / 2 / 3 / 4 / 5 / 6 solchen Strichen | 103 / 54 / 33 / 14 / 5 / 4 | 100 / 52 / 31 / 16 / 5 / 4 |
| Neue Striche unmittelbar vor einem Seitenwechsel | 12 | 7 |

- Gemessen wird bei einfachen Leerzeichen zwischen Wörtern im Blocksatz die Distanz vom Anfang
  des Leerzeichens zum nächsten Zeichen, geteilt durch die nominelle Breite laut PDF-Schrift und
  Schriftgröße. Die letzte Absatzzeile, Schriftwechsel zum Folgezeichen und mehrfache Leerzeichen
  sind ausgenommen. Die Grenze „doppelt“ ist ein anschaulicher Messwert, keine typografische Norm.
  Nach dem Umbruch liegen andere Wörter am Zeilenende. Deshalb ändert sich die Zahl der Zwischenräume.
- Gezählt werden maximale Folgen neu eingefügter Trennstriche pro Absatz, auch über Seitenwechsel.
  Schon vorhandene Bindestriche zählen nicht mit. In Dokument 3 ergeben sich 31 + 16 + 5 + 4 = 56
  Folgen mit mindestens drei Strichen. Diese Messung sagt nichts über die sprachliche Zulässigkeit.
- Die Dokumente 2 und 3 enthalten denselben künstlichen Text mit teilweise anderen Schriften.
  Sie sind keine unabhängigen Sprachstichproben. Dokument 2 zeigt einen älteren Planungsstand.
  Dokument 3 wurde bereits mit eingefügten Strichen als DOCX hochgeladen. Die Gegenprobe hat
  keine der 410 Einfügungen über Apps Script ausgeführt.
- Die Bilder im [Releasebericht](../RELEASE.md) zeigen denselben Absatz auf Seite 2 der gespeicherten
  [Ausgangsdatei](../../spike/stufe-0/runs/testdoc3/export-1.pdf) und der
  [gesetzten Fassung](../../spike/stufe-0/runs/testdoc3/export-2.pdf) bei gleicher Skalierung.

**Erneuter Drive-Export.** Beide vorhandenen Google-Docs-Fassungen von Testdokument 3 wurden
erneut als PDF gelesen. `pdftotext -layout` lieferte pro Fassung denselben Text samt Umbrüchen
wie die gespeicherte Datei. Die Sichtprüfung auf Seite 2 und der Lauf von `rest/flow-run.js` in
einem separaten Verzeichnis mit dem gespeicherten Dokumentstand ergaben dasselbe Bild und dieselben
410 Einfügepositionen. Die frischen PDFs lieferten auch in `audit/layout.js` dieselben Kennzahlen.
Das belegt Reproduzierbarkeit für diese zwei Exporte. Das Verhalten von
[Document.getAs](https://developers.google.com/apps-script/reference/document/document#getAs(String))
direkt nach Änderungen bleibt offen.

**Warum eine reine Lösung mit weichen Trennstrichen noch scheitert.** Auch für
[Test 4](../../spike/stufe-0/fixtures/docs-test4.pdf) gab es einen neuen Export. Der PDF-Erzeuger
wechselte von Skia m161 zu m162. Der Layout-Text blieb identisch. Im neuen PDF enden in Absatz A
sechs Zeilen in Arial und in Absatz B fünf Zeilen in Times New Roman an einem weichen Trennstrich
(U+00AD). Auf der gerenderten Seite ist an keiner dieser elf Stellen ein Strich zu sehen. Die
Kontrolle mit echten Bindestrichen in Absatz C zeigt sie deutlich. Diese Prüfung betrifft den
Drive-Export dieses Beispiels. Sie trifft keine Aussage über alle Editoransichten.
Den [Vergleich](2026-12-06-google-docs-tests.md) bei Änderungen des PDF-Erzeugers wiederholen.

**Was 100 % bedeuten.** Der [Bericht](../../spike/stufe-0/runs/testdoc3/report.json) zählt
409 von 409 Trennungen nach der je Absatz gedeckelten internen Vergleichsregel. Die absolute Zahl ist
410. Von 1.118 PDF-Zeilen wurden 1.020 zugeordnet, 158 wegen zusätzlicher Absatzelemente und 14 als
Überschriften ausgelassen. 848 Zeilen entsprechen rund 75,85 % aller Ausgangszeilen.
Die [Hochrechnung in flow.js](../../spike/stufe-0/addon/flow.js#L291-L309) rechnet
ausgelassene und nicht zugeordnete Zeilen nicht voll ein. Im Produkt sollten überprüfte Zeilen,
übersprungene Bereiche, gesetzte und zurückgenommene Striche einzeln sichtbar sein.

## Trennkern und Sprachen

**Deutsch.** Die Datei `hyph-de-1996.tex` wurde im temporären Verzeichnis mit dem vorhandenen
Werkzeug neu gepackt. Das Ergebnis war bytegleich mit `src/patterns-de-1996.js`. Die festgehaltene
[Quelldatei](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex)
enthält den Musterstand 2024-02-28. Der letzte bei GitHub ermittelte Commit für diesen Pfad stimmt
mit dem im Projekt angegebenen überein. Das Bauwerkzeug berechnet einen Hash, gleicht ihn aber
nicht selbst mit einem unabhängigen Sollwert ab.

[Der Referenztest](../../spike/stufe-0/audit/tex.js) gibt die mitgelieferte `.pat.txt` an
[LuaTeX](../../spike/stufe-0/audit/reference.lua) und die generierte Musterdatei an den JS-Kern.
Beide haben zwei Zeichen Mindestabstand je Rand. Neben 200 unterschiedlichen kleingeschriebenen
Wörtern ab sechs Buchstaben aus dem Haupttext von Testdokument 3 prüft er die Kombinationen
der ersten 100 mit den letzten 100 alphabetisch sortierten Formen. Alle 79.696 Positionen
in diesen 10.200 Eingaben stimmen überein. Das belegt die Anwendung dieser Muster auf dieser
Stichprobe, einschließlich absichtlich künstlicher Zeichenfolgen. Beide Systeme können dieselbe
sprachlich ungünstige Stelle erlauben. Die Satzqualität und der Wortfilter sind getrennt zu prüfen.

**Englisch.** Beide Originaldateien vom identischen Quellcommit wurden außerhalb des Projektbaums
geprüft. [US-Englisch](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex)
hat 4.938 Muster und 14 Ausnahmen,
[britisches Englisch](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-gb.tex)
8.527 Muster und 8 Ausnahmen. Links gelten zwei, rechts drei Buchstaben als Minimum.
[build-patterns.js](../../spike/stufe-0/tools/build-patterns.js#L24) bricht bei beiden ab.
Es schreibt zudem deutsche Metadaten und einen festen deutschen Dateinamen. Es ist kein allgemeiner
Importeur.

In einer isolierten Probe erhielt der Kern ausschließlich die Muster, mit Abständen 2 und 3
und ohne Mindestwortlänge. Die Einträge der Ausnahmeliste wichen dann in 10 von 14 US-Fällen
und 8 von 8 britischen Fällen von der rohen Ausgabe ab. Bei `project` verbietet die amerikanische
Liste den Umbruch, die Muster allein liefern `pro-ject`. Für `university` verlangt die britische
Liste `uni-ver-sity`, die Muster allein ergeben `uni-versity`. Die Ausnahmelisten sind eine
gezielte Auswahl schwieriger Wörter. Diese Anteile sind keine Fehlerquoten für englische Texte.

**Weitere lokal bestätigte Grenzen.** Mit deutschen Mustern entstehen `lear-ning` und
`da-ta-ba-se`, mit den englischen Mustern dagegen `learn-ing` und `data-base`. Auch `Überwachung` und seine
kanonisch gleichwertige Form mit getrenntem U und Kombinationszeichen werden unterschiedlich
behandelt. Beispiele und Schutzregeln gehören in Tests für gemischte Sprachen, Unicode und
Fachwörter. Im früheren Versuch führte eine lokal fehlende Schrift bei Georgia zu Abweichungen
zwischen Bildschirm und PDF. Eine erfolgreiche PDF-Prüfung ist keine Garantie für jede Editoransicht.

## Fehlerproben

[Das Diagnoseprogramm](../../spike/stufe-0/audit/safety.js) führt den vorhandenen Servercode mit
einem kleinen Modell aus. Für den Ablauf der Seitenleiste verwendet es zusätzlich den vorhandenen
Dateiserver. Es zeigt das Verhalten unter absichtlich hergestellten Bedingungen. Es misst keine
Auftretenswahrscheinlichkeit in Google Docs. Ein erfolgreicher Programmlauf bedeutet, dass die
Beobachtungen vorliegen. Die folgenden Ergebnisse sind offene Fehler.

| Eingabe oder Störung | Lokales Ergebnis | Korrektur und Abnahmetest |
| --- | --- | --- |
| [Markieren schlägt nach erfolgreichem Einfügen fehl](../../spike/stufe-0/addon/Code.gs#L112-L139) | Aus `Arzneimittel` wird `Arz-neimittel`. Der Fehler zählt als fehlgeschlagener Absatz, aber Entfernen findet kein Zeichen. | Eine unveränderte Quelle garantieren. Bei direkter Änderung Einfügung und Markierung atomar schreiben oder bei Unsicherheit die Ausgabe sperren und den Status erhalten. |
| [Ein fremder Bereich namens hyphenwise](../../spike/stufe-0/addon/Code.gs#L148-L186) liegt auf dem Bindestrich von `E-Mail`. | `EMail` | Nur eindeutig dem eigenen Lauf und Tab zugeordnete IDs verarbeiten. Fremde Bereiche samt Zeichen unverändert lassen. |
| Zwei solche Bereiche liegen am selben Zeichen. | `Eail`. Die zweite Löschung trifft bereits den nächsten Buchstaben. | Doppelte und überlappende Ziele vor jeder Löschung erkennen, mit Fehler abbrechen und unmittelbar vor einer zulässigen Löschung erneut prüfen. |
| [Bestandsprüfung meldet null Markierungen](../../spike/stufe-0/addon/flow.js#L281-L309) trotz 410 bestätigter Striche im PDF. | `ok: true` | Erfolg nur bei vollständiger, eindeutiger Zuordnung aller erwarteten Zeichen. Anzahl allein genügt nicht. Fehlende, mehrfache und verschobene IDs testen. |
| Simulierter Lesefehler mit einem Textfragment in der Fehlermeldung. | Das Fragment steht im kopierbaren Bericht. | Nur feste Meldungen und freigegebene Zahlen ausgeben. Auch Fehlerpfade auf unerwünschte Inhalte prüfen. Das [Manifest](../../spike/stufe-0/addon/appsscript.json) aktiviert zusätzlich Stackdriver. Tatsächlicher Datenabfluss wurde nicht festgestellt. |

Google dokumentiert ausdrücklich, dass Bereichsnamen mehrfach vorkommen und Bereiche auch von
anderen Skripten gelesen werden können. [NamedRange](https://developers.google.com/apps-script/reference/document/named-range)
Weitere Befunde aus dem Code sind die erst **nach** dem Löschen erfolgende Tabprüfung in
[runRemove](../../spike/stufe-0/addon/flow.js#L312-L336), der nur in der Seitenleiste gehaltene
Vergleichstext und die fehlende Absicherung gegen gleichzeitige Änderungen an Schrift oder Layout.
Ein erfolgreicher Textvergleich prüft außerdem keine Formatierungen oder Kommentaranker.

## Welcher Schreibweg?

| Weg | Vorteil | Zu erproben |
| --- | --- | --- |
| Gebundene Probe in entbehrlicher Kopie, dann eigenständiges Editor-Add-on in einer manuell angelegten Kopie | Schmale Rechte, vorhandene Implementierung wiederverwendbar. | `documents.currentonly` und `script.container.ui`, Export nach Schreiben, benannte Bereiche, mehrere Tabs und Laufzeiten einschließlich Rücknahme. Eine manuelle Kopie ist zusätzliche Arbeit und im Add-on schwer als solche erkennbar. |
| Vom Nutzer ausgewählte Quelldatei über Google Picker, Satzkopie über Drive, Schreiben über Docs API | Nur die Kopie wird verändert. Ein Batch kann bei veralteter Revision ohne Änderung abgelehnt werden. Nach Prüfung des Exports ist ein eigener Rückweg im Original überflüssig. | Funktioniert die explizite Freigabe mit `drive.file` im echten Editor-Add-on? Bleiben Layout und Rechte wie erwartet? Wie werden Kopie und Entwürfe kenntlich gemacht? Wie oft scheitert die Größenbegrenzung des Drive-Exports? |
| Direkt im bearbeitbaren Original | Kein Wechsel für den Nutzer. | Derzeit keine Freigabe. Zusätzlich zu allen Prüfungen oben exaktes Rückgängigmachen nach Absturz, Fremdänderung und Versionswechsel belegen. |

`currentonly` gilt für die integrierten Apps-Script-Dienste. Es berechtigt allein nicht zu
direkten API-Aufrufen. Ein Picker lässt sich in HTML-Dialogen verwenden. Eine bereits geöffnete
Datei erhält dadurch nicht automatisch die Rechte des zweiten Wegs.
[Editor-Berechtigungen](https://developers.google.com/workspace/add-ons/concepts/editor-scopes) ·
[Picker im Dialog](https://developers.google.com/apps-script/guides/dialogs) ·
[Dateibezogener Zugriff](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)

Die Methoden [files.copy](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy),
[documents.batchUpdate](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate)
und [files.export](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/export)
akzeptieren `drive.file`. Der Batch kann mit `writeControl.requiredRevisionId` geschützt werden.
Die Atomarität gilt innerhalb eines Batches, nicht für den gesamten Ablauf mit Export.
`files.export` ist auf 10 MB begrenzt. Diese Angabe nicht ungeprüft auf `getAs` übertragen.
Google nennt unterschiedliche Ausführungsgrenzen für Skripte und Workspace-Add-ons. Für
die geplanten Sidebar-Aufrufe bleiben konkrete Messungen im Editor-Add-on entscheidend.
[Apps-Script-Kontingente](https://developers.google.com/apps-script/guides/services/quotas)

## Marktsuche

Öffentlich sichtbare erste Ergebnisse am 24. Dezember 2026, ohne Login. Anzeigenamen und
Beschreibungen wurden auf die Trennung am Zeilenende in Google Docs geprüft. Zahlen in der
Tabelle sind Suchtreffer, keine Installationszahlen.

| Suchbegriff | Google Workspace Marketplace | Chrome Web Store |
| --- | ---: | ---: |
| hyphenation | [6](https://workspace.google.com/marketplace/search/hyphenation) | [6](https://chromewebstore.google.com/search/hyphenation) |
| hyphenator | [0](https://workspace.google.com/marketplace/search/hyphenator) | [0](https://chromewebstore.google.com/search/hyphenator) |
| hyphenate | [0](https://workspace.google.com/marketplace/search/hyphenate) | [1](https://chromewebstore.google.com/search/hyphenate) |
| Silbentrennung | [0](https://workspace.google.com/marketplace/search/Silbentrennung) | [1](https://chromewebstore.google.com/search/Silbentrennung) |
| Worttrennung | [0](https://workspace.google.com/marketplace/search/Worttrennung) | [0](https://chromewebstore.google.com/search/Worttrennung) |
| soft hyphen | [1](https://workspace.google.com/marketplace/search/soft%20hyphen) | [10](https://chromewebstore.google.com/search/soft%20hyphen) |
| google docs hyphenation | [4](https://workspace.google.com/marketplace/search/google%20docs%20hyphenation) | [0](https://chromewebstore.google.com/search/google%20docs%20hyphenation) |
| typesetting | [5](https://workspace.google.com/marketplace/search/typesetting) | [10](https://chromewebstore.google.com/search/typesetting) |
| Hyphenwise | [0](https://workspace.google.com/marketplace/search/Hyphenwise) | [0](https://chromewebstore.google.com/search/Hyphenwise) |

Die Suchergebnisse können je Land, Sprache, Zeitpunkt und Konto abweichen und abgeschnitten sein.
Einträge gegen falsche Bindestrichschreibung, für den PDF-Buchsatz und zum Entfernen von
Trennstrichen lösen andere oder benachbarte Aufgaben. Kein Treffer für den Namen ersetzt eine
Markenprüfung. Die Suche liefert weder Marktanteile noch einen Beweis, dass weltweit keine
vergleichbare Lösung existiert. Die Vergleichsprodukte und die Einschätzung der Nachfrage stehen im
[Releasebericht](../RELEASE.md#kann-hyphenwise-zum-standard-werden).
