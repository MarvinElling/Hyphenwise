# Google Docs mit automatischer Arbeitskopie prüfen

Die Quelle bleibt schreibgeschützt. Das private Add-on erstellt auf Knopfdruck eine
Google-Docs-Datei direkt in „Meine Ablage“. Der Nutzer öffnet sie und startet dort
die Silbentrennung. Es gibt keine automatische Rückübertragung ins Original. Für diese
Entwicklungsprobe nur synthetische, entbehrliche Testdokumente im Seitenformat mit
einem Tab, ohne parallele Bearbeitung oder Änderungsvorschläge verwenden.

## Bauen

1. Die ID der **Quelle** steht in der Docs-URL zwischen `/document/d/` und `/edit`.
2. Im Verzeichnis `spike/stufe-0` die Tests durchführen und den Testbuild erzeugen.
   Für weitere Quellen das Argument wiederholen. Keine IDs in das Repository schreiben.

```bash
node --test tests/*.test.js
node tools/build-addon.js --test-source=ID_DER_TESTQUELLE
```

Der Server enthält nur Prüfsummen der erlaubten Quell-IDs. Ein Build ohne Argument
erlaubt keine Kopier- oder Schreibaufträge. Die reine Vorprüfung bleibt über die
Editor-Seitenleiste verfügbar. Der frühere Schalter `--test-copy` ist ungültig.
Der lokale Build aktualisiert keine bereits hochgeladene Version.

## Mit Google testen

