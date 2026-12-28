# Automatische Arbeitskopie in Google Docs

Stand 25. Dezember 2026 · [Testanleitung](../../spike/stufe-0/TEST-ADDON.md) ·
[Releaseplan](../RELEASE.md) · [Frühere Tests auf manuell angelegten Kopien](2026-12-24-dokumentensicherheit.md)

**Beide Testquellen blieben unverändert.** Für diesen Versuch dienten zwei bisherige
synthetische Testdateien mit zwei und 25 Seiten als geschützte Originale. Es gab drei
private Google-Docs-Arbeitskopien. Die dritte Datei diente dem kontrollierten Abbruch
beim Kopieren. Alle drei blieben nach der Rücknahme beim Testkonto. Es gab weder
eine öffentliche Bereitstellung noch eine Änderung der Freigaben an andere Personen.

## Was das Add-on schützt

- Die Vorprüfung der Quelle, das Kopieren und die Silbentrennung sind getrennt. Nur
  die zwei im privaten Build hinterlegten Quellen dürfen Kopieraufträge starten.
  Der Server behandelt beide in allen Schreibfunktionen als schreibgeschützt.
  Der Standardbuild hat keine hinterlegten Quellen.
- Die Quell-ID kommt aus dem aktuellen Google-Dokument. Die Oberfläche kann keine
  Ziel-ID für Änderungen angeben. Der Auftragsstatus wird vor dem Drive-Aufruf in den
  Nutzereigenschaften des Skripts gespeichert. Das Original bekommt keine Markierung.
- Die Kopie landet direkt in „Meine Ablage“. Der Server prüft die Quellrevision
  vor und nach dem Kopieren, die Textläufe im Hauptteil einschließlich Tabellen,
  die getrennte Datei-ID, Herkunft, Eigentum, privaten Zugriff und Bearbeitbarkeit.
  Erst dann speichert er einen Beleg für das Ziel. Das ist kein vollständiger
  Vergleich aller Formatierungen oder Kommentare zwischen Quelle und Kopie.
- Zum Setzen, Bestätigen und Entfernen müssen der Nutzerbeleg, die aktuelle Datei-ID
  und die privaten Drive-Dateieigenschaften zusammenpassen. Jede dieser Funktionen
  kontrolliert auch, dass die Datei noch privat, im Eigentum des Nutzers, bearbeitbar
  und außerhalb des Papierkorbs ist. Im Zweifel unterbleibt der Schreibzugriff.
