# Stufe 0: Probe an echten Dokumenten

> **Seit 24.12.2026 gilt die [neue Anleitung für den geschützten Testbuild](TEST-ADDON.md).**
> Die folgenden Schritte dokumentieren die ältere Probe. Die schreibende Grundprüfung und
> die Messknöpfe gibt es nicht mehr. Frühere Markierungen werden nicht automatisch entfernt.

<details>
<summary>Historische Versuchsanleitung</summary>

Diese Anleitung prüft die Abbruchkriterien aus `docs/PLAN.md` (Abschnitt 7). Planen Sie etwa
90 Minuten ein, die Sichtprüfung in Ruhe. Am Ende schicken Sie je Dokument den Bericht der Seitenleiste
und einen kurzen Notizblock in den Chat.

**Datenschutz:** Der Bericht enthält keinen Dokumenttext, nur Zahlen, Statusangaben, Absatz- und
Seitennummern und Schriftnamen. Bildschirmfotos zeigen dagegen Text. Schicken Sie sie nur, wenn der
Inhalt das erlaubt; sonst beschreiben Sie die Stelle (Seite, ungefähre Zeile, was zu sehen ist).

**Arbeiten Sie nur mit Kopien.** Die Probe schreibt in das Dokument. Das Original bleibt unberührt.

**Kriterium 3** gilt in der Neufassung vom 07.12.2026 (PLAN Abschnitt 7): mindestens 95 von 100 der
möglichen Striche, gezählt in den nachgerechneten Zeilen. Wie viele Zeilen das sind, wird nur
berichtet.

## Was Sie brauchen

- **Drei verschiedene Dokumente**, überwiegend auf Deutsch (die Probe trennt nur nach deutschen
  Mustern; ob eine Trennstelle sprachlich gut ist, bewertet Stufe 0 nicht):
  - **A:** mit Tabellen und Fußnoten,
  - **B:** mit mindestens 20 Seiten,
  - **C:** ein drittes.

  Mindestens eines sollte aus Word hochgeladen und umgewandelt oder älter als 2020 sein. Ein Dokument
  darf mehrere Rollen erfüllen, ersetzt aber kein drittes.
- **Format „Seiten“.** Steht im Menü **Format** der Eintrag „Zum Format mit Seiten wechseln“, ist das
  Dokument seitenlos. Dann in der Kopie diesen Eintrag wählen und es im Notizblock vermerken. Im
  seitenlosen Format bricht der Editor anders um als das PDF, und die Sichtprüfung wäre wertlos.
- **Möglichst nur ein Tab.** Hat ein Dokument mehrere Tabs: den ersten öffnen und bis zum Ende nicht
  wechseln.
- Ein Browserfenster, in dem **nur ein Google-Konto** angemeldet ist (zum Beispiel ein
  Inkognito-Fenster). Mit mehreren Konten scheitern Seitenleisten oft.

## 1. Dateien bauen

Im Ordner `spike/stufe-0`:

```bash
node tools/build-addon.js
```

Danach liegen in `spike/stufe-0/addon/dist/` drei Dateien: `Code.gs`, `appsscript.json` und
`Sidebar.html` (etwa 340 KB). Die Ausgabe nennt einen **Stand** (acht Zeichen), den die Seitenleiste
oben anzeigt. Bauen Sie neu, wenn sich die Probe geändert hat.

## 2. Probe in ein Dokument einbauen

1. Das Dokument öffnen, **Datei → Kopie erstellen**. Als Ort „Meine Ablage“ wählen, nicht freigeben.
   Nur bei Dokument A das Kästchen zum Mitkopieren der Kommentare setzen. In der Kopie danach offene
   Vorschläge annehmen oder ablehnen.
2. In der Kopie **Erweiterungen → Apps Script**. Es öffnet sich ein Editor mit der Datei `Code.gs`.
3. Oben links den Projektnamen anklicken und in `Hyphenwise Probe` ändern.
4. Links auf das Zahnrad (**Projekteinstellungen**) und das Häkchen bei der Option setzen, die die
   Manifestdatei „appsscript.json“ im Editor anzeigt. Zurück zum Editor (Symbol `< >`).
