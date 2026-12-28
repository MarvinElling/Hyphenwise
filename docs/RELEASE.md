# Hyphenwise · Releaseplan und bisherige Entscheidungen

> **Aktuell ist [die Abnahme des Kandidaten 0.1.0-rc.3](FREIGABE.md).** Die nachfolgenden
> Abschnitte halten die einzelnen Entscheidungen und den jeweils damaligen Stand fest.
> [Sechs RC3-Läufe zu Namen und UK-Trennstellen](evidence/2026-12-27-kontext-uk.md) halten die neuen Messungen fest.
> [Die frühere Namensprüfung](evidence/2026-12-27-namen.md) ergänzt die Befunde. Die [Website](https://marvinelling.github.io/Hyphenwise/) ist öffentlich erreichbar.
> [Zwölf Läufe zu Wortfugen und Namen und sieben weitere Dokumenttests](evidence/2026-12-26-wortfugen.md)
> ergänzen die ältere Sprachprüfung. Die Zuordnung einer sauberen Kopie lässt sich jetzt
> aufheben. Das geprüfte PDF kann privat in Drive gespeichert werden.

**Stand 27. Dezember 2026 · Weiterentwickeln, noch nicht öffentlich installieren lassen.**

> **Sprachprüfung vom 26.12.2026.** [15 Läufe im privaten Add-on](evidence/2026-12-26-sprachpruefung.md)
> mit 2.400 extern annotierten Wortformen und 1.200 gezielten Zeilenenden pro Variante.
> Die 1.200 deutschen Ziele stammen aus der Hauptstichprobe. Beim englischen
> Fugenvergleich erreichten beide Pakete rund 88 %. Vorrang haben jetzt die
> Prüfung strittiger Wortfugen und Namen im Satz und eine britische Zweitquelle.

> **Typografie vom 26.12.2026.** [Acht Läufe im privaten Add-on und Vergleich mit Word und LibreOffice](evidence/2026-12-26-typografie.md).
> Im 25-Seiten-Test schrumpfte die längste Trennfolge von sechs auf zwei, die Zahl der
> Trennungen am Seitenwechsel von sieben auf null. Beide Modi ergaben 24 Seiten.
> „Ausgewogen“ brauchte einschließlich Vorprüfung 43,3 Sekunden, „Kompakt“ 23,2 Sekunden.
> Die Word-Referenz ist ein vorhandener Export mit unbekannten Einstellungen.

> **Nachtrag vom 25.12.2026.** Der [erste Schreibtest](evidence/2026-12-24-dokumentensicherheit.md)
> mit zwei Berechtigungen ist abgeschlossen. Das private Add-on erstellt jetzt mit
> zusätzlichem `drive.file` [private Arbeitskopien](evidence/2026-12-25-arbeitskopie.md).
> Der Abbruchtest und die [Tests mit parallelen Bearbeitungen](evidence/2026-12-25-atomare-aenderungen.md)
> sind bestanden. Die Vorprüfung und der Satz der 25-seitigen Kopie dauerten im
> Median zusammen 19,2 Sekunden. [Deutsch, US- und britisches Englisch](evidence/2026-12-25-sprachen.md)
> sind im privaten Add-on getestet. Offen bleiben insbesondere zwei sprachkundige
> Urteile zu strittigen Fällen im Satz, der Browserdownload
> und Praxistests mit realen Dokumenten. Die ursprüngliche Bestandsaufnahme unten
> beschreibt den Stand vor diesen Änderungen.

Das Ziel ist ein **dauerhaft kostenloser Open-Source-Silbentrenner** für Google Docs und ein frei
nutzbarer Kern für andere Programme. Die Preisfrage aus dem [bisherigen Plan](PLAN.md#9-entscheidungen-des-eigentümers)
ist entschieden. Die [Lizenzhinweise](../THIRD_PARTY_NOTICES.md) für weitere Sprachdaten sind je Paket zu prüfen.

Meine Empfehlung für den Start ist ein einziger, verlässlicher Arbeitsgang für Menschen, die
einen Text in Google Docs fertig geschrieben haben und ein sauber gesetztes PDF abgeben wollen.
**Das Original bleibt unverändert.** Wer in Docs weiterarbeiten will, erhält auf Wunsch eine
gesetzte Arbeitskopie. Im privaten Test öffnet der Nutzer die neue Datei und startet den Satz dort.
Die Arbeitskopie bleibt nach dem Test in „Meine Ablage“.

## Ausgangsbefund vom 24. Dezember vor den folgenden Ausbaustufen

| Vorher | Mit Hyphenwise |
| --- | --- |
| ![Große Wortabstände im Blocksatz](evidence/2026-12-24-blocksatz-vorher.png) | ![Derselbe Absatz mit weniger Lücken und zwei Zeilen weniger](evidence/2026-12-24-blocksatz-nachher.png) |

Im abgebildeten Absatz werden aus 19 Zeilen 17. Im ganzen synthetischen Testdokument 3 sinkt die
Seitenzahl von 25 auf 24. In den ausgewerteten Blocksatzzeilen sinkt der Anteil der Wortabstände
über dem Doppelten der normalen Leerzeichenbreite **von 56,1 auf 6,1 Prozent**. Das ist ein
sichtbarer Vorteil bei langen deutschen Komposita. Der Text wurde gezielt mit solchen Wörtern
erzeugt. Dieser Effekt ist kein Durchschnittswert für gewöhnliche Dokumente.

| Bereich | Geprüfter Stand | Fehlender Nachweis |
| --- | --- | --- |
| Repository | Öffentliches [main](https://github.com/MarvinElling/Hyphenwise/commit/d6a0b28b5fe00bc5ec78d538061724565f21fa19) mit 14 bestandenen Tests. Der lokale Stand hat 33 bestandene Tests und baut die Seitenleiste erfolgreich. | Lokale Änderungen, Testdokument 3 und neue Tests sind noch nicht gemeinsam im veröffentlichten Stand. |
| Deutscher Kern | 36.709 Muster. Kein Unterschied zu LuaTeX bei 200 Testwörtern und 10.000 künstlichen Kombinationen. | Unabhängig bewertete Sprachqualität in Alltagstexten, Fachsprache und mehrsprachigen Absätzen. |
| PDF | 410 von 410 gesetzten Strichen an Zeilenenden. Frische Drive-Exporte bestätigen die gespeicherten Ergebnisse. | Der Planer prüfte 848 von 1.118 Ausgangszeilen. Die angezeigten 100 % beziehen sich nur auf die intern gezählten Möglichkeiten im geprüften Bereich. |
| Typografie | Deutlich kleinere Lücken. | 56 Folgen mit mindestens drei Trennungen, bis zu sechs hintereinander. Sieben Trennungen über Seitenwechsel. |
| Google Docs | Gebundene Apps-Script-Probe mit zwei Berechtigungen. Die Tests simulieren den Server. | Kein belegter vollständiger Lauf des eigenständigen Add-ons mit Export, Schreiben, Rücknahme und Zeitmessung. |
| Englisch und weitere Sprachen | Die Quellen für US- und britisches Englisch sind verfügbar. | Der Paketbau lehnt beide ab. Die Seitenleiste lädt ausschließlich deutsche Muster. |

Der Umweg über echte Bindestriche hat einen konkreten Grund. Beim erneuten Google-Export
brach Docs an elf weichen Trennstrichen um, ohne einen sichtbaren Strich zu zeichnen.
Echte Bindestriche sind sichtbar, bleiben aber bei späteren Textänderungen stehen. Das erklärt
die Empfehlung, vorerst eine eigene Satzkopie zu verwenden.

[Messverfahren, Fehlerproben, Quellen und Befehle](evidence/2026-12-24-releasecheck.md) ·
[Frühere Dokumentversuche](evidence/2026-12-06-stufe-0.md)

## Kann Hyphenwise zum Standard werden?

**Als erste Empfehlung für Silbentrennung in Google Docs halte ich das für realistisch.**
Wer nach der Funktion sucht, hat ein konkretes Problem und kann den Nutzen vor der Installation an
einem einzigen Absatz beurteilen. Deutsch ist dafür ein guter Einstieg. Am ehesten erwarte ich
wiederkehrende Nutzung bei Menschen, die regelmäßig Berichte, Unterrichtsmaterial oder längere
Dokumente im Blocksatz versenden. Bei Abschlussarbeiten ist der Bedarf akut, die nächste Nutzung
kann aber Monate entfernt sein. Bei kurzen, linksbündigen Texten und gemeinsamer Arbeit am Entwurf
ist der Nutzen kleiner.

**Für eine breite, regelmäßige Nutzung fehlen heute Daten.** Die öffentlichen Signale helfen bei der
Entscheidung, was als Nächstes getestet werden sollte.

- In der Google-Docs-Community gibt es seit Jahren Fragen zu automatischer Trennung, auch
  auf Deutsch. Ein älterer englischer Beitrag zeigt 164 Zustimmungen. Die Antworten stammen von
  Freiwilligen. Sie belegen einen Bedarf, liefern aber keine monatlichen Suchzahlen.
  [Englische Anfrage](https://support.google.com/docs/thread/5581520/i-want-to-save-space-and-auto-hyphenate-word-word-has-an-auto-hyphenate-function-does-google-docs?hl=en) ·
  [Deutsche Anfrage](https://support.google.com/docs/thread/397602226/google-docs-silbentrennung?hl=en)
- Unter den sichtbaren Treffern in beiden Google-Stores fand sich kein direkt gleichwertiges
  Werkzeug für den Umbruch im bearbeitbaren Dokument. Ein PDF-Angebot konkurriert dagegen bereits
  mit Buchformatierern. [Paperback Ready](https://workspace.google.com/marketplace/app/paperback_ready/616328692873)
  nennt ausdrücklich Blocksatz mit Trennung im Buch-PDF. Die Suche ist eine Momentaufnahme.
- Auch eine kleine Einzelfunktion kann viele Menschen erreichen. Für die Anzeige von Steuerzeichen
  weist der Marketplace bei [Show](https://workspace.google.com/marketplace/app/show/82177279234)
  über zwei Millionen Installationen aus. Google hat die Funktion inzwischen
  [selbst eingebaut](https://workspaceupdates.googleblog.com/2023/01/%20non-printing-characters-google-docs.html).
  Das zeigt zugleich das Plattformrisiko. Bei [Consistency Checker](https://workspace.google.com/marketplace/app/consistency_checker/101396327524)
  stehen 63.000+, bei den jungen Buchwerkzeugen [Paperback Ready](https://workspace.google.com/marketplace/app/paperback_ready/616328692873)
  und [Pressetter](https://workspace.google.com/marketplace/app/pressetter_book_formatter_printready_pdf/793659515028)
  13 beziehungsweise 65. Alter, Aufgaben und Vertriebswege unterscheiden sich erheblich.
  Google zählt auch von Administratoren aktivierte Plätze. Wie oft jemand das Werkzeug öffnet,
  ist daran nicht abzulesen. [Google zur Zählweise](https://developers.google.com/workspace/marketplace/use-analytics)

**Größenordnung.** Einige Tausend Installationen halte ich bei guter Auffindbarkeit für ein plausibles
Etappenziel. Zehntausende sind ein ambitioniertes Ziel, wenn Englisch gut funktioniert und
Hochschulen oder Organisationen das Werkzeug empfehlen. 100.000 monatlich aktive Nutzer oder eine
Million Installationen würde ich heute nicht als Planungsgrundlage verwenden. Es fehlen eine eigene
Nutzerkohorte, Suchvolumen und Nutzungsfrequenz. Ein Editor-Add-on ist zudem auf den Desktop beschränkt.
[Google zu Add-on-Typen](https://developers.google.com/workspace/add-ons/concepts/types)

Zur Einordnung eine Modellrechnung mit frei gewählten Annahmen. Bei 20 % Installationen pro
qualifiziertem Besuch und 60 % erfolgreichen ersten Exporten pro Installation braucht es für
1.000 neue erfolgreiche Erstnutzer im Monat rund 8.334 solche Besuche. Bei 10 % und 40 % sind es
25.000. Diese Rechnung zeigt, welche Reichweite nötig wäre. Ob die Nachfrage dafür reicht,
muss der Start zeigen.

### So lässt sich das Ziel überprüfen

1. **Mit 30 Personen beginnen.** Je zehn aus Studium, Lehre und regelmäßiger Berichtsarbeit.
   An einer Kopie eines eigenen Textes ohne Anleitung ein PDF fertigstellen lassen. Deutsch und
   Englisch getrennt auswerten. Abbrüche nach Installation, Berechtigungsdialog, Sprachauswahl und
   Export unterscheiden.
2. **Erfolg vorab festlegen.** Als erste Richtwerte schaffen mindestens 24 von 30 den Export
   ohne Hilfe. Mindestens 21 von 30 bevorzugen das Ergebnis im anonymisierten Vergleich bei
   wechselnder Reihenfolge. Kein Original wird verändert. Rückmeldungen zum Lesen und Kopieren aus
   dem PDF gesondert erfassen. Diese kleine Stichprobe dient der Produktentscheidung.
3. **Nach 60 Tagen erneut fragen.** Von denen, die tatsächlich ein weiteres passendes Dokument
   hatten, sollte mindestens die Hälfte Hyphenwise freiwillig wieder eingesetzt haben. Anzahl,
   Rücklauf und Anteil ohne zweiten Anlass ausweisen. Bei weniger als 15 Personen mit zweitem
   Anlass weiter testen. Bleibt die Wiederverwendung gering, zuerst Gründe und Arbeitsablauf
   untersuchen, bevor weitere Sprachen Aufwand verursachen.
4. **Verbreitung getrennt messen.** Monatlich abgeschlossene Exporte und Wiederverwendung über
   ein freiwilliges Testpanel erheben. Ohne repräsentative Messung keine Hochrechnung auf alle
   Installationen. Marketplace-Installationen einzeln und über Administratoren getrennt verfolgen.
   Für den offenen Kern zählen unabhängige Integrationen und dauerhaft betreute Sprachen.
   Weder Dokumentinhalt noch Dokumentkennungen sind für diese Auswertung nötig.
5. **Auffindbarkeit aufbauen.** Zweisprachige Anleitung und direkte Vorher-nachher-Beispiele
   unter den Suchbegriffen „Google Docs Silbentrennung“ und „Google Docs hyphenation“.
   Hochschul-Schreibzentren, Schulen und Vorlagenanbieter mit einer kurzen Installations- und
   Datenschutzbeschreibung ansprechen. Als erstes Signal für einen Standard zählen Empfehlungen
   in fremden Anleitungen und mehrere unabhängige Teams, die den Kern einsetzen.

## Was vor der Veröffentlichung passieren muss

### 1 · Dokumente schützen und den technischen Weg entscheiden

**Höchste Priorität.** In der lokalen Fehlerprobe blieb nach einem Markierungsfehler ein Strich
unerkannt zurück. Bei zwei gleichnamigen Bereichen am selben Bindestrich wurde aus
`E-Mail` sogar `Eail`. Ein Prüfbericht kann Erfolg anzeigen, obwohl null von 410 Markierungen
gemeldet werden. Die [Fehlerproben](evidence/2026-12-24-releasecheck.md#fehlerproben)
beschreiben simulierte Situationen. Die Folgen eines Fehlers sind für fremde Dokumente zu schwerwiegend.

- [x] **Eigenständiges Add-on auf synthetischen Kopien.** Testdokument 1 und 3 mit je
  zwei Läufen und je einer Rücknahme nach erneuter Öffnung der Seitenleiste.
- [ ] **Download und Vorschau in Desktopbrowsern.** Die heruntergeladene Datei öffnen
  und ihre Prüfsumme mit der im Add-on angezeigten Prüfsumme abgleichen.
- [ ] **Praxistest auf Kopien.** Drei verschieden entstandene echte Dokumente,
  darunter eins mit Tabellen und Fußnoten sowie eins mit mindestens 20 Seiten.
  Mit der Einzelfreigabe Export, Aktualität nach dem Schreiben, Formatierung, Bereichs-IDs, Entfernen
  und Gesamtlaufzeit belegen. Die alte Grundprüfung mit weichen Strichen reicht hierfür nicht.
  [Anleitung](../spike/stufe-0/TEST-ADDON.md) · [Testbereitstellung](https://developers.google.com/workspace/add-ons/how-tos/testing-workspace-addons)
- [x] **Automatische private Kopie.** Einzelfreigabe, `drive.file`, Kopie in „Meine Ablage“,
  Originalvergleich und Schließen während des Schreibens im privaten Add-on getestet.
- [x] **Revisionsgebundene Batches.** Setzen, Teilrücknahme und Entfernen auf beiden
  privaten Arbeitskopien mit PDF-Prüfung getestet. Bei konkurrierenden Bearbeitungen
  wurden veraltete Pläne abgelehnt. [Messwerte und Grenzen](evidence/2026-12-25-atomare-aenderungen.md)
- [ ] **Weitere Fehlerfälle prüfen.** Änderungen während der Rücknahme und des Exports
  im echten Add-on testen. Zugriffsrechte, Ablageort, Kopierbeschränkungen, gelöschte
  Kopien und Abbruchreste erklären und testen. Keine stillschweigende Erweiterung auf das ganze Drive.
  [Technische Abwägung](evidence/2026-12-24-releasecheck.md#welcher-schreibweg)
- [ ] **Direkte Änderungen am Original für später zurückstellen.** Dafür wären zusätzlich ein
  dauerhafter Laufstatus, geprüfte Tab- und Bereichs-IDs, Konflikterkennung, sichere Wiederaufnahme
  nach Abbruch und ein belastbarer Nachweis des exakten Rückwegs nötig. Bei Unsicherheit stoppen,
  nie anhand eines Bindestrichs oder des Bereichsnamens allein löschen.

**Abnahmevorschlag.** Kein verändertes Original, keine fremd gelöschten Zeichen, kein als fertig
angebotenes ungeprüftes PDF. Nach einem Fehler ist für den Nutzer klar, welche Kopie betroffen ist.
Bei 20 Seiten unter zwei Minuten einschließlich Export und Prüfung. Die Laufzeit mehrfach
messen, nach Gerät und Konto aufschlüsseln. Scheitert der Kopienweg technisch oder bei Nutzern,
zuerst den Arbeitsablauf neu entscheiden.

### 2 · Aus dem deutschen Prototyp ein mehrsprachiges Werkzeug machen

- [x] **Deutsch, en-US und en-GB** mit getrennten Paketen und expliziter Auswahl. Pro Paket
  Version, Herkunft, Prüfsumme, Lizenztext, Alphabet, Mindestlängen und Ausnahmen prüfen.
  Ausnahmen mit und ohne Trennstelle übernehmen. Eigene Schutzliste und Fachbegriffe ermöglichen.
  [Paketbau und Tests](../spike/stufe-0/SPRACHEN.md)
- [ ] Die Sprachauswahl auf einzelne Abschnitte erweitern. Derzeit gilt die Sprache für das
  Dokument. Absätze mit deutlichen Hinweisen auf die andere Sprache werden gezählt und
  übersprungen. Kurze Sprachwechsel und anderssprachige Eigennamen separat prüfen.
- [ ] **Unicode und Originaltext.** Nur für die Suche normalisieren, danach Positionen auf die
  ursprünglichen UTF-16-Indizes zurückführen. Keine Trennung innerhalb eines sichtbaren Zeichens.
  URLs, E-Mail-Adressen, Links, Kennungen, Namen, geschützte und weiche Bindestriche erhalten.
  Für jede Sprache prüfen, ob eine Trennung die Schreibweise ändern würde.
  [Unicode-Wortgrenzen](https://www.unicode.org/reports/tr29/) ·
  [Unicode-Zeilenumbruch](https://www.unicode.org/reports/tr14/) ·
  [Docs-Indizes](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents)
- [x] **Absatzumbruch optimieren und am PDF prüfen.** Wenige gute Trennungen können mehr bewirken als jede mögliche.
  Standard mit höchstens zwei aufeinanderfolgenden Trennungen gegen den heutigen Modus testen.
  Zusätzlich Wortfugen belohnen, sehr kurze Reststücke und Trennungen am Seitenende vermeiden,
  geringfügige Lücken tolerieren. Mehrere Umbrüche pro Absatz vergleichen und jeden Kandidaten
  am realen Docs-Umbruch prüfen. Die bisherige 95-%-Vorgabe bleibt im bisherigen Verfahren als
  technische Kontrolle erhalten. Absichtlich ausgelassene Trennungen separat ausweisen.
- [x] **Erste Vergleichsmessung.** Vier deutsche Absätze mit identischem Text und
  vergleichbarer Satzbreite in fünf PDF-Ausgaben. Außerdem 18 englische Absätze in
  Docs und Writer. [Messwerte und Grenzen](evidence/2026-12-26-typografie.md)
- [ ] **Kontrollierter Vergleich auf identischem System.** Word erlaubt eine Begrenzung aufeinanderfolgender
  Trennungen, Writer zusätzlich feinere Regeln für Wortfugen und Abstand. Unter vergleichbaren
  Bedingungen mit beiden und Docs ohne Zusatz vergleichen. Gleicher Text, gleiche Schrift,
  Ränder und Sprache, unterschiedliche Satzsysteme kenntlich machen.
  [Word](https://support.microsoft.com/en-us/word/control-hyphenation) ·
  [LibreOffice Writer](https://help.libreoffice.org/latest/en-GB/text/swriter/01/paragraph_hyphenation.html)

- [x] [Externe Sprachstichprobe und echte PDF-Umbrüche](evidence/2026-12-26-sprachpruefung.md)
  mit mindestens 1.000 Wortformen je Variante. Jeweils 480 Wörter blieben bis zur
  Schlussprüfung zurück. Die Sprachregeln blieben unverändert.
- [ ] Strittige Umbrüche mit Kontrollfällen von zwei sprachkundigen Personen im Satz
  bewerten lassen. Für en-GB eine eigene britische Referenz für erlaubte Trennstellen
  heranziehen. Die Moby-Vergleichswerte sind keine Fehlerraten.

**Abnahmevorschlag.** Pro Variante
Fehltrennungen unter allen angebotenen Stellen, verpasste unter allen erlaubten Stellen und
ungünstige tatsächlich gesetzte Trennungen separat veröffentlichen. Null bekannte Fehler in der
festen Sammlung kritischer Fälle. Keine unerklärten Unterschiede zum Referenzlauf mit denselben
Daten und Regeln. [Amtliches Regelwerk zur Vermeidung irreführender Trennungen](https://grammis.ids-mannheim.de/rechtschreibung/6214)

### 3 · Eine nutzbare Beta veröffentlichen

- [ ] Seitenleiste auf Deutsch und Englisch mit Sprachauswahl, Vorschau, verständlicher
  Hauptaktion, Fortschritt, Fehlerbehebung und Kurzbericht über ausgelassene Bereiche.
  Tastatur, Vergrößerung und Screenreader prüfen. Diagnoseknöpfe aus der Nutzeransicht entfernen.
- [ ] Zunächst Seitenformat und geprüften Fließtext unterstützen. Unsichere Tabs, seitenlose
  Dokumente, offene Vorschläge, fehlende Rechte und unbekannte Layouts vor Änderungen erkennen
  oder ausdrücklich ausschließen. Tabellen, mehrspaltige Abschnitte, Fußnoten, verschiedene
  Schriften und importierte Dateien gezielt testen. Bei Schriftabweichungen zählt das geprüfte PDF.
- [ ] Testmatrix für gemeinsames Bearbeiten, Tabwechsel, Netzabbruch, Größenlimit, Timeout,
  fehlende Schriften und alte PDF-Exporte. Vor und nach Änderungen Text, Formatierung, Links,
  Kommentaranker und Lesezeichen vergleichen. Suche, Kopieren und Vorlesen im fertigen PDF
  prüfen. Echte Bindestriche können dort auch bei optisch korrektem Satz stören.
- [ ] Für die Beta nur freigegebene Diagnosefelder herausgeben. Keine rohen Fehlertexte,
  Texte, PDFs oder Dokument-IDs in Protokollen. Cloud-Protokollierung prüfen. Für
  [Entwurfstester](https://developers.google.com/workspace/marketplace/manage-app-listing)
  sind bis zu 100 Adressen und eine Abmeldemöglichkeit vorgesehen. Den 30-Personen-Test
  erst starten, sobald der sichere Kopienweg belegt ist.

### 4 · Open Source und Google Marketplace parallel vorbereiten

- [x] Für den eigenen Code gilt **MIT**. Sie erlaubt auch kommerzielle Weitergabe
  durch Dritte. Die kostenlose offizielle Version ist eine eigene Projektzusage. Eine
  öffentliche Codeablage allein regelt die Nutzung nicht. Lizenzen und Urheber je Sprachpaket
  im Quellcode, in der Auslieferung und im Add-on auffindbar machen.
  [GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) ·
  [MIT-Lizenz](https://opensource.org/license/mit)
- [x] [README](../README.md) mit Entwicklungsstand, sicherem Testablauf und Lizenzangaben ergänzen.
- [ ] Lokale Änderungen und Testdaten nach Sichtung zusammenführen. Automatische Tests in
  einem frischen Checkout, reproduzierbarer Paketbau, Vergleich mit LuaTeX und Prüfung der
  Lizenzhinweise. Keine echten Nutzerdokumente als öffentliche Testdaten übernehmen.
- [ ] Kurze englische und deutsche Einstiegshilfe, Beitragsleitfaden, vertraulicher Meldeweg
  für Sicherheitsprobleme, Versionshistorie, Verantwortliche je Sprache. Stabile Schnittstelle
  für Wort, Sprachvariante und Trennpositionen definieren. Testdaten und Paketformat versionieren.
  Eine zweite Integration außerhalb von Docs mit einem unabhängigen Projekt erproben.
  [Hyphenopoly](https://github.com/mnater/Hyphenopoly) ist bereits eine Alternative für Web
  und Node. Hier zählt der belegbare Zusatznutzen bei Qualität, portablen Daten und Wartung.
- [ ] Dauerhaftes Eigentümerkonto, Marken- und Namensprüfung, Support, verifizierbare Domain,
  Projektseite, Datenschutz und Nutzungsbedingungen vorbereiten. Eigenständiges Skript und
  Standard-Cloud-Projekt einrichten. Berechtigungen in Manifest, Zustimmung und SDK abgleichen,
  Ablehnung einzelner Rechte handhaben und benötigte OAuth-Prüfung klären.
  [Add-on bauen](https://developers.google.com/workspace/add-ons/how-tos/building-editor-addons) ·
  [Veröffentlichen](https://developers.google.com/workspace/add-ons/how-tos/publish-add-on-overview) ·
  [OAuth](https://developers.google.com/workspace/marketplace/configure-oauth-consent-screen)
- [ ] Öffentliche Sichtbarkeit bewusst wählen. Google erlaubt nach dem Speichern keinen Wechsel
  zwischen privat und öffentlich. Einzel- und Admininstallation testen, Store-Eintrag,
  Screenshots, Hilfe und Support auf Deutsch und Englisch bereitstellen.
  Bestätigung sensibler Änderungen, verständliche Fehlerdialoge, höchstens eine blaue Hauptaktion,
  300 Pixel breite Seitenleiste und korrekten Start ohne Rechte prüfen. Vor Freigabe Rückkehr zur
  letzten funktionierenden Version üben.
  [SDK](https://developers.google.com/workspace/marketplace/enable-configure-sdk) ·
  [Eintrag](https://developers.google.com/workspace/marketplace/create-listing) ·
  [Prüfkriterien](https://developers.google.com/workspace/marketplace/about-app-review)

## Reihenfolge bei knapper Zeit

Der nächste Meilenstein ist **ein belegter sicherer Export aus der eigenständigen Testbereitstellung
für ein echtes 20-Seiten-Dokument**. Parallel die auffälligen Trennungen der
Sprachprüfung im Satzzusammenhang bewerten. Anschließend den Typografievergleich mit aktuellem Desktop-Word
und gleicher Schrift wiederholen, dann Testgruppe und Marketplace.
Weitere Sprachpakete jeweils nach eigener Prüfung freigeben. Ein automatischer Sprachdetektor,
Live-Trennung beim Tippen, ein Word-Werkzeug und ein großer Sprachenkatalog können warten.
