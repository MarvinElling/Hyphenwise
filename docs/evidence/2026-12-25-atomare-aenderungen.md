# Revisionsschutz und Geschwindigkeit im Google-Docs-Add-on

25. Dezember 2026 · Privates Testprojekt · [Anleitung](../../spike/stufe-0/TEST-ADDON.md) · [Vergleichslauf](2026-12-25-arbeitskopie.md)

**Ergebnis.** Auf beiden synthetischen Arbeitskopien hat Hyphenwise veraltete
Schreibaufträge abgewiesen. Die beiden geschützten Quellen behielten während und
nach den Tests ihre Revision, ihren Änderungszeitpunkt und alle gelesenen Tab-Daten.
Nach der letzten Rücknahme stimmten die Arbeitskopien in allen gelesenen Tab-Daten
und den exportierten PDF-Bytes mit ihrem jeweiligen Ausgangsstand überein.

## Wie der Schreibschutz funktioniert

Die Vorprüfung liest Text, Layout und UTF-16-Positionen aus derselben Docs-Antwort.
Beim Seitenwechsel oder bei einer Bearbeitung wird ein alter Plan nur dann akzeptiert,
wenn Dokument, einzelner Tab und geprüfte Revision weiterhin übereinstimmen.
Die Seitenleiste hält den Plan bis zur Bestätigung im Speicher. Die eigentliche
Google-Revision bleibt auf dem Server. Der kopierbare Bericht enthält keine
Datei-IDs, Revisionen, Dokumenttexte oder Markierungs-IDs.

Der Server prüft erneut die private Arbeitskopie und sendet je Schritt genau einen
`documents.batchUpdate` mit `writeControl.requiredRevisionId`. Google verarbeitet die
Anfragen innerhalb eines solchen Aufrufs atomar und weist eine veraltete Revision
zurück. [Google Docs API zu batchUpdate und WriteControl](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate)

- **Setzen** fügt die Zeichen vom Dokumentende her ein und markiert die endgültigen
  Positionen im selben Aufruf. Bei 410 Strichen sind das 820 Teilanfragen.
- **Automatische Korrektur** verwendet nach der PDF-Prüfung bei Bedarf einen neuen
  Batch mit der bestätigten Folgerevision. Ein weiterer Export überprüft das Ergebnis.
- **Rücknahme** löscht die zugehörigen Bereiche über ihre individuellen IDs und die
  markierten Zeichen im selben Batch. Vorher werden Position, Tab, Zeichen und
  Ausgangstext geprüft. Danach folgt der Vergleich mit dem ursprünglichen Layout.

Die drei Schritte sind einzeln atomar. Eine Transaktion über mehrere PDF-Exporte
hinweg gibt es nicht. Stimmen Folgerevision, Markierungen oder Prüfsummen nicht,
unterbleiben die PDF-Freigabe und jedes automatische Wiederholen. Ein Abbruch nach
dem Schreiben kann eine Arbeitskopie mit ungeprüften Änderungen hinterlassen.
Bei unklarem Status oder Änderungen nach dem Setzen bleibt die Rücknahme gesperrt.
Benutzeränderungen zuerst sichern. Alte Läufe ohne Revisionsbindung werden nicht
automatisch entfernt.

## Parallele Bearbeitungen im echten Add-on

Beide Dateien waren privat. Der zweite Zugriff lief über die Docs-API desselben
Kontos. Es wurden keine Dateien für eine andere Person freigegeben.

1. **Änderung zwischen dem Lesen auf dem Server und dem eigentlichen Schreiben.**
   Für diesen Versuch wurde in der privaten Fassung auf Basis von `37c94af0` eine
   Pause von 30 Sekunden unmittelbar vor dem Batch eingefügt. Während beide
   Schreibaufträge liefen, fügte der zweite Zugriff je einen eindeutigen Testtext
   in den ersten Fließtextabsatz ein. Beide Anfragen scheiterten mit einem
   Revisionskonflikt. Der separat gelesene Stand nach dem Abbruch entsprach in
   Revision und sämtlichen Tab-Daten exakt der parallelen Bearbeitung. Keine
   Hyphenwise-Markierung, kein PDF, kein Wiederholungsversuch. Nur der eingefügte
   Testtext wurde mit der zugehörigen Revision entfernt. Die Pause wurde entfernt.