- Die einzige zusätzliche OAuth-Berechtigung im privaten Projekt war `drive.file`.
  Die beiden bisherigen Rechte sind `documents.currentonly` und `script.container.ui`.
  Beide Quellen wurden zusätzlich einzeln in der Google-Docs-Karte ausgewählt.
  Die Schreibsperre im Original ist eine Serverregel. Das Google-Recht selbst ist
  keine Nur-Lese-Berechtigung. [Google zur Einzelfreigabe](https://developers.google.com/workspace/add-ons/editors/gsao/editor-actions)
  und [zum Kopieren mit der Drive-API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy).

## Tatsächliche Läufe im privaten Add-on

In Google Docs wurde das installierte Workspace-Add-on rechts geöffnet. Nach
**Arbeitskopie erstellen** wurde der Link zum Öffnen der Kopie verwendet. In der
Kopie öffnete die Karte über **Silbentrennung öffnen** die HTML-Seitenleiste.
Die Vorprüfung und das Setzen mit Bestätigung fanden dort statt.

| Arbeitskopie | Build | Seiten | Geplant | Im PDF bestätigt | Automatisch entfernt | Setzen inkl. Prüfung |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Kurzdokument mit Tabelle, Liste und Fußnote | `670dde94` | 2 → 2 | 28 | 27 | 1 | 23,3 s |
| Langdokument nach Wiederherstellung | `351516bf` | 25 → 24 | 410 | 407 | 3 | 81,4 s |
| Kurzdokument nach verloren gegangener Kopierantwort | `351516bf` | 2 → 2 | 28 | 27 | 1 | 19,5 s |

Die Zeiten enthalten weder das Kopieren noch die separate Vorprüfung. In allen drei
Läufen entsprach die SHA-256-Prüfsumme des über Drive ausgelesenen PDFs der Anzeige
in der Seitenleiste. Die vom Trennplan unabhängige Auswertung fand alle verbliebenen
Markierungen am Zeilenende. Sie verwendet denselben PDF-Leser wie das Add-on.
Ein Speichern per Browser-Download wurde damit nicht nachgewiesen.

## Zwei kontrollierte Unterbrechungen

1. **Schließen während des Schreibens.** Beim Status „Schreiben“ mit 410 Strichen
   wurde die Seitenleiste der großen Kopie geschlossen. Der Server schrieb alle 410
   Markierungen. Beim nächsten Öffnen meldete das Add-on einen ungeprüften Lauf,
   sperrte die Vorprüfung, zeigte keinen PDF-Link und bot die Rücknahme an. Nach
   29,4 Sekunden waren alle 410 Striche entfernt. Die gelieferten Tab-Daten und die
   PDF-Bytes stimmten wieder mit der Ausgangskopie überein. Anschließend gelang der
   vollständige Lauf in derselben Datei.
2. **Verlorene Antwort nach dem Kopieren.** Eine temporäre, auf die kleine Quelle
   beschränkte Testfassung löste direkt nach dem echten Drive-Kopieraufruf und vor
   dem Speichern der neuen Datei-ID einen Fehler aus. Die Karte zeigte nur „Status
   prüfen“. Nach Wiederherstellung des regulären Builds fand diese Aktion die Datei
   über die Auftragskennung. Die in Drive vorab gelesene ID stimmte mit dem geöffneten
   Ziel überein. Die Liste der drei privaten Arbeitskopien blieb gleich. Im letzten
   Lauf wurde das wiedergefundene Ziel bis zur Rücknahme geprüft.

Beim Test mit dem ersten Build beanstandete Google beim erneuten Aufruf der Karte
eine leere Aktionsantwort. Der korrigierte Build `351516bf` gibt eine gültige
Kartennavigation zurück. Der Wechsel zwischen den Oberflächen wurde erneut getestet.
Dieser Build ist im privaten Projekt gespeichert. Die Fehlerauslösung ist entfernt.

## Unabhängige Kontrollen und Grenzen

Der Abschlusslauf mit `node --test tests/*.test.js` bestand alle 62 lokalen Tests.
Der Standardbuild und der private Build ließen sich erneut erzeugen. Die drei Dateien
des privaten Builds stimmten mit der für das Projekt verwendeten Ausgabe überein.

[Originalvergleich](../../spike/stufe-0/audit/original.js) mit demselben Konto vor
dem Test, nach dem Schließen, während des regulären Satzes und am Ende. Beide Quellen
behielten ihre Revision, ihren Änderungszeitpunkt, ihren Titel, ihren Haupttext und
alle gelieferten Tab-Felder. Jede Arbeitskopie hatte eine eigene ID. Der
[Rücknahmevergleich](../../spike/stufe-0/audit/roundtrip.js) bestätigte für alle drei
Kopien den Ausgangsstand der Tab-Daten. Bei beiden regulären Kopien waren auch die
erneut exportierten PDFs nach der Rücknahme bytegleich mit den Ausgangs-PDFs.

- Die beiden Live-Tests betreffen den Verlust des Clients und einen absichtlich
  ausgelösten Fehler. Es gab keinen echten Netzausfall und keinen erzwungenen
  Ausfall der Google-Infrastruktur. Ein harter Abbruch direkt nach einer einzelnen
  Einfügung wurde zusätzlich im lokalen Modell simuliert. Die unvollständige Kopie
  blieb gesperrt. Die Sicherheit des Originals hängt von keiner Rücknahme ab.
- Die Seitenleiste kann einen Serverauftrag nicht zuverlässig abbrechen. Bei einem
  unklaren Kopierauftrag ohne eindeutigen Treffer bleibt die Quelle für neue Aufträge
  gesperrt. Eine nicht bestätigte Datei kann in Drive zurückbleiben. Es gibt keine
  automatische Löschung. Die Auftragsbelege in den Nutzereigenschaften haben noch
  keine automatische Bereinigung.
- Eine manuelle Änderung oder Freigabe während eines laufenden Schreibaufrufs ist
  weiterhin möglich. Die Kopie wird mit mehreren DocumentApp-Aufrufen bearbeitet.
  Revisionsgebundenes Schreiben, parallele Bearbeitung, weitere Kontotypen, restriktive
  Drive-Richtlinien und reale Dokumente bleiben vor der Veröffentlichung zu testen.
