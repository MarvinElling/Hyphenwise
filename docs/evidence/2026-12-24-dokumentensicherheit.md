# Dokumentensicherheit und Google-Tests

Stand 25.12.2026 · [Testanleitung](../../spike/stufe-0/TEST-ADDON.md) ·
[Ausgangsbefund](2026-12-24-releasecheck.md#fehlerproben)

## Getrennte Nachweise

| Prüfweg | Ergebnis |
| --- | --- |
| Lokale Tests des Kerns, des PDF-Lesers, des Ablaufs und der Dokumentensicherheit | 52 Tests bestanden, davon 19 neue Tests seit der ersten Bestandsaufnahme. |
| Gebautes HTML und Apps-Script-Server im lokalen Modell | Vorprüfung ohne Änderung, Bestätigung, 410 Markierungen, Download exakt der geprüften PDF-Bytes, Rücknahme und Wiederaufnahme getestet. |
| Echte Google Docs über Docs-API und Drive-Export | Zwei private synthetische Kopien erfolgreich gesetzt und bereinigt. |
| Eigenständige Editor-Add-on-Testbereitstellung mit `DocumentApp` und `getAs` | Zwei Läufe je Kopie mit PDF-Prüfung und Rücknahme. Bei beiden Kopien je ein Neustart vor der Rücknahme. |
| PDF-Download im eingebetteten Testbrowser | Beide Links angeklickt. Speichern im Dateisystem nicht bestätigt. Die im Add-on angebotenen Dateien stimmen per SHA-256 mit den separaten Drive-Exporten überein. |
| Separat an ein Dokument gebundenes Skript | Für diesen Test nicht verwendet. |

## Eigenständiges Editor-Add-on in Google Docs am 25.12.2026

Im privaten Apps-Script-Projekt wurde der Build `d2b91b4d` für genau die beiden unten
aufgeführten Kopien eingesetzt. Der eingefügte Inhalt aller drei Dateien wurde im Editor
mit der lokalen Ausgabe verglichen. Google hat das Projekt mit V8, deaktivierter
Protokollierung unbehandelter Ausnahmen und den zwei expliziten Scopes gespeichert.
Es gibt keine öffentliche Bereitstellung.

Mit **Editor add-on → Latest code → Installed for current user** erschien der Eintrag
unter **Extensions** bereits vor der Autorisierung in Testkopie 1. **Seitenleiste öffnen**
löste die Google-Autorisierung aus. Google kennzeichnet das private Testprojekt als
noch nicht verifiziert. Nach ausdrücklicher Freigabe wurden die beiden Rechte einzeln
im Google-Dialog gewählt. Die Projektübersicht bestätigt genau `documents.currentonly`
und `script.container.ui`. Es kamen keine weiteren Rechte hinzu. Die Beschränkung auf
genau zwei Dokumente wird zusätzlich im Servercode durchgesetzt.

Der zweite Build `09c13411` ergänzt eine Vorschau, die lokale Prüfung der zum Download
angebotenen Datei per SHA-256 und Angaben zu Korrekturen, finaler Seitenzahl und Laufzeit.
Die Prüfsumme erscheint ausschließlich in der Seitenleiste außerhalb des Testberichts.
Server und Manifest blieben bytegleich. Die Vorprüfung, das Setzen, die drei PDF-Exporte
beim Setzen und die Rücknahme liefen in beiden Durchgängen über das echte Add-on.
Der separate Docs- und Drive-Zugriff diente hier ausschließlich zum Lesen und Vergleichen.

| Ergebnis je Durchgang | Kopie 1 | Kopie 3 |
| --- | ---: | ---: |
| PDF-Seiten vorher / gesetzt / nach Rücknahme | 2 / 2 / 2 | 25 / 24 / 25 |
| Nachgerechnete Ausgangszeilen / alle PDF-Zeilen | 74 / 85 | 848 / 1.118 |
| Geplant und zunächst eingefügt | 28 | 410 |
| Beim zweiten Export mitten in einer Zeile erkannt und entfernt | 1 | 3 |
| Bestätigte Trennungen im dritten Export | **27** | **407** |
| Davon mitten in einer Zeile / isolierte Wortteile / nicht zugeordnet | 0 / 0 / 0 | 0 / 0 / 0 |
| Eigene Markierungen nach der Rücknahme | 0 | 0 |
| Gelieferte Tab-Felder und PDF-Datei wie vor dem Lauf | ja | ja |

| Build | Kopie | Vorprüfung | Setzen inkl. PDF-Prüfungen | Entfernen | Seitenleiste vor Entfernen |
| --- | --- | ---: | ---: | ---: | --- |
| `d2b91b4d` | 1 | 6,71 s | 17,94 s | 8,61 s¹ | offen |
| `d2b91b4d` | 3 | 9,94 s | 92,86 s | 36,55 s¹ | erneut geöffnet |
| `09c13411` | 1 | 6,55 s | 18,90 s | 9,21 s | erneut geöffnet |
| `09c13411` | 3 | 10,37 s | 66,21 s | 26,87 s | offen |

¹ Summe der vom Browser gemessenen Serveraufrufe. Der zweite Build misst auch
für die Rücknahme den gesamten Arbeitsschritt. Zeiten ohne Nutzerpausen,
OAuth-Dialog, erneutes Öffnen und anschließende Aktualisierung der Statusanzeige.
Zwei Messungen pro Dokument erlauben keine Aussage über typische Laufzeiten.

### Was zusätzlich kontrolliert wurde

- Im ersten Durchgang blieben die Revisionen und sämtliche ausgelesenen Tab-Felder
  der beiden Kopien nach der Vorprüfung gleich. Vor der Bestätigung der Kopie war
  die Schreibaktion in der Seitenleiste deaktiviert.
- Die erneut geöffnete Seitenleiste erkannte den gespeicherten Lauf, sperrte die
  Vorprüfung und bot die Rücknahme ohne Zugriff auf den vorherigen Browserzustand an.
- In allen vier Läufen bestätigte [roundtrip.js](../../spike/stufe-0/audit/roundtrip.js)
  anhand neu gelesener Bereichs-IDs, UTF-16-Positionen und eines separaten Exports alle
  gesetzten Striche am Zeilenende. Die Kontrolle verwendet denselben PDF-Leser und
  Textabgleich wie die Seitenleiste, benötigt aber keinen ursprünglichen Trennplan.
  Nach der Rücknahme stimmten die Tab-Daten und die kompletten PDF-Dateien mit dem
  Ausgangsstand überein. Im ersten Durchgang wurden zusätzlich alle Seiten vor und
  nach der Rücknahme mit Poppler bei 96 dpi gerendert und pixelgleich verglichen.
- Beide Durchgänge lieferten pro Kopie bytegleiche gesetzte Drive-Exporte.
  Ihre Prüfsummen stimmen mit denen der in Build `09c13411` bereitgestellten
  PDF-Dateien überein. Sichtprüfung beider kleinen Seiten einschließlich Tabelle
  und Fußnote sowie der ersten und letzten Seite der großen Kopie.
- Die vorigen API-Läufe am 24.12. behielten 28 und 410 Trennungen. In beiden heutigen
  Add-on-Läufen korrigierte die Prüfung jeweils einen und drei Striche. Die Ursache
  des abweichenden Umbruchs ist offen. Die ursprüngliche Planzahl ist daher keine
  verlässliche Zahl fertiger Trennungen.

### Offene Abnahme des Downloads

Im eingebetteten Testbrowser entstand beim Klick auf die Downloadlinks kein
bestätigtes Downloadereignis. Der Browser unterstützt den direkten Abruf von Blob-Dateien
aus eingebetteten Frames über das Testwerkzeug nicht. Seine Sicherheitsprüfung sperrte
auch den Vorschauaufruf. Ob ein normaler Desktopbrowser den Download speichert, ist
offen. Vor der Freigabe in regulären Browsern die Datei über den Link speichern,
erneut öffnen und die lokale SHA-256-Prüfsumme mit der Seitenleiste vergleichen.
Bei der Prüfung die Seitenleiste bis zum Speichern offen lassen.

## Live-Vergleich über die API am 24.12.2026

Für den API-Test wurden Kopien der ungesetzten Testdokumente 1 und 3 angelegt. Verwendet wurden
ein frischer Dokumentstand und ein neuer PDF-Export je Kopie. Die aktuelle Planungslogik aus
[flow.js](../../spike/stufe-0/addon/flow.js) lieferte die Positionen über den
[REST-Testadapter](../../spike/stufe-0/rest/flow-run.js). Für den Live-Test wurde jede
Einfügeanfrage im Testwerkzeug des Agenten um eine Bereichsmarkierung ergänzt. Der bestehende
REST-Testadapter allein erzeugt keine Bereichsmarkierungen.

| Messung | Kleine Kopie | Große Kopie |
| --- | ---: | ---: |
| PDF-Seiten vor / gesetzt / nach Rücknahme | 2 / 2 / 2 | 25 / 24 / 25 |
| Nachgerechnete Ausgangszeilen / PDF-Zeilen | 74 / 85 | 848 / 1.118 |
| Einfügungen mit genau zugeordneter Bereichs-ID | 28 | 410 |
| Im PDF am Zeilenende bestätigt | 28 | 410 |
| Falsch platzierte Striche / allein stehende Wortteile | 0 / 0 | 0 / 0 |
| Anfragen je Batch für Setzen bzw. Rücknahme | 56 | 820 |
| Markierungen nach vollständiger Rücknahme | 0 | 0 |
| Ausgelesene Tab-Felder wie vorher | ja | ja |
| PDF-Text mit Layout wie vorher | ja | ja |

Die Änderungen erfolgten pro Kopie absteigend im Tab, jeweils als einzelner
[revisionsgebundener Batch](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate)
mit Einfügung und benanntem Bereich. Vor der Rücknahme wurden alle IDs der Antwort,
die Positionen einschließlich Verschiebungen und das jeweilige Zeichen im neu gelesenen Dokument
abgeglichen. Erst dann folgte ein zweiter revisionsgebundener Batch, jeweils mit Löschen des
Bereichs nach ID und genau eines Zeichens. Alle vom Connector gelieferten Tab-Felder wurden
nach der Rücknahme mit dem Ausgangsstand verglichen, zusätzlich der mit `pdftotext -layout`
extrahierte Text des dritten Exports mit dem ersten Export. Beide Kopien sind wieder ungesetzt.
Das prüft keine extern gespeicherten Kommentare oder Versionshistorie.

Der unabhängige [Dokumentvergleich](../../spike/stufe-0/audit/roundtrip.js) bestätigte
beide Läufe erneut anhand der drei gespeicherten API-Antworten und der beiden äußeren
PDF-Exporte. Er prüft für den gesetzten Zustand auch, dass nach Abzug der markierten
Zeichen der ursprüngliche Absatztext übrig bleibt. Er schreibt nichts in Google Docs.

## Schutz im Apps-Script-Testbuild

- Der Standardbuild führt keine Textänderungen aus. Der Testbuild enthält Prüfsummen
  der ausdrücklich gewählten Dokument-IDs. Der Server prüft jede schreibende Funktion.
- Die Vorprüfung ist lesend. Bei mehreren Tabs, fehlenden Seitenmaßen, unerwarteten
  Absatzänderungen oder einer unbekannten Markierung wird die Aktion abgebrochen.
- Eine Skriptsperre serialisiert Zugriffe. Ein Journal in den Dokumenteigenschaften enthält
  Status, Zähler, Tab- und Laufkennung sowie Prüfsummen. Kein Klartext aus dem Dokument.
  Der Ablauf ist `writing → pending → verified → removing`. Unvollständige Schreib- und
  Löschvorgänge sperren die Kopie. Vollständige, noch ungeprüfte Läufe können nach erneutem
  Öffnen bei unverändertem Stand zurückgenommen werden.
- Die Rücknahme prüft den gesamten Markierungssatz vor dem ersten Eingriff. Zu jeder ID
  gehören der genaue Elementpfad und die Position. Das zu löschende Zeichen wird nochmals
  direkt geprüft. Eine alte gleichnamige Markierung berechtigt niemals zum Löschen.
- Nur erfolgreich geprüfte PDF-Bytes werden zum Download angeboten. Feste Fehlertexte ersetzen
  ungefilterte Ausnahmen im Bericht. Die automatische Ausnahmeprotokollierung ist deaktiviert.

## Grenzen

Die oben gemessene atomare Docs-API-Schreibweise steht dem aktuellen Server mit seinen
zwei schmalen Rechten nicht direkt zur Verfügung. Beim Server bleiben Einfügen und Markieren
zwei getrennte Operationen. Scheitert die Markierung, versucht er nur die exakt beobachtete
Einfügung zu kompensieren. Bei einem harten Abbruch können unbestätigte Zeichen in der Kopie
verbleiben. Die Kopie ist dann zu verwerfen. Die Sperre gilt für dieses Skript und verhindert
keine parallele Eingabe im Editor.

Der Text- und Formatabgleich erfasst den Haupttext und die ausgelesenen Attribute. Offene
Vorschläge, Kommentare, eingebettete Objekte, Kopf- und Fußzeilen sowie seitenlose Dokumente
sind nicht umfassend abgesichert. Die Testdateien sind synthetisch. Vor einer Freigabe fehlen
der bestätigte Browserdownload und drei unterschiedliche reale Dokumente auf privaten
Kopien. Die automatische Satzkopie ist weiterhin offen.