5. Die Dateien aus `addon/dist/` in einem Texteditor öffnen (zum Beispiel VS Code), **nicht** per
   Doppelklick im Browser. Dort jeweils Strg+A, Strg+C.
6. `Code.gs` im Apps-Script-Editor öffnen, den ganzen Inhalt durch den von `addon/dist/Code.gs`
   ersetzen. Ebenso `appsscript.json`.
7. Neben **Dateien** auf **+ → HTML** klicken und als Namen genau `Sidebar` eingeben (großes S, ohne
   „.html“; die Endung ergänzt der Editor). Den Inhalt durch den von `addon/dist/Sidebar.html`
   ersetzen. Das Einfügen kann einige Sekunden dauern.
8. Speichern (Strg+S oder Diskettensymbol). Bei keiner Datei darf links noch ein Hinweis auf
   ungespeicherte Änderungen stehen.
9. Links auf **Übersicht** (Symbol ⓘ). Unter den OAuth-Bereichen des Projekts müssen genau zwei stehen:
   `…/auth/documents.currentonly` und `…/auth/script.container.ui`. Steht dort etwas anderes, abbrechen
   und den Wortlaut melden.
10. Zurück zum Dokument und die Seite neu laden. **Erweiterungen → Hyphenwise Probe → Seitenleiste
    öffnen.**

Beim ersten Öffnen (bei jeder Kopie erneut) fragt Google nach Rechten:

1. Im Fenster „Autorisierung erforderlich“ fortfahren und Ihr Konto wählen.
2. Falls „Google hat diese App nicht überprüft“ erscheint: **Erweitert**, dann den Link „Zu Hyphenwise
   Probe (unsicher)“. Bei eigenen Skripten ist das normal. Ob die Warnung kam, im Notizblock vermerken.
3. Falls je Recht ein Kästchen erscheint: beide ankreuzen, dann **Zulassen**. Den Wortlaut der Rechte
   abschreiben (Teil von Kriterium 1). Erwartet ist sinngemäß: Dokumente ansehen und bearbeiten, in
   denen diese App installiert ist, und Inhalte in einer Seitenleiste anzeigen. Nennt die Liste „alle
   Ihre Google-Docs-Dokumente“ oder Google Drive, abbrechen und den Wortlaut melden.
4. Öffnet sich die Seitenleiste danach nicht, den Menüpunkt noch einmal wählen.
5. Erscheint „Diese App ist blockiert“, abbrechen und den Wortlaut melden.

## 3. Gegenprobe im Testdokument 1 (einmal, zuerst)

Das Testdokument „Hyphenwise Stufe 0 – Testdokument 1 (Claude, kann gelöscht werden)“ in „Meine
Ablage“ wurde schon über einen anderen Weg gesetzt und geprüft. Es zeigt, ob die Probe im Add-on
dasselbe leistet. Es ist erfunden; trotzdem mit einer Kopie arbeiten, damit es als Vergleich erhalten
bleibt.

1. Eine Kopie anlegen und die Probe einbauen wie in Abschnitt 2.
2. **„1. Grundprüfung“.** Erwartet: „Grundprüfung bestanden.“
3. **„2. Setzen“.** Erwartet: „Gesetzt: 28 Striche auf 2 Seiten …“, „Zurückgenommen: 0“, „Mitten in
   der Zeile: 0“, „Wortteil allein: 0“, „Abdeckung dort 100 %“. Bei „Nachgerechnet: … von … Zeilen“
   sind kleine Abweichungen von „74 von 85“ unkritisch.
4. **„3. Entfernen“.** Erwartet: „Entfernt: 28 von 28 gesetzten. Text zeichengleich: ja.“
5. **„Bericht kopieren“** und in den Chat schicken.

Weicht etwas ab, hier aufhören und nur den Bericht schicken. Die echten Dokumente erst danach.

## 4. Blick in den Editor bei Test 4 (einmal, zwei Minuten)

Das Dokument „Silbentrennung-Test 4 API-Einfügung“ enthält weiche Trennstriche. Im PDF-Export bricht
Docs dort um, zeichnet aber keinen Strich. Ob der Editor das genauso zeigt, hat noch niemand gesehen.

