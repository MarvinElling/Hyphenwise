# Zeilenumbruch in Google Docs im Vergleich mit Word und LibreOffice

26. Dezember 2026 · Privates Google-Workspace-Add-on · Build `e4be8830` · [Testanleitung](../../spike/stufe-0/TEST-ADDON.md)

**Empfehlung für die Beta** ist „Ausgewogen“. Auf der langen deutschen Testkopie
blieb der Seitenumfang gegenüber „Kompakt“ gleich. Die längste Serie sank von sechs
auf zwei getrennte Zeilen. Alle sieben Trennungen am Seitenwechsel entfielen.
„Kompakt“ ließ weniger große Wortabstände und war schneller. Ein allgemeiner
Qualitätsvorsprung vor Word oder Writer ist mit dieser Stichprobe nicht belegt.

## Derselbe Absatz aus drei echten Docs-PDFs

Die Ausschnitte stammen von Seite 1 der kurzen synthetischen Testkopie.
Alle drei Versionen brauchen sechs Zeilen. In der zweiten Zeile fällt der Unterschied
zwischen den Wortabständen besonders auf.

**Google Docs ohne Zusatz**

![Blocksatz mit großen Lücken in der zweiten Zeile](2026-12-26-before.png)

**Hyphenwise · Ausgewogen**

![Der Umbruch zwischen Siebziger und jahren lässt die nächste Zeile ohne Trennung enden](2026-12-26-balanced.png)

**Hyphenwise · Kompakt**

![Drei aufeinanderfolgende Trennungen in den Zeilen zwei bis vier](2026-12-26-compact.png)

## Vier identische deutsche Absätze

