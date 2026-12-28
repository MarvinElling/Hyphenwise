# Wortfugen, Namen und PDF-Prüfung in Google Docs

26. Dezember 2026 · Privates Google-Workspace-Add-on · Zwölf Läufe der neuen Stichprobe und sieben Dokumenttests

## Was sich am Zeilenende geändert hat

Die drei Testdokumente enthielten je 400 Zusammensetzungen, 200 Personen- und 200 Ortsnamen sowie 400 Kontrollen. Das Platzangebot wurde so gewählt, dass eine Trennung wahrscheinlich ist. Jede Zeile wurde vor und nach der Änderung desselben Sprachkerns geprüft. Die Zahlen zeigen **tatsächlich gesetzte und im PDF beobachtete Striche**. Die beiden kompakten Läufe sind direkt vergleichbar. Die rechte Spalte zeigt den heutigen Standardmodus.

| Merkmal | Bisher kompakt | Neu kompakt | Neu ausgewogen |
|---|---:|---:|---:|
| Deutsche Wortfuge getroffen | 400/400 | 399/400 | 399/400 |
| US-Wortfuge getroffen | 347/400 | 358/400 | 358/400 |
| Britische Wortfuge getroffen | 350/400 | 372/400 | 372/400 |
| Deutsche Namen getrennt | 359/400 | 85/400 | 76/400 |
| US-Namen getrennt | 269/400 | 17/400 | 14/400 |
| Britische Namen getrennt | 263/400 | 14/400 | 12/400 |
| Kontrollen getrennt, Deutsch | 400/400 | 400/400 | 399/400 |
| Kontrollen getrennt, US | 362/400 | 360/400 | 350/400 |
| Kontrollen getrennt, UK | 362/400 | 360/400 | 351/400 |

Von den 200 Namen mit einem ausdrücklichen Kontextsignal pro Variante trennte die Ausgangsversion 178, 142 und 130. In beiden neuen Modi waren es jeweils **0 von 200**. Die Signale waren „Dr.“, „Stadt“ und „city of“. Die übrigen 200 Namen pro Variante standen ohne solche Hinweise. Für Deutsch blieben davon im kompakten Modus 115 und im ausgewogenen Modus 124 ganz. Diese Restlücke ist erheblich. Die Vorschau erlaubt deshalb, weitere Wörter vor der Freigabe mit einem Klick im ganzen Dokument zu schützen.

Bei den deutschen Komposita blieb ein Wort ganz. Im kompakten US-Test wurden neben 358 passenden Fugen 38 Wörter ganz gelassen und vier anders getrennt, darunter ein Strich direkt neben der Fuge. Im britischen Test blieben 28 ganz. Eine andere Trennstelle kann innerhalb eines Bestandteils zulässig sein. Die Referenz zur Wortbildung erlaubt darüber allein kein Urteil.

Die deutschen Kontrollwörter zeigten im neuen kompakten Lauf keine Abweichung zur Wortliste. Bei den 360 tatsächlich getrennten englischen Kontrollen standen 11 US- und 82 britische Stellen nicht in Moby. Schon im vorherigen Stand waren es 11 und 82. Moby ist keine britische Normquelle. Diese Abweichungen bleiben prüfbedürftig.

## Unabhängigkeit und Grenzen

Die Zielzeilen wurden vor der Änderung festgelegt und auf denselben Arbeitskopien mit identischer Eingangs-PDF wiederholt. Pro Variante sind alle 1.200 Wortformen verschieden. Die Auswahl schließt den früheren Prüfbestand und den im Ziehskript definierten Projektbestand aus. Die englischen Varianten teilen Namen und Kontrollen, ihre Komposita können überlappen. Aus 3.600 Fällen lassen sich keine 3.600 voneinander unabhängigen Wörter ableiten. Die Tests erzwingen Platzmangel in kurzen Absätzen. Häufigkeiten in echten Briefen, Büchern oder Abschlussarbeiten können deutlich anders ausfallen.