1. Ein eigenes, privates [Apps-Script-Projekt](https://script.google.com/home) verwenden.
   In den Projekteinstellungen das Manifest sichtbar machen. Die drei Dateien aus
   `addon/dist/` vollständig übernehmen. Die HTML-Datei heißt im Editor `Sidebar`.
   Das Manifest enthält die erweiterten Dienste Drive v3 und Docs v1.
2. Unter **Bereitstellen → Testbereitstellungen** das **Google Workspace-Add-on** installieren.
   Die drei Berechtigungen sind `documents.currentonly`, `script.container.ui` und `drive.file`.
   Nur das eigene, geprüfte Projekt verwenden. Bei abweichenden Rechten abbrechen.
   [Google zur Testinstallation](https://developers.google.com/workspace/add-ons/how-tos/testing-workspace-addons)
3. Testquelle in Google Docs laden und rechts **Hyphenwise** öffnen. Bei der ersten
   Verwendung **Dieses Dokument auswählen** und Googles Einzelfreigabe bestätigen.
   **Arbeitskopie erstellen** anklicken. Die Quelle zeigt keine Schreibfunktion.
4. **Arbeitskopie öffnen**. Die Datei hat eine andere ID. In der neuen Datei rechts
   **Hyphenwise → Silbentrennung öffnen** wählen und die Build-Kennung abgleichen.
   Die vorherige Kopie bleibt beim Erstellen einer weiteren Kopie in Drive bestehen.
5. Unter **Sprache des Textes** die passende Variante auswählen und den **Zeilenumbruch**
   prüfen. **Vorprüfung starten** darf keine Zeichen schreiben. Der Standard **Ausgewogen**
   plante im deutschen Test 23 Stellen auf zwei und 308 auf 25 Seiten. **Kompakt** plante
   28 und 410. Nach einem Profilwechsel müssen Vorprüfung und Zustimmung verfallen.
   Eine Trennung in **Geplante Trennungen ansehen** auswählen und nach erneuter
   Prüfung kontrollieren, dass das Wort ganz bleibt. Vor dem Vergleichslauf die
   Schutzliste wieder leeren und erneut vorprüfen. Die Oberfläche lässt sich
   währenddessen zwischen Deutsch und Englisch umstellen.
6. Kopie bestätigen, **Trennungen setzen und prüfen** wählen. Währenddessen weder bearbeiten
   noch schließen. Nur das bei Erfolg angebotene PDF verwenden. Den Export und die Editoransicht
   vergleichen. Seitenwechsel, Links, Fußnoten, verschiedene Schriften und Absatzstile beachten.
   Vor der Rücknahme die Datei lokal speichern und erneut öffnen. Die SHA-256-Prüfsumme der
   gespeicherten Datei mit **Prüfsumme der PDF-Datei** in der Seitenleiste vergleichen.
   Unter Linux eignet sich dafür `sha256sum Hyphenwise.pdf`, unter macOS `shasum -a 256 Hyphenwise.pdf`
   und unter Windows `Get-FileHash .\Hyphenwise.pdf`. Die Prüfsumme nicht im öffentlichen
   Fehlerbericht teilen. Die Vorschau im neuen Tab verwendet dieselbe Datei. Beim Entfernen
   oder Schließen der Seitenleiste werden die lokalen Verweise ungültig.
   Alternativ **PDF privat in „Meine Ablage“ speichern**. Die Datei in Drive muss
   privat und ihr Inhalt mit dem geprüften PDF bytegleich sein. Vor einer
   erneuten Anfrage nach einem Abbruch zuerst „Meine Ablage“ kontrollieren.
7. **Eigene Trennungen entfernen**. Text, Formatierung, Links und gegebenenfalls Kommentaranker
   mit der Ausgangskopie vergleichen. Ein zweites Mal testen und nach der erfolgreichen
   Prüfung die Seitenleiste schließen. Erneut öffnen und die Rücknahme aus dem gespeicherten
   Lauf prüfen. Falls der Status unvollständig ist, die Kopie verwerfen.
8. Je Lauf den Testbericht mit Build, Kontoart, Laufart, PDF-Seitenzahl vor und nach dem Setzen,
   Laufzeit, visuellen Abweichungen und Rücknahmeergebnis intern dokumentieren. Eine
   erfolgreiche Vorprüfung oder ein bestandener REST-Test ersetzt den Add-on-Lauf nicht.

## Den Zeilenumbruch vergleichen

Für beide Profile dieselbe wiederhergestellte Arbeitskopie verwenden. „Ausgewogen“
plant höchstens zwei neu getrennte Zeilen in Folge pro Absatz und lässt mindestens
drei Buchstaben auf jeder Seite des Strichs. Das Add-on berücksichtigt den Blocksatz,
die Länge der letzten Zeile und wahrscheinliche Wortfugen. „Kompakt“ nutzt alle
sprachlich zulässigen Stellen mit ausreichender Sicherheitsreserve für den Umbruch.

Bei verschobenen Seitenenden kann „Ausgewogen“ in bis zu drei Korrekturen eigene
Markierungen entfernen. Nach jeder Korrektur folgt ein neuer PDF-Export. Verbleibende
Trennungen am Seitenwechsel stehen in der Statusmeldung. Den Bericht auf
`final.longestRun`, `final.pageEnds`, `final.midLine` und `final.loneFragment` prüfen.
Die technische Abdeckung gilt nur für „Kompakt“. [Messwerte und Bildbeispiele](../../docs/evidence/2026-12-26-typografie.md)

## Sprachvergleich in einer zusätzlichen privaten Kopie

1. Über **Weitere Kopie erstellen** eine eigene Sprachtestkopie der kurzen Testquelle
   anlegen. Nur in dieser neuen Kopie die 18 Absätze aus [english.txt](fixtures/english.txt)
   direkt vor dem ersten normalen deutschen Absatz einfügen. Die Überschrift, Arial 11 pt,
   Blocksatz und bisherige Seitenränder beibehalten.
2. US vorprüfen und die Bestätigung ankreuzen. Auf UK wechseln. Jetzt müssen die bisherige
   Zustimmung und der Setzen-Knopf verschwunden sein. Erneut vorprüfen. In einem
   separaten US-Durchgang nur „Manuscript“ schützen und den Plan vergleichen.
   Wenn die Liste geleert wird, muss die Vorschau wieder verfallen.
3. Beide Varianten ohne Schutzliste nacheinander setzen. Jeweils die gesetzte PDF-Datei
   sichern und alle Trennungen entfernen, bevor die nächste Variante gewählt wird.
   Bei gleichem Layout sind [im Standardmodus](fixtures/english-balanced.json) 13 englische
   Trennungen für US und 12 für UK zu erwarten. [Kompakt](fixtures/english-breaks.json)
   trennt je 17 Mal an teilweise unterschiedlichen Stellen.
   Mit Poppler und Node.js prüfen.

```bash
node audit/english.js en-US "$DIR/us.pdf" balanced
node audit/english.js en-GB "$DIR/gb.pdf" balanced
node audit/english.js en-US "$DIR/us-compact.pdf" compact
node audit/english.js en-GB "$DIR/gb-compact.pdf" compact
```

4. Für den deutschen Gegenversuch den [Kontrollsatz](fixtures/control-de.txt) als eigenen
   Absatz vor den englischen Teil setzen. Bei der Auswahl Deutsch sollen die 18 englischen
   Absätze ausgelassen werden. Die erste deutsche Zeile soll mit „Sprech-“ enden und die
   nächste mit „erziehung“ beginnen. Nur die Testkopie ändern.

Jeder dieser Läufe benötigt zusätzlich die folgende Kontrolle. Browser- und
Drive-Exporte können sich ändern. Abweichungen vor einer Anpassung der Erwartungen prüfen.

## Unabhängige Kontrolle der Rücknahme

Für einen Entwicklungstest kann ein separates Prüfwerkzeug mit Lesezugriff die vollständige
Antwort von `documents.get` mit `includeTabsContent=true` jeweils vor dem Setzen, danach
und nach der Rücknahme speichern. Alle drei Stände müssen von derselben Kopie stammen.
Die Daten in einem privaten Verzeichnis außerhalb des Repositorys halten. Das Add-on
selbst braucht für diese Kontrolle keine weiteren Rechte.

```bash
node audit/roundtrip.js "$DIR/vorher.json" "$DIR/gesetzt.json" "$DIR/danach.json" \
  "$DIR/vorher.pdf" "$DIR/gesetzt.pdf" "$DIR/danach.pdf"
```

Der Vergleich prüft alle gelieferten Tab-Felder nach der Rücknahme, die Positionen und
Eindeutigkeit der eingefügten Striche im gesetzten Haupttext und die Absatztexte.
Die beiden äußeren PDFs werden mit `pdftotext -layout` aus Poppler verglichen. Das
mittlere PDF wird auf alle markierten Zeilenenden geprüft. Für eine Teilprüfung kann
das mittlere PDF entfallen oder es können alle drei PDFs weggelassen werden.
Ein identischer extrahierter Text ersetzt keine Sichtprüfung. Ein fehlgeschlagener
Vergleich hat einen Exitcode ungleich null und gibt keine Dokumentauszüge aus.

## Original und Abbruch prüfen

Vor dem Kopieren, während des Laufs und danach den Zustand der Quelle mit demselben
Konto erfassen. Der folgende Vergleich prüft unter anderem die getrennten Datei-IDs,
die Google-Revision, den Titel und alle gelieferten Tabs. Der Änderungszeitpunkt wird
mitgeprüft, wenn die Daten ihn enthalten. Die Aufnahmen im selben kurzen Testfenster
erstellen. Ein Revisionswechsel erfordert eine Untersuchung.

```bash
node audit/original.js "$DIR/quelle-vorher.json" "$DIR/quelle-danach.json" "$DIR/kopie.json"
```

Für den Abbruchtest nur auf einer entbehrlichen Kopie die Seitenleiste während
„Schreiben“ schließen. Der Server kann den Auftrag abschließen. Wieder öffnen und
prüfen, dass kein PDF angeboten wird. Bei vollständig belegten Änderungen die
Rücknahme testen. Bei unvollständigen Markierungen muss die Kopie gesperrt bleiben.

## Parallelbearbeitung und Geschwindigkeit

1. In der privaten Arbeitskopie eine Vorprüfung ausführen. In einem zweiten Fenster
   desselben Kontos einen kurzen, eindeutig erkennbaren Testtext ergänzen. Warten,
   bis Google gespeichert hat. Den vorigen Plan bestätigen.
2. Die Seitenleiste muss auf die Änderung hinweisen. Es dürfen weder neue Striche
   noch Markierungen oder PDF-Links erscheinen. Der parallel eingegebene Text
   muss erhalten bleiben. Die Teständerung gezielt wieder entfernen. Den Versuch
   auch mit einer Änderung wiederholen, die vor dem Bestätigen zurückgenommen wird.
3. Vor dem nächsten Lauf immer neu prüfen. Einen normalen Lauf je Dokument mindestens
   dreimal messen. Im Bericht Vorprüfung, Setzen einschließlich PDF-Kontrolle und
   Entfernen getrennt betrachten. Die Werte `requests` zählen Teilanfragen eines
   einzelnen Schreibaufrufs. Testläufe mit absichtlichen Verzögerungen ausklammern.
   [Messwerte und kontrollierter Konflikttest](../../docs/evidence/2026-12-25-atomare-aenderungen.md)

## Fehlerfälle

- **Änderung nach dem Setzen**. Eine andere Revision sperrt die alte Rücknahme.
  Eigene Änderungen sichern. Keine veralteten Positionen für Löschungen verwenden.
- **Alter Lauf ohne Revisionsbindung**. Die Kopie bleibt gesperrt. Eine neue
  Arbeitskopie aus der Quelle erstellen.

- **Kopierstatus unklar**. Hyphenwise erneut öffnen und **Status prüfen** wählen.
  Der Server sucht mit der gespeicherten Auftragskennung. Ohne eindeutigen Treffer
  bleibt der Auftrag gesperrt. **Auftrag aufgeben** beendet die Suche ohne
  Dateilöschung. Vor einem neuen Auftrag die eigene Ablage prüfen.

- **Unterbrochener Schreibvorgang oder unklare Markierungen**. Keine Suche nach Bindestrichen
  zum Bereinigen. Die Testkopie verwerfen und auf einer frischen Kopie neu beginnen.
- **Ungeprüfter Lauf**. Die Rücknahme ist möglich, wenn alle Prüfsummen und Markierungen
  stimmen. Bei einem Konflikt die Kopie verwerfen. Ein früherer Export wird nicht neu freigegeben.
- **Fehlende Rechte oder andere Build-Kennung**. Keine zusätzlichen Berechtigungen
  hinzufügen. Konto, Version und Testdokument kontrollieren.

Die Testversion erkennt nicht jede Änderung außerhalb des Fließtexts. Seitenformat und
fehlende Vorschläge vorab kontrollieren. Die Skriptsperre verhindert keine parallelen
Benutzereingaben. Eine Arbeitskopie während des Laufs privat lassen. Bei nachträglich
geteilten, gelöschten oder nicht mehr prüfbaren Kopien verweigert der Server weitere
Schreibaufrufe. Die vorherige Seitenleiste kann noch einen alten Stand anzeigen.

## Zuordnung einer Kopie aufheben

Erst nach einer bestätigten Rücknahme unter **Datenschutz** die Bestätigung
ankreuzen und **Zuordnung dieser Kopie dauerhaft entfernen** wählen. Dabei
verliert die aktuelle Kopie ihren Schreibbeleg. Das Add-on entfernt bei der
letzten Kopie auch den zugehörigen Quellverweis. Beide Dokumente und gespeicherte
PDFs bleiben erhalten. Für weitere Tests eine neue Arbeitskopie erstellen.
Bei einer unklaren Antwort den Status erneut prüfen. Eine ältere Zuordnung kann
nach einer Unterbrechung noch bestehen. Die Funktion ausschließlich auf einer
Kopie ausführen, deren Schreibbeleg wirklich entfallen soll.
