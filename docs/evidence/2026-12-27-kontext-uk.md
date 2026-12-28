# Unbekannte Namen und britische Trennstellen

27. Dezember 2026 · Hyphenwise 0.1.0-rc.3 · [Messwerte aus Docs](../../spike/stufe-0/audit/language/context-runs.json) · [Druckvergleich](../../spike/stufe-0/audit/language/uk-modern-results.json) · [Nachbau](../../spike/stufe-0/audit/language/README.md)

**Empfehlung für die private Erprobung.** Bei Fließtext die automatische Erkennung und die Wortvorschau verwenden. Für Namenslisten kann man unter **Wörter schützen** alle Wörter mit großem Anfangsbuchstaben schützen. Deutsch verliert damit auch zahlreiche nützliche Trennungen bei Substantiven. Das britische Paket deckt einige weitere belegte Zeilenenden ab. Für ein allgemeines Qualitätsurteil über britisches Englisch reicht die Stichprobe noch nicht aus.

## Wie die Erkennung arbeitet

Ein eindeutiger Hinweis wie „Dr.“ oder ein ausgefülltes Familiennamensfeld kann weitere identisch geschriebene Namen vor und nach der betreffenden Stelle schützen. Hyphenwise sammelt solche Hinweise einmal je Prüfung aus geeigneten Absätzen. Übersprungene, überlange und als fremdsprachig erkannte Absätze dienen nicht als Quelle. Der Vergleich berücksichtigt Großschreibung und kanonisch äquivalente Unicode-Schreibweisen. Die Dokumentindizes bleiben unverändert.

Der Namensbestand dieser Prüfung bleibt im Arbeitsspeicher der Seitenleiste. Er wird weder als Wortliste an einen Dienst geschickt noch in den Diagnosebericht übernommen. Eine neue Prüfung baut ihn erneut auf. Eine einzelne Initiale, eine Jahreszahl und eine Anrede können auch andere Bedeutungen haben. Solche Hinweise werden nicht auf das gesamte Dokument übertragen. Weder „Frau Sommer“ noch „Dr. Müller“ sperrt allein die Verwendung des gleich geschriebenen gemeinen Substantivs an anderen Stellen. Das bleibt eine Heuristik.

## Sechs Durchläufe mit der endgültigen Testfassung

Der private Build `8bf000c3` wurde im Apps-Script-Editor nach dem Speichern erneut ausgelesen und vollständig mit der erzeugten Seitenleiste verglichen. Das Manifest und der Servercode blieben gegenüber RC2 bytegleich. Die drei privaten Arbeitskopien enthielten je 412 hinzugefügte schmale Absätze. Das Profil war immer **Ausgewogen**. Die beiden englischen Varianten erhielten dieselben Prüfzeilen. Die übrigen Absätze der Arbeitskopien unterscheiden sich.

| Sprache | Schutz aller Großanfänge | PDF-Seiten | Markierungen im gesamten Dokument | Davon innerhalb der 412 Zeilen | Setzen mit PDF-Prüfung |
|---|---|---:|---:|---:|---:|
| Deutsch | aus | 19 | 126 | 103 | 15,2 s |
| Deutsch | an | 19 | 6 | 0 | 18,4 s |
| US | aus | 19 | 242 | 242 | 16,4 s |
| US | an | 19 | 159 | 159 | 18,6 s |
| UK | aus | 20 | 240 | 228 | 16,9 s |
| UK | an | 20 | 162 | 150 | 14,2 s |

Die Zeiten stammen aus der Seitenleiste, ohne Öffnen, Vorprüfung und Rücknahme. Sie beziehen sich auf je eine Messung pro Einstellung. In allen 2.472 Prüfzeilen stimmten die geplanten und tatsächlich markierten Positionen der aktuellen Fassung überein. Kein Prüfabsatz wurde ausgelassen. Außerhalb der Stichprobe übersprang die englische Prüfung unter anderem Absätze mit fremdsprachigen Hinweisen. Alle 935 Markierungen lagen am Zeilenende des jeweiligen Google-PDFs. Die Positionen wurden aus den tatsächlich zurückgelesenen Docs-Bereichen rekonstruiert. Ein zusätzlicher Vergleich der sichtbaren Wortfragmente nutzte Poppler. Die Prüfung der Position ist kein sprachliches Gutachten.

**Vergleich mit RC2.** Die ältere Software wurde lokal mit den identischen Eingangsdokumenten und denselben echten PDF-Exporten erneut ausgeführt. Die Spalten zu RC2 zählen geplante Trennungen. Die aktuellen Spalten zählen neue Messungen im echten Add-on. Die Fälle wurden absichtlich so gesetzt, dass eine Trennung häufig ins verfügbare Maß passt.