Deutsche Sollfugen benötigen eine explizite Wortbildungsanalyse, zwei passende Glieder und eine dort angegebene Trennstelle. Die englischen Fugen stammen aus [LADEC](https://doi.org/10.7939/r3-dyqx-9b36). Die Namen werden über Bedeutungsangaben aus [Wiktionary über Kaikki](https://kaikki.org/dewiktionary/rawdata.html) ausgewählt, für Englisch zusätzlich mit [Moby](https://www.gutenberg.org/cache/epub/3204/pg3204-images.html) abgeglichen. Der Namensindex im Produkt stammt aus anderen Quellen. Einträge können sich natürlich überschneiden. Der Abgleich mit den Quellen ersetzt kein zweites sprachkundiges Urteil.

Der zusätzliche [Vergleich gegen die ältere Stichprobe](../../spike/stufe-0/audit/language/regression.md) prüft unabhängig vom Zeilenplatz die angebotenen Stellen. Von 1.200 englischen Fugen pro Variante steigen die Treffer von 1.064 auf 1.101 in US und von 1.060 auf 1.116 in UK. Bei 2.200 deutschen Wörtern außerhalb der Namengruppe fallen elf belegte und eine unbelegte Stelle weg. Acht reguläre deutsche Wörter bleiben neu ganz. Die deutschen 1.200 Zielstellen dieser älteren Probe sind keine gesonderte Wortfugenreferenz.

## Verifikation und Zeitmessung

| Build und Profil | Sprache | Vorprüfung | Setzen mit PDF | Rücknahme | Striche gesamt | davon in Stichprobe |
|---|---|---:|---:|---:|---:|---:|
| e4be8830 kompakt | de-DE | 13,6 s | 33,7 s | 30,7 s | 1.187 | 1.159 |
| e4be8830 kompakt | en-US | 16,7 s | 31,8 s | 26,9 s | 983 | 983 |
| e4be8830 kompakt | en-GB | 14,6 s | 34,3 s | 28,1 s | 992 | 975 |
| e5a33834 kompakt | de-DE | 19,1 s | 37,1 s | 18,2 s | 912 | 884 |
| e5a33834 kompakt | en-US | 18,1 s | 28,5 s | 21,6 s | 739 | 739 |
| e5a33834 kompakt | en-GB | 20,1 s | 34,0 s | 20,6 s | 763 | 746 |
| 4ba92182 ausgewogen | de-DE | 20,6 s | 32,9 s | 21,8 s | 897 | 874 |
| 4ba92182 ausgewogen | en-US | 17,8 s | 31,7 s | 27,7 s | 724 | 724 |
| 4ba92182 ausgewogen | en-GB | 18,7 s | 39,2 s | 24,9 s | 747 | 735 |

Die Zeiten sind Einzelwerte aus drei gleichzeitig geöffneten Docs-Fenstern. Die kurze Schutzlistenprobe in Deutsch ergab nacheinander 912, 911 und wieder 912 geplante Stellen. Die Tabelle verwendet den letzten freigegebenen Plan. Die 52, 52 und 53 Seiten enthielten neben der schmalen Probe normale Testabsätze. Letztere zählen nur in der Gesamtspalte. Sprachlich gemischte Absätze außerhalb der Probe wurden teilweise übersprungen.

In den sechs neuen Vergleichsläufen lagen alle **4.782** gesetzten Striche am Zeilenende. Die eigenständige Prüfung hat die Marker in Docs, die PDF-Positionen, die extrahierten Wörter und nach der Rücknahme die vollständige Tabstruktur verglichen. Alle drei Ausgangs-PDFs waren nach jeder Rücknahme bytegleich. Auch das anschließende Entfernen der eingefügten Prüfzeilen hat alle drei früheren Tabstrukturen und PDF-Dateien exakt wiederhergestellt.

## Abschluss mit normalen Testdokumenten

Der private Build **dbeba005** enthält die zusätzliche Prüfung der PDF-Metadaten unmittelbar vor Linkausgabe. Die Arbeitskopien mit zwei und 25 Seiten wurden ohne die 1.200 Prüfzeilen erneut über die Workspace-Karte geöffnet. Die Originale blieben in Revision, Inhalt und Änderungszeit unverändert.

| Vorher | Vorprüfung | Geplant | Automatisch entfernt | PDF-bestätigt | Nachher | Setzen mit Prüfung | Rücknahme |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2 Seiten | 5,2 s | 23 | 0 | 23 | 2 Seiten | 8,9 s | 6,3 s |
| 25 Seiten | 10,4 s | 308 | 38 | 270 | 24 Seiten | 35,7 s | 10,4 s |

Beide PDFs hatten höchstens zwei getrennte Zeilen in Folge pro Absatz, keine neue Trennung am Seitenwechsel, keine unzugeordneten Marker und keine isolierten Wortreste. Die 25-seitige Kopie benötigte zwei Korrekturen und drei Exporte nach dem ursprünglichen Plan. Im langen Dokument passierten 848 von 1.118 Zeilen die Vorprüfung. Ein Ergebnis von 270 bestätigten Strichen sagt nichts über die von der Planung ausgeschlossenen Zeilen.

Nach der vollständigen Rücknahme stimmten Tabs und PDFs wieder mit den Eingaben überein. Das Add-on speicherte zwei ausdrücklich ausgelöste private Test-PDFs in Drive. Die erneut geladenen Dateien waren bytegleich mit den geprüften Exporten. Der Browser konnte den direkten Download aus dem eingebetteten Fenster nicht selbstständig nachweisen. Der Drive-Weg ist praktisch bestätigt.

## Erste Gegenprobe mit der Datenschutzfunktion

Im privaten Build **49ed4413** liefen beide Dokumente nochmals vollständig durch. Vorprüfung, Satz und Rücknahme dauerten 5,8, 7,2 und 4,4 Sekunden auf zwei Seiten. Beim langen Dokument waren es 7,5, 33,0 und 7,4 Sekunden. Die PDF-Dateien mit 23 und 270 Trennungen waren bytegleich mit den Exporten von dbeba005. Nach der Rücknahme blieben wieder keine Markierungen zurück. Beide Tabstrukturen und Ausgangs-PDFs waren identisch. Bei den zwei Originalen blieben Inhalt, Änderungszeit und Revision über das gesamte Testfenster unverändert.

Die Datenschutzaktion war vor der Bestätigung und während des Laufs gesperrt. Sie war nur bei sauberer Kopie auswählbar. Im Live-Test wurde die Bestätigung wieder abgewählt. Das tatsächliche Entfernen der Zuordnung, ältere und konkurrierende Kopien sowie abgebrochene Aktualisierungen wurden mit simulierten Google-Diensten getestet.

[Aggregierte Messungen und Positionsprüfsummen](../../spike/stufe-0/audit/language/fresh-runs.json) · [Prüfverfahren](../../spike/stufe-0/audit/language/README.md) · [Einschränkungen für die Veröffentlichung](../FREIGABE.md)

## Zusätzliche Prüfung möglicher Familiennamen

Der private Build **cfc24b88** hat die gleichen drei Eingangs-PDFs noch einmal verarbeitet. In der Vorschau wurde die zweite Namensprüfung gestartet. Dafür liefert das Add-on auf Anfrage ein festes Verzeichnis mit 389.976 Schreibweisen aus [Wikidata Names](https://names.toolforge.org/). Die Abfrage hat keine Parameter. Die Seitenleiste vergleicht ausschließlich bereits geplante Trennungen lokal mit der Liste. Für diese Gegenprobe wurden absichtlich alle Vorschläge übernommen, auch bekannte Mehrdeutigkeiten. Die vorangehenden Messungen im Standardprofil bleiben davon unberührt.

| Wert je 1.200 Testfälle | Deutsch | US | UK |
|---|---:|---:|---:|
| Vorschläge insgesamt | 52 | 10 | 8 |
| Davon Personen / Orte | 35 / 6 | 8 / 0 | 6 / 0 |
| Davon Komposita / Kontrollwörter | 9 / 2 | 0 / 2 | 0 / 2 |
| Getrennte Personennamen ohne Hinweis, vorher → danach, je 100 | 54 → 19 | 8 → 0 | 6 → 0 |
| Getrennte Ortsnamen ohne Hinweis, vorher → danach, je 100 | 22 → 16 | 6 → 6 | 6 → 6 |
| Exakte Wortfugen von 400, vorher → danach | 399 → 390 | 358 → 358 | 372 → 372 |
| Bestätigte Trennungen in den Testzeilen | 822 | 714 | 727 |
| Bestätigte Trennungen im ganzen Dokument | 845 | 714 | 739 |
| Erste und zweite Vorprüfung in Sekunden | 16,3 / 16,8 | 18,3 / 15,2 | 15,7 / 12,0 |
| Setzen und PDF-Prüfung in Sekunden | 32,9 | 41,1 | 30,6 |
| Erfolgreiche Rücknahme in Sekunden | 28,7 | 30,6 | 39,3 |

Der automatische Kontextschutz ließ alle 600 Fälle mit explizitem Hinweis erneut ganz. Die zusätzliche Auswahl hat exakt die 70 markierten Vorschläge aus dem Umbruch entfernt. 55 betrafen Namen, die übrigen 15 reguläre Wörter. Diese Anteile gelten für eine Stichprobe mit künstlich hohem Namensanteil. In normaler Prosa kann der Anteil mehrdeutiger Treffer deutlich höher liegen. Die Übernahme bleibt deshalb freiwillig. Die aufgeführten Wörter sind keine neue unabhängige Stichprobe gegenüber den vorherigen neun Läufen. [Positionsnachweis](../../spike/stufe-0/audit/language/review-runs.json) · [Nachprüfung](../../spike/stufe-0/audit/language/review-report.js)

Bei der Rücknahme blieben die ersten Aufrufe im deutschen und US-Dokument unbestätigt. Im Ausführungsprotokoll waren zu diesem Zeitpunkt keine passenden Aufrufe sichtbar. Beim deutschen Dokument ergab der separate Vergleich exakt dieselbe Revision und alle 845 gesetzten Markierungen. Eine eindeutige technische Ursache steht nicht fest. Nach erneutem Öffnen der Seitenleisten hat das Add-on die gespeicherten Läufe erkannt. Die drei Rücknahmen wurden auf dem jeweils bestätigten Stand ausgeführt. Die Tabelle nennt die erfolgreichen Laufzeiten ohne die Zeit für Neustarts. Anschließend waren die PDF-Dateien und Tabstrukturen der drei Eingaben identisch. Nach Entfernen der Testabsätze entsprachen die vier Arbeitskopien ihren Ausgangsständen.

## Schlussprüfung der Bedienung und Sicherheit

Mit **cfc24b88** wurden im kurzen Dokument 23 von 23 Trennungen bestätigt. Das lange Dokument behielt 270 von 308 geplanten Trennstellen auf 24 Seiten. Die PDF-Prüfsummen stimmten mit den zwei vorigen Fassungen überein. Vorprüfung, Satz und Rücknahme dauerten 6,8 / 9,9 / 6,6 Sekunden und 10,2 / 37,0 / 10,4 Sekunden. Die Bereinigung zeigte vor dem Lauf fünf geschützte Zuordnungen. Nach vollständiger Rücknahme war aus dem anderen Dokument ein Beleg verfügbar. Ohne gesonderte Zustimmung blieb das Entfernen deaktiviert. Im echten Konto wurde kein Beleg gelöscht.

Die letzte private Fassung **ecde0754** verwendet denselben Server und ergänzt die Bestätigungssperre in der Oberfläche. Auf der deutschen Stichprobe wurde zunächst eine Zustimmung erteilt. Der Start der Namensprüfung nahm sie sofort zurück und sperrte das Setzen. Nach den 52 Treffern war eine neue Zustimmung nötig. Bei 499 vorgegebenen Schutzwörtern war die Sammelauswahl gesperrt. Ein einzelner Treffer belegte den freien Platz und verwarf den alten Plan. Für diesen Grenztest wurden keine Trennungen gesetzt. Die künstliche Liste und die Testabsätze wurden wieder entfernt.

Der erneute vollständige 25-Seiten-Lauf mit **ecde0754** benötigte 10,3 / 37,2 / 11,8 Sekunden. Die zwei Nachprüfungen nahmen 31 und sieben Trennungen zurück. Das PDF mit 270 bestätigten Trennungen hatte dieselbe SHA-256-Prüfsumme wie zuvor. Der erneute Drive-Export nach Entfernung sämtlicher Trennungen war bytegleich mit der Eingabe. Abschließend blieben bei beiden Originalen Inhalt, Revision und Änderungszeit unverändert. Laufzeiten sind Einzelmessungen in derselben Umgebung. Sie hängen auch von Google und der Verbindung ab.