1. Das Dokument öffnen, **nichts ändern**.
2. **Datei → Herunterladen → PDF** und den ersten Absatz vergleichen.
3. Notieren: Enden die Zeilen im Editor an denselben Stellen wie im PDF? Zeigt der Editor am
   Zeilenende einen Strich, wo das PDF keinen zeigt?

## 5. Echte Dokumente (je Dokument)

Lassen Sie die Seitenleiste offen, bis das Dokument fertig ist; der Bericht sammelt alle Schritte.

1. **Nur in Dokument B, vorab:** unter **Weitere Messungen** zuerst „Zeitgrenze prüfen
   (45 Sekunden)“, dann „Benannte Bereiche: 100“, dann „Benannte Bereiche: 1000“. Ein Abbruch ist hier
   ein Messergebnis, kein Fehler der Kopie.
2. **„1. Grundprüfung“.** Schreibt drei weiche Trennstriche in ein langes Wort, exportiert ein PDF,
   sucht sie dort und räumt auf. Auch bei „nicht bestanden“ weitermachen.
3. **„2. Setzen“.** Berechnet die Trennungen, schreibt sie in einem Durchgang, prüft sie am neuen PDF
   und nimmt Abweichungen selbst zurück. Zwei Zahlen gehören zusammen:
   - „Abdeckung dort … %“: gesetzte von möglichen Strichen in den nachgerechneten Zeilen. Das ist
     Kriterium 3; bestanden ab 95 %. Mehr als 100 % gibt es nicht: Setzt ein Absatz mehr Striche, als
     ohne Sicherheitsabstand am Zeilenende stünden, zählt er trotzdem nur bis zu dieser Zahl.
   - „Nachgerechnet: X von Y Zeilen im PDF“: wie viel des Dokuments das überhaupt betrifft. Diese
     Zahl wird nur berichtet und entscheidet nicht über das Bestehen. Notieren Sie sie trotzdem: Sie
     zeigt, wo die nächste Runde ansetzen muss.

   Tabellenzellen trennt diese
   Probe nur, wenn sich der Zellrand aus den Zeilen genau genug ergibt, und das gelingt selten. Steht
   im Bericht unter `tableStatuses` kein `geplant`, ist das erwartet: Tabellen sind dann ungeprüft. Den
   Zellrand aus dem Dokument zu lesen ist ein Schritt für die nächste Runde. Fußnoten selbst trennt die
   Probe nie. Bei Dokument A zählt deshalb vor allem, dass Absätze rund um Tabellen und Fußnoten
   richtig gesetzt werden und nichts kaputtgeht.
4. **Sichtprüfung im Editor** (Kriterium 6). Ansicht auf 100 %. Die Seitenleiste nennt die Seiten mit
   gesetzten Strichen. Prüfen Sie dort mindestens zehn Striche, verteilt über das Dokument, im Editor
   und im heruntergeladenen PDF (**Datei → Herunterladen → PDF**):
   - Steht jeder gesetzte Strich am Zeilenende?
   - Steht irgendwo ein Strich mitten in der Zeile, oder ein Wortteil mit Strich allein in einer Zeile?
   - Brechen die Zeilen im Editor an denselben Stellen um wie im PDF? Wenn nicht: Welche Schrift hat der
     Absatz? Fehlt sie auf Ihrem Rechner (unter Linux zum Beispiel Georgia), zeichnet der Editor eine
     andere und bricht anders um. Das PDF ist dann trotzdem richtig. Die Schrift im Notizblock vermerken.
   - Hängen Kommentare, Links und Lesezeichen an langen Wörtern noch am ganzen Wort (falls vorhanden)?
5. **„3. Entfernen“.** Erwartet: „Entfernt: N von N gesetzten. Text zeichengleich: ja.“
6. **„Bericht kopieren“** und mit dem ausgefüllten Notizblock in den Chat schicken.

## 6. Rückgängig-Probe (nur in Dokument C, ganz am Ende)

1. Noch einmal **„2. Setzen“**. Steht im Ergebnis „Zurückgenommen: 0“? Notieren.
2. Zwei, drei gesetzte Striche auf verschiedenen Seiten merken.
3. In den Dokumenttext klicken (nicht in die Seitenleiste), dann einmal **Strg+Z**.
4. Notieren: alle Striche weg, einige, nur einer, gar nichts, oder etwas anderes?
5. **„3. Entfernen“** und den Bericht kopieren. „Entfernt“ zählt die Striche, die nach Rückgängig noch
   da waren, „Markierungen ohne ihr Zeichen“ die verschobenen.