| Gruppe | Prüfzeilen im Standardlauf | Plan RC2 | PDF RC3 | PDF RC3 mit Zusatzschutz |
|---|---:|---:|---:|---:|
| Explizite Anker mit Dr. | 200 | 0 | 0 | 0 |
| Gleiche Namen früher oder später | 200 | 188 | 0 | 0 |
| Weitere Hinweise und Zuschreibungen | 180 | 150 | 0 | 0 |
| Zusätzliche Namen in Satzpaaren | 18 | 16 | 0 | 0 |
| Einmalig, ohne Hinweis | 120 | 105 | 105 | 0 |
| Gewöhnliche Wörter mit Großanfang | 198 | 157 | 159 | 0 |
| Englische Zeilen aus britischen Berichten | 200 | 189 | 189 | 189 |
| Gezielte englische Zeilen | 120 | 99 | 120 | 120 |

Die 598 Namenszeilen mit Hinweisen umfassen 186 unterschiedliche Schreibweisen. RC2 plante dort 354 Trennungen. Die 198 Kontrollzeilen verwenden 132 unterschiedliche Wörter. Die 200 Anker waren schon vorher geschützt. Bei den 18 zusätzlichen Kontrollwörtern blieben alle trennbaren Stellen verfügbar, 14 wurden im Layout gebraucht. Unter den isolierten Fantasienamen gab es 40 deutsche und 40 gemeinsame englische Schreibweisen. 40 deutsche, 35 US-amerikanische und 30 britische Zeilen enthielten eine Trennung im Standardmodus. Der zusätzliche Schutz ließ alle ganz. Die gleichen englischen Wörter und die Wiederholungen sind keine unabhängigen neuen Wortformen.

Nach jedem Lauf entsprachen Tabstruktur und PDF-Bytes wieder dem jeweiligen Eingang. Nach Entfernung der zusätzlichen Zeilen stimmten Text, Tabs und PDFs in allen drei Kopien mit dem Stand vor Beginn der Tests überein. Die Kopien erhielten durch die Bearbeitung neue Revisionen. Bei beiden schreibgeschützten Originalen blieben auch Revision und Änderungszeit unverändert.

### Erste Testreihe und Unterbrechungen

Vor der Nachbesserung gab es sechs abgeschlossene Läufe mit jeweils 400 Zeilen und zusammen 921 bestätigten Stellen in Build `8f4c6b21`. Die erste Reihe und die Abschlussreihe verwenden weitgehend dieselben Fälle. Ihre Trefferquoten dürfen nicht zusammengelegt werden.

Beim ersten Versuch meldeten zwei Seitenleisten vor dem deutschen und dem US-Schreibabschluss einen unbekannten Zustand. Der direkte Vergleich mit der vorherigen Revision zeigte in beiden Fällen unveränderte Dokumente und keinerlei Markierungen. Eine britische Rücknahme konnte zunächst ebenfalls nicht bestätigt werden. Die neue Sitzung erkannte die vorhandenen Markierungen. Erst nach Klärung des Zustands wurden die Vorgänge in frischen Sitzungen einzeln fortgesetzt. Die Ursache des Verbindungsproblems ließ sich nicht belegen. Es gab keinen automatischen Schreibversuch auf Verdacht. Die sechs Abschlussläufe einschließlich Rücknahme erfolgten ohne solche Unterbrechungen.

## Was der unabhängige Prüfagent gefunden hat

Die [erste Gegenprobe](../../spike/stufe-0/audit/language/independent-rc3.js) umfasst 447 synthetische Zeilen. Pro Sprache wurden 32 Namenskontexte mit jeweils sechs unbekannten, isoliert trennbaren Namen geprüft. Englisch verwendet für US und UK dieselben Fälle. Die zweite [Gegenprobe mit Satzpaaren](../../spike/stufe-0/audit/language/independent-followup.js) enthält je 16 Hinweise mit einem Namen und einem gewöhnlichen Wort. Gewertet wurde genau das bezeichnete Vorkommen, auch wenn dasselbe Wort zweimal im Satz steht.

| Test | RC2 | Endstand |
|---|---:|---:|
| Vollständig geschützte Kontexte Deutsch | 7/32 | 29/32 |
| Vollständig geschützte Kontexte Englisch je Variante | 9/32 | 31/32 |
| Trennbare Kontrollen Deutsch und Englisch | 30/32 und 30/31 | 30/32 und 30/31 |
| Beide Seiten des Satzpaars korrekt, Deutsch | 3/16 | 13/16 |
| Beide Seiten des Satzpaars korrekt, Englisch je Variante | 3/16 | 16/16 |

Beide Gegenproben wurden vor der betreffenden Prüfung festgelegt und anschließend zur Fehlerbehebung verwendet. Die Endwerte sind Regressionstests. Der erste Entwurf schützte unter anderem „Liebe Kolleginnen“, „Report by Region and Year“ und „Graduate Programme (2021)“ zu breit. Weitere Korrekturen betreffen Jahreszahlen nach echten Zuschreibungen, etwa „Written by Stillengrove (2024)“. Bei mehrdeutigen Wendungen wie „Der Entwurf stammt von …“ verbleiben Lücken. Eine freie Präposition allein ist kein zuverlässiges Namenssignal.

## Britische Druckpraxis