Die Vorlage ist der [Referentenentwurf des Bundesgesundheitsministeriums vom 6. September 2024, Seiten 1 und 2](https://www.bundesgesundheitsministerium.de/fileadmin/Dateien/3_Downloads/Gesetze_und_Verordnungen/GuV/P/Kabinettvorlage_Pflegefachassistenzeinfuehrungsgesetz.pdf).
Laut PDF-Metadaten waren Ersteller und Produzent Microsoft Word 2019. Ausgewertet wurden
vier vollständige Absätze mit zusammen 6.048 Zeichen einschließlich Leerzeichen.
Absatzgrenzen und feste Bindestriche blieben erhalten. Gegenübergestellt sind genau
diese Absätze. Das übrige Material der Docs-Testkopie fließt hier nicht ein.

| Ausgabe | Zeilen | Trennungen | Längste Folge | Wortteil unter 3 Buchstaben | Abstände über 2× | P95 |
|---|---:|---:|---:|---:|---:|---:|
| Google Docs ohne Zusatz | 77 | 0 | 0 | 0 | 258 von 666 (38,7 %) | 3,65× |
| Hyphenwise Ausgewogen | 75 | 26 | 2 | 0 | 29 von 694 (4,2 %) | 1,96× |
| Hyphenwise Kompakt | 75 | 39 | 7 | 10 | 0 von 711 | 1,72× |
| LibreOffice Writer 24.2.7.2 | 75 | 24 | 2 | 0 | 83 von 692 (12,0 %) | 2,55× |
| Word 2019, vorhandener Export | 72 | 30 | 7 | 3 | 0 von 697 | 1,26× |

P95 ist die Grenze, die 95 % der gemessenen Abstände höchstens erreichen. Der Faktor
bezieht sich auf ein gewöhnliches Arial-Leerzeichen. Ein kleinerer Wert zeigt weniger
große Lücken. Zu enge Abstände können ebenfalls stören. Im Word-PDF lagen 144 von
697 Abständen unter dem 0,75-Fachen, in den vier anderen Ausgaben keiner. Bei Writer
lag der Median mit 1,33× günstiger als bei „Ausgewogen“ mit 1,48×. Writer hatte
zugleich mehr sehr große Lücken. Die Messung trifft keine Aussage darüber, welche
Variante Menschen schneller oder lieber lesen.

**Vergleichbarkeit.** Alle Absätze stehen im Blocksatz, die Schriftgröße beträgt
11,2 pt. Die Sollbreite von 439,25 pt entspricht dem Word-Satzspiegel. Die tatsächlich
gemessenen mittleren Zeilenbreiten (Median ohne Schlusszeilen) reichen von 438,82 bis
439,16 pt. Word verwendet Arial, Google Docs ArialMT. Writer erhielt Arial als Vorgabe
und bettete auf diesem Linux-System Liberation Sans ein. Writer verwendete das
deutsche Wörterbuch, automatische Trennung, mindestens drei Buchstaben links und
rechts sowie höchstens zwei aufeinanderfolgende Trennungen.

Auf diesem Rechner war kein Word-Desktopclient verfügbar. Die Absatz- und
Trenneinstellungen des vorhandenen Word-PDFs sind unbekannt. Ob manuell nachgeholfen
wurde, ist offen. Auch die Seitenaufteilung und das übrige Dokument unterscheiden
sich. Deshalb wird der Seitenwechsel nur innerhalb der identischen Docs-Kopien
bewertet. Ein Vergleich mit aktuellem Desktop-Word unter kontrollierten Bedingungen
bleibt offen. [Einstellungen in Word](https://support.microsoft.com/en-us/word/control-hyphenation) · [Einstellungen in Writer](https://help.libreoffice.org/latest/en-GB/text/swriter/01/05030200.html?DbPAR=WRITER)

## Englisch

Gleiche [18 synthetische Absätze](../../spike/stufe-0/fixtures/english.txt), 11 pt,
Blocksatz, 451,28 pt Satzbreite. Pro Lauf wurde genau eine Sprachvariante gewählt.
Die englischen Beispiele wurden für sprachliche Unterschiede zusammengestellt.
Sie sind keine repräsentative Stichprobe englischer Texte.

| Ausgabe | Zeilen | Trennungen | Abstände über 2× | P95 |
|---|---:|---:|---:|---:|
| Google Docs ohne Zusatz | 38 | 0 | 48 von 279 | 2,22× |
| Hyphenwise Ausgewogen, US | 37 | 13 | 0 von 280 | 1,73× |
| Writer, US | 37 | 14 | 0 von 281 | 1,67× |
| Hyphenwise Ausgewogen, UK | 37 | 12 | 0 von 279 | 1,73× |
| Writer, UK | 37 | 13 | 0 von 280 | 1,63× |

Writer hatte in beiden Varianten einen etwas niedrigeren P95 und trennte jeweils
einmal mehr. Bei allen vier gesetzten Ausgaben endete höchstens eine Zeile pro
Absatz mit einer Trennung. Die [erwarteten englischen Stellen](../../spike/stufe-0/fixtures/english-balanced.json)
sind einzeln gegen das jeweilige Sprachpaket und die Docs-PDFs geprüft.
Für diese Texte liegt keine Word-Ausgabe vor.

## Der 25-Seiten-Test in Docs

65 geeignete Absätze mit ursprünglich 848 von 1.118 PDF-Zeilen. Die übrigen Zeilen
umfassen unter anderem Überschriften, Fußnoten und Kopfzeilen. Die Zeilenzahlen
zählen alle geeigneten Absätze. Für die Abstände zählen nur Blocksatzzeilen ohne
die letzte Zeile pro Absatz.

| Ausgabe | Seiten | Zeilen | Neue Striche | Serien ab 3 | Längste Folge | Am Seitenende | Abstände über 2× | P95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Docs ohne Zusatz | 25 | 848 | 0 | 0 | 0 | 0 | 1.815 von 3.233 | 8,75× |
| Ausgewogen | 24 | 806 | 270 | 0 | 2 | 0 | 775 von 3.423 | 3,17× |
| Kompakt | 24 | 798 | 410 | 56 | 6 | 7 | 215 von 3.501 | 2,09× |

„Ausgewogen“ schließt hier deutlich weniger große Lücken als „Kompakt“. Die
Obergrenze von zwei Trennungen in Folge und die Mindestlängen schränken den
verfügbaren Umbruch ein. Für sehr enge Spalten sollte man beide Ergebnisse prüfen.

## Acht Läufe in der privaten Testbereitstellung

Gemessen in der echten Add-on-Seitenleiste. Die Zeiten sind Einzelwerte in Sekunden
und enthalten die Google-Aufrufe. Mehrere Kopien waren parallel geöffnet. Die
Setzzeit umfasst alle Korrekturen und die Kontrolle des zuletzt erzeugten PDF.
Die Vorprüfung wird beim Bestätigen wiederverwendet.

| Arbeitskopie | Modus | Geprüft / geplant | Längste Folge | Seitenwechsel | Vorprüfung | Setzen | Entfernen |
|---|---|---:|---:|---:|---:|---:|---:|
| Deutsch, 2 Seiten | Ausgewogen | 23 / 23 | 2 | 0 | 4,35 | 6,36 | 4,19 |
| Deutsch, 2 Seiten | Kompakt | 28 / 28 | 4 | 0 | 4,75 | 6,97 | 4,48 |
| Deutsch, 25 Seiten | Ausgewogen | 270 / 307 | 2 | 0 | 7,58 | 35,73 | 7,62 |
| Deutsch, 25 Seiten | Kompakt | 410 / 410 | 6 | 7 | 9,14 | 14,04 | 8,66 |
| Englisch, US | Ausgewogen | 13 / 13 | 1 | 0 | 3,58 | 6,50 | 4,72 |
| Englisch, UK | Ausgewogen | 12 / 12 | 1 | 0 | 4,34 | 6,57 | 3,71 |
| Deutsche Vergleichskopie, vollständig | Ausgewogen | 47 / 49 | 2 | 0 | 4,04 | 13,07 | 3,89 |
| Deutsche Vergleichskopie, vollständig | Kompakt | 67 / 67 | 7 | 3 | 5,32 | 8,90 | 4,19 |

Die Vergleichskopie enthält die vier Word-Absätze zusätzlich zum kurzen
Testdokument. Die englische Kopie enthält auch deutschen Kontrolltext.
Im langen Lauf plante der Browser 0,81 s im ausgewogenen und 1,04 s im kompakten
Modus. Der größere Unterschied in der Gesamtdauer kommt von zwei weiteren
Schreib- und Exportzyklen für die Seitenwechsel. Das sind keine stabilen
Geschwindigkeitswerte über Geräte oder Konten hinweg.

Bei allen acht Läufen stimmte die SHA-256-Prüfsumme des freigegebenen PDF mit dem
separaten Drive-Export überein. Alle **870** verbliebenen Markierungen lagen an
Zeilenenden. Keine stand allein mit einem Wortteil in einer Zeile. Nach dem
Entfernen waren die Tab-Daten einschließlich aller Textläufe und Formatierungen
sowie der mit Poppler ausgelesene PDF-Text mit Layout wieder gleich. Beide
geschützten Quellen behielten Revision, Inhalt und Änderungszeit. Die zusätzliche
private Vergleichskopie wurde nach dem Versuch von den Vergleichsabsätzen befreit
und gegen ihren anfänglichen Tab-Inhalt geprüft. Ein manueller Browserdownload
ist durch den Prüfsummenvergleich nicht abgedeckt.

**Fehlerbeobachtung im Vorlauf** mit Build `20f8af63`. Nach einer ersten Korrektur
verblieben drei Seitenwechsel bei 277 Strichen. Beim Entfernen meldete die
Seitenleiste einmal einen unbekannten Status. Die Kontrolle über Drive fand alle
277 Markierungen unverändert. Nach erneutem Öffnen erkannte das Add-on den
gespeicherten Lauf und entfernte alle 277 überprüfbar. Die Ursache des
Statusfehlers ist offen. Der finale Build hat alle acht Rücknahmen bestätigt.

## Was die Optimierung leistet

- Der [Absatzplaner](../../spike/stufe-0/src/typography.js) vergleicht per dynamischer
  Programmierung natürliche Umbrüche und Stellen aus dem gewählten Sprachpaket.
  Er bewertet im Blocksatz die Dehnung der Wortzwischenräume, im Flattersatz den
  freien Rand. Sehr kurze Schlusszeilen und Trennfolgen kosten Punkte. Eine kurze
  Liste typischer Wortbestandteile gibt einen Bonus für wahrscheinliche Fugen.
  Diese Heuristik ersetzt keine morphologische Analyse.
- Drei Buchstaben je Teil und höchstens zwei neu getrennte Zeilen in Folge pro
  Absatz sind Grenzen im Standardprofil. Die Messung berücksichtigt Normalisierung
  für die Mindestlängen und behält die ursprünglichen UTF-16-Positionen bei.
  Geschützte Wörter bleiben gesperrt. Der Umbruch mit echten Strichen muss an
  beiden angenommenen Satzrändern zur Simulation passen.
- Der erste Entwurf vermeidet die bisherigen Seitenenden. Verschiebt Docs sie,
  berechnet der Planer eine Teilmenge der verifizierten eigenen Striche neu.
  Jede Korrektur prüft die Revision, entfernt nur eigene Bereiche und löst einen
  neuen Export aus. Nach höchstens drei Korrekturen werden eventuell verbleibende
  Seitenwechsel gemeldet. Eine Überschreitung der Seriengrenze oder ein
  Revisionskonflikt sperrt das PDF.
- `compactCount` ist der Vergleichsplan. `omitted` zählt seine Positionen, die im
  ausgewogenen Entwurf fehlen. An anderen Stellen können neue Trennungen entstehen.
  Auf dem langen Dokument wurden von 410 kompakten Positionen 302 ausgelassen und
  199 andere gewählt. So entstand der Plan mit 307 Stellen. Weitere 37 wurden
  bei der Seitenkorrektur zurückgenommen. `verifiedShare` misst den bestätigten
  Anteil des Entwurfs. Die bisherige technische Abdeckung gilt nur für „Kompakt“.
- Die Freigabe bezieht sich ausschließlich auf das geprüfte PDF. Nach Text- oder
  Formatänderungen können die echten Bindestriche im Dokument anders stehen.

## Reproduktion

Alle 99 automatisierten Tests bestanden. Ein zusätzlicher Test mit 1.500
zufällig erzeugten Absätzen je Profil und einem zweiten Umbruchmodell prüfte
2.628 ausgewogene und 3.855 kompakte Trennungen. Die Stichprobe enthält
verschiedene Spaltenbreiten, Ligaturen, Unterschneidung und feste Bindestriche.
Absätze mit erzwungenem Umbruch innerhalb eines überbreiten Wortes dürfen
ausgelassen werden. Die [bekannten sprachlichen Auslassungen](2026-12-25-sprachen.md)
bleiben bestehen. Der Typografie-Test prüft die Auswahl unter zulässigen Stellen.

Unter [spike/stufe-0](../../spike/stufe-0/ANLEITUNG.md) ausführen. Für lokale Node-Tests ist
kein Google-Zugang erforderlich. Für neue Live-Exporte die [Testanleitung](../../spike/stufe-0/TEST-ADDON.md)
verwenden. Alle Dokumentstände in einem privaten Ordner außerhalb der Versionsverwaltung speichern.

```bash
node --test tests/*.test.js
ABSAETZE=1500 STARTWERT=2 node --test tests/random.test.js
node audit/layout.js
node audit/layout.js --docs "$DIR/vorher.json" "$DIR/gesetzt.json" "$DIR/entfernt.json" \
  "$DIR/vorher.pdf" "$DIR/gesetzt.pdf"
node audit/roundtrip.js "$DIR/vorher.json" "$DIR/gesetzt.json" "$DIR/entfernt.json" \
  "$DIR/vorher.pdf" "$DIR/gesetzt.pdf" "$DIR/entfernt.pdf"
```

Der [Docs-Vergleich](../../spike/stufe-0/audit/layout.js) misst den Vorschub
jedes internen Leerzeichens bis zum nächsten Zeichen relativ zum Nennwert der
eingebetteten Schrift. Der [programmübergreifende Vergleich](../../spike/stufe-0/audit/compare-layout.py)
nutzt für alle fünf Ausgaben dieselbe zweite Methode. PyMuPDF gruppiert die
Zeichen nach Grundlinie und ordnet sie dem vorgegebenen Text ohne Leerzeichen zu.
Die Leerzeichen des Ausgangstexts bestimmen, wo gemessen wird. Der Abstand vom
Ende des vorigen Zeichenvorschubs zum Ursprung des nächsten Zeichens wird durch
0,278 Geviert geteilt. Das ist eine Näherung für Arial und Liberation Sans. Die
Messung erfasst weder die sichtbare Kontur der Zeichen noch die Leserpräferenz.
Beide Verfahren schließen Absatzschlusszeilen aus und berechnen P95 nach Rang.

Der Word-Test erwartet die oben verlinkte PDF-Datei mit SHA-256
`e624ace1db0b64a19660781a3733e728c82969d40d5331ad7ff3fb1b54fee545`.
Auf den Seiten 1 und 2 wurden die Textblöcke 6 und 7 sowie 4 und 5 ausgewählt
(jeweils ab null gezählt). Der Quelltext wird lokal aus dem PDF gewonnen.
Die Vergleichsdateien sind nicht Teil des Repositorys.

Verwendet wurden PyMuPDF 2.3, LibreOffice Writer 24.2.7.2 mit Python-UNO sowie die
Ubuntu-Wörterbücher `hyphen-de` und `hyphen-en-gb` in Version `1:24.2.1-1` und
`hyphen-en-us` in Version `2.8.8-7build3`. Der [Writer-Export](../../spike/stufe-0/audit/writer.py)
startet ein isoliertes temporäres Profil und legt je Eingabe ein neues PDF an.
`$DICT` enthält die drei Dateien `hyph_de_DE.dic`, `hyph_en_US.dic`, `hyph_en_GB.dic`.

```bash
python3 audit/compare-layout.py --word "$DIR/word.pdf" --save-spec "$DIR/de.json"
python3 audit/compare-layout.py --english en-US --save-spec "$DIR/us.json"
python3 audit/compare-layout.py --english en-GB --save-spec "$DIR/gb.json"
/usr/bin/python3 audit/writer.py --dict "$DICT" "$DIR/de.json" "$DIR/us.json" "$DIR/gb.json"
python3 audit/compare-layout.py --word "$DIR/word.pdf" "$DIR/de.pdf" \
  "$DIR/docs.pdf" "$DIR/ausgewogen.pdf" "$DIR/kompakt.pdf"
python3 audit/compare-layout.py --english en-US "$DIR/us.pdf" "$DIR/docs-us.pdf"
python3 audit/compare-layout.py --english en-GB "$DIR/gb.pdf" "$DIR/docs-gb.pdf"
```

Für die deutsche Docs-Messung die vier Absätze aus dem Feld `text` in einer
separaten, entbehrlichen Arbeitskopie vor dem ersten normalen Absatz einfügen.
Arial 11,2 pt, Blocksatz, A4 und 72 pt Seitenränder mit 12,02559 pt rechtem
Absatzeinzug ergeben die Zielbreite. Die englische Messung nutzt die unveränderte
[Sprachtestkopie](../../spike/stufe-0/TEST-ADDON.md). Für den nächsten Vergleich
ein aktuelles Word mit protokollierter automatischer Silbentrennung, derselben
Schriftdatei und identischen Absatzeinstellungen einsetzen. Zusätzlich sind
unabhängige Blindbewertungen an längeren realen Texten nötig.