2. **Identischer Text mit neuer Revision.** In der gespeicherten Endfassung
   `901061a9` wurden nach der Vorprüfung beide Arbeitskopien über den zweiten
   Zugriff geändert und wiederhergestellt. Die Tab-Daten waren unverändert, die
   Revisionen jeweils neu. Beide veralteten Pläne wurden abgewiesen. Die neue
   Revision blieb unverändert. Eine frische Vorprüfung gelang jeweils sofort.
3. **Teilrücknahme und Neustart.** Eine temporäre Testseitenleiste verwarf gezielt
   eine gültige Trennstelle pro Kopie. Die reguläre Serverlogik entfernte jeweils
   genau ein Zeichen und dessen Markierung. Die zweiten Prüfexporte bestätigten 27
   und 409 Zeilenenden. Nach Neustart mit der regulären Seitenleiste ließen sich
   alle verbliebenen Trennungen vollständig entfernen. Die Testentscheidung ist
   nicht im gespeicherten Build enthalten.

## Zeitmessungen der Endfassung

Drei reguläre Läufe je Datei mit dem Build `901061a9`. Beide Dokumente wurden pro
Durchgang im selben Testkonto parallel gestartet. Alle Zeiten in Sekunden aus dem
internen Laufbericht. Gemessen wurde vom Funktionsstart im Browser bis zur letzten
Prüfung einschließlich der Serveraufrufe. Kopiererstellung, Öffnen der Seitenleiste,
Wartezeit vor der Bestätigung und Download sind ausgenommen.

| Seiten vorher | Lauf | Vorprüfung | Setzen inkl. PDF-Prüfung | Summe bis PDF | Rücknahme |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 1 | 3,827 | 6,638 | 10,465 | 3,697 |
| 2 | 2 | 3,646 | 6,705 | 10,351 | 4,018 |
| 2 | 3 | 3,955 | 6,770 | 10,725 | 4,199 |
| 25 | 1 | 7,605 | 13,001 | 20,606 | 7,633 |
| 25 | 2 | 6,924 | 12,285 | 19,209 | 10,011 |
| 25 | 3 | 6,834 | 11,590 | 18,424 | 9,214 |

| Arbeitskopie | Setzen vorher, ein Lauf | Setzen jetzt, Median | Zeitersparnis | Vorprüfung und Setzen jetzt, Median |
| --- | ---: | ---: | ---: | ---: |
| Kurz, 2 Seiten | 23,292 s | 6,705 s | 71,2 % | 10,465 s |
| Lang, 25 Seiten | 81,445 s | 12,285 s | 84,9 % | 19,209 s |

Der Vergleich bezieht sich auf dieselben zwei Dateien im [vorigen Test](2026-12-25-arbeitskopie.md).
Damals waren zusätzlich eine beziehungsweise drei Korrekturen und ein weiterer
Prüfexport nötig. Die neue Fassung verwendet den Vorprüfungsplan wieder und bündelt
Statusabfragen. Der gemessene Zeitgewinn umfasst diese Effekte und Schwankungen
bei Google. Der Anteil der Batch-Umstellung allein ist daraus nicht ableitbar.

Im regulären Test blieben die Seitenzahlen bei 2 beziehungsweise sanken von 25 auf
24. In allen sechs Läufen bestätigte die Prüfung 28 von 28 und 410 von 410 geplanten
Trennungen. Die Vorprüfung deckte 74 von 85 und 848 von 1.118 Ausgangszeilen ab.
Der unabhängige [Rücknahmevergleich](../../spike/stufe-0/audit/roundtrip.js)
bestätigte die markierten Zeilenenden anhand separater Drive-Exporte. Der PDF-Leser
ist derselbe wie im Add-on. Die Prüfsummen stimmten mit der Anzeige im Add-on
überein. Je Datei waren alle drei gesetzten PDFs bytegleich. Die sechs Rücknahmen
ließen keine Markierungen zurück. Die PDF-Bytes stimmten anschließend in jedem
Durchgang wieder mit der jeweiligen Vorlage der Arbeitskopie überein.

## Grenzen

74 lokale Tests bestanden. Parallele Änderungen direkt beim Entfernen, bei der
automatischen Korrektur und während des Exports, fehlerhafte letzte Teilanfragen
sowie ein verlorener Antwortdatensatz nach dem Commit wurden im lokalen Modell
geprüft. Im echten Add-on wurden die konkurrierenden Änderungen beim Setzen geprüft.
Weitere Konten, Netzbedingungen, reale Dokumente, Berechtigungswechsel während
eines Aufrufs und der Dateidownload im Browser bleiben offen. Die drei bisherigen
Berechtigungen blieben unverändert. Es gab keine öffentliche Bereitstellung.