Als Orientierung für Präfixe, Endungen und Konsonanten dient [Abschnitt 4.2 des BSI-Leitfadens](https://www.bsigroup.com/siteassets/pdf/en/about-us/style-guide-for-british-standards-v4-2022.pdf#page=10). Das Paket deckt die acht dort verwendeten positiven Beispiele ab, einschließlich „pris-tine“. Im projektinternen britischen Worttest werden jetzt 102 von 103 vorgesehenen Stellen angeboten. „edi-tor“ ist offen. „infor-mation“ und „envi-ronment“ sind zusätzliche redaktionelle Entscheidungen anhand britischer Veröffentlichungen. [NIHR-Beispiel](https://njl-admin.nihr.ac.uk/document/download/2049362#page=12) · [Universität Glasgow Caledonian](https://researchonline.gcu.ac.uk/ws/files/92472019/92470832.pdf#page=2)

Die [22 britischen NIHR-Berichte](../../spike/stufe-0/audit/language/uk-modern-sources.json) umfassen insgesamt 2.364 PDF-Seiten. Eine Stelle zählt höchstens einmal je Wortform und Position. Zwei Poppler-Ausgaben müssen dieselbe Trennung zeigen. Das vollständige Wort muss zusätzlich ungeteilt vorkommen und im verwendeten britischen Wortbestand enthalten sein. Feste Bindestrichschreibweisen, vorhandene Testwörter und für die Gegenprobe sämtliche Entwicklungswörter wurden ausgeschlossen. Die [Aufteilung mit Prüfsummen](../../spike/stufe-0/audit/language/uk-modern-lock.json) stand vor den neuen Regeln fest.

| Teil | Dokumente | Seiten | Wortformen | Beobachtete Stellen | RC2 | RC3 |
|---|---:|---:|---:|---:|---:|---:|
| Entwicklung 2022–2024 | 8 | 1.405 | 75 | 83 | 59 | 67 |
| Gegenprobe 2025–2026 | 14 | 959 | 240 | 271 | 181 | 185 |

Die vier Gewinne in der Gegenprobe sind [collec-tive](https://njl-admin.nihr.ac.uk/document/download/2047294#page=87), [proac-tively](https://njl-admin.nihr.ac.uk/document/download/2047294#page=95), [protec-tive](https://njl-admin.nihr.ac.uk/document/download/2049362#page=12) und [respon-sibilities](https://njl-admin.nihr.ac.uk/document/download/2047835#page=25). Die Abdeckung stieg von 66,8 auf 68,3 Prozent. Die Zahl aller angebotenen Stellen stieg dabei von 485 auf 491. Ohne Beurteilung der übrigen Angebote lässt sich keine Präzision ableiten. Alle vier Gewinne waren auch im US-Paket enthalten. Bei den 13 Beobachtungen außerhalb des US-Angebots blieb UK bei fünf Treffern.

Aus der Gegenprobe wurden vor der Auswertung 100 unterschiedliche Wörter für die Testkopien ausgewählt. Im tatsächlichen Umbruch traf UK 70 der 100 beobachteten Stellen. Der RC2-Plan traf 68. US erreichte in Docs 94. Für die zusätzliche Auswahl von 20 gezielt überprüften Stellen erreichte UK 20 statt sieben Treffer. Diese Auswahl wurde dreimal identisch wiederholt. Ein Wort steht in beiden Gruppen mit unterschiedlichen Zielpositionen. Die Beobachtungen stammen aus einem Fachgebiet und einer Publikationsfamilie. Die Ergebnisse begründen keine generelle Überlegenheit einer Sprachvariante.

### Risiken und zusätzliche Kontrollen

- Von 103.286 vollständig kleingeschriebenen britischen Wortformen ab sechs Buchstaben erhielten 399 eine weitere Stelle. Der alte Konflikt „solem-nness“ entfiel zugunsten der Stammgrenze. Bei 315 Ergänzungen liegt eine alte Alternative unmittelbar daneben. 322 der 399 neuen Stellen waren mit dem US-geprägten Moby-Bestand vergleichbar und darin enthalten. Für die übrigen 77 fehlt dieser Abgleich. US änderte sich bei keiner der 103.286 Wortformen.
- Der [unabhängige Satztest](../../spike/stufe-0/audit/language/independent-uk-layout.js) prüft 12 Wörter über 120 synthetische Breiten je Profil. Keine der 2.880 Konstellationen trennte ein Wort doppelt. Bei konkurrierenden Nachbarstellen zeigt die lokale Wortprobe die Varianten einzeln an.
- Die frühere Auswertung von [21 historischen britischen Ausgaben](2026-12-26-britischer-druck.md) ließ sich nicht wiederholen. Die Quelle lieferte diesmal keine nutzbaren PDF-Dateien. Die historischen Werte bleiben auf ihrem alten Stand.
- Eine britische Fachprüfung der Alternativen, weitere Textsorten und eine menschliche Doppelbewertung bleiben offen. Die öffentliche Website bleibt bei RC2. Die Kennung `43dc6188` bezeichnet den lokal gebauten allgemeinen Kandidaten, der nicht im Marketplace installiert wurde.