6. Beobachtung und Bericht in den Chat, dann die Kopie löschen.

## Notizblock (je Dokument unter den Bericht)

```
Dokument: A / B / C
Entstehung: in Docs getippt / aus Word umgewandelt / aus HTML übernommen / alt oder unbekannt
Format „Seiten“: war so / umgestellt
Tabs: einer / mehrere
Warnung „nicht überprüft“: ja / nein
Wortlaut der Rechte: …
Sichtprüfung: Striche am Zeilenende ja/nein · Editor wie PDF ja/nein (Schrift: …) · geprüfte Seiten: …
Kommentare/Links/Lesezeichen: keine / vorhanden und intakt / vorhanden und beschädigt
Rückgängig (nur C): …
Auffälligkeiten: …
```

## Meldungen der Seitenleiste

| Meldung | Was tun |
|---|---|
| „Nichts zu setzen.“ | Das Dokument zählt nicht für die Kriterien 2 und 5. Bericht schicken, weiter mit dem nächsten. |
| „Gesetzt, aber mit Auffälligkeiten …“ | Weitermachen, Sichtprüfung besonders genau, Bericht schicken. |
| „Fehler im Schritt …“ oder „Rücknahme unvollständig!“ | „3. Entfernen“ drücken, Bericht schicken. |
| „Erst „3. Entfernen“ drücken.“ | Einmal „3. Entfernen“, dann neu versuchen. |
| „Markierungen ohne ihr Zeichen: N“ | Die Kopie ist verbraucht: löschen, neue Kopie anlegen. |
| „Hinweise: mehrere-tabs“ oder „anderer Tab als beim Setzen“ | Siehe „Möglichst nur ein Tab“ oben. |
| Im Bericht `seitenmass-unbekannt` | Das Dokument zählt nicht; vermutlich seitenlos. Format prüfen. |

## Was die Probe nicht trennt

Überschriften (auch Titel und Untertitel), Inhaltsverzeichnisse, zentrierte und rechtsbündige
Absätze, Absätze mit Bildern, Smart Chips (Datum, Personen, Dateien), Formeln, Fußnotenzeichen oder
Zeilenumbrüchen (Umschalt+Enter), einzeilige Tabellenzellen, Kopf- und Fußzeilen, Fußnoten selbst,
Text in Schriften ohne bekannte Strichbreite, Wörter mit Ziffern, Wortteile mit einem Großbuchstaben
nach dem ersten Buchstaben („EUDAMED“) und in Wörtern mit Bindestrich alle Teile unter 10 Buchstaben
(„Change-Control“). Ungetrennt bleiben auch Absätze mit einem Wort, das selbst getrennt nicht in seine
schmale Spalte passt, und Absätze, deren Umbruch die Probe nicht genau nachrechnen kann (zum Beispiel in
mehrspaltigen Abschnitten). Der Bericht zählt die ausgelassenen Absätze unter `statuses` getrennt.

## Wenn etwas schiefgeht

- Fehlermeldung in der Seitenleiste: den Bericht trotzdem kopieren, er enthält die Meldung.
- Nach jedem Fehler erst „3. Entfernen“, dann neu versuchen.
- Die Kopie sieht kaputt aus: „3. Entfernen“. Hilft das nicht, die Kopie löschen.
- Die Seitenleiste wurde zwischen „Setzen“ und „Entfernen“ geschlossen: „Entfernen“ funktioniert,
  kann den Text aber nicht mehr mit dem Stand vorher vergleichen.

## Freiwillig: Größenprobe

Klärt, ob später alle Sprachpakete in ein Apps-Script-Projekt passen. In einer beliebigen Kopie:
`node tools/build-addon.js --size-probe`, dann eine zweite HTML-Datei `Groessenprobe` anlegen, den
Inhalt von `addon/dist/Groessenprobe.html` (1,5 MB) einfügen und speichern. Melden Sie, ob das
Speichern klappt.

</details>
