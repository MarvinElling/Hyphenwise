# Freigabe von Hyphenwise 0.1.0-rc.3

**Stand 28. Dezember 2026. Für private Erprobung mit synthetischen Dokumenten geeignet. Für die öffentliche Installation im Marketplace noch nicht freigegeben.** Das Produkt steht kostenlos unter der MIT-Lizenz für den eigenen Code bereit. Die Sprachdaten behalten ihre eigenen [Lizenz- und Quellenangaben](../THIRD_PARTY_NOTICES.md).

Die [Hyphenwise-Projektseite](https://marvinelling.github.io/Hyphenwise/) bietet eine kostenlose Wortprobe. Die [Vorabversion RC3](https://github.com/MarvinElling/Hyphenwise/releases/tag/v0.1.0-rc.3) enthält Quellcode, Add-on, Website und SHA-256-Prüfsummen. Die Installation des Add-ons bleibt privat. [Bericht zu Namen und Website](evidence/2026-12-27-namen.md)

## Was geprüft ist

| Prüfung | Nachweis |
|---|---|
| Unveränderte Originale | Für beide Testquellen blieben Dokumentinhalt, Revision und Änderungszeit gleich. Schreibzugriff erfordert eine verifizierte Arbeitskopie. |
| Frühere Rücknahmeprüfung | Vier Arbeitskopien wurden mit den Ausgangsständen verglichen. Alle getesteten Tabstrukturen und PDF-Dateien waren nach der Bereinigung wieder identisch. |
| RC3 in Google Docs | Sechs Durchläufe mit je 412 Prüfzeilen auf drei privaten Arbeitskopien. Alle 935 gesetzten Stellen lagen am PDF-Zeilenende. Alle Kopien wurden wiederhergestellt. [Messwerte und Unterbrechungen](evidence/2026-12-27-kontext-uk.md) |
| Unbekannte Namen | 598 Zeilen mit eindeutigen Hinweisen oder Wiederholungen ohne Namenstrennung. Ohne Hinweis wurden 105 von 120 einzeln stehenden Namen getrennt. Der zusätzliche Schutz ließ alle ganz und unterdrückte zugleich 159 Trennungen bei gewöhnlichen Wörtern. |
| Britische Ausgaben 2022–2026 | Im zurückgehaltenen Teil 185 von 271 beobachteten Stellen angeboten, gegenüber 181 bei RC2. Der Test misst die Abdeckung eines Fachgebiets. [Quellen und Auswertung](evidence/2026-12-27-kontext-uk.md) |
| Frühere Testfassung RC2 | Vier Läufe mit jeweils 400 Testzeilen in Google Docs. Alle 573 gesetzten Striche standen im jeweiligen PDF am Zeilenende. Die 163 Stellen des deutschen Vergleichslaufs sind eine Wiederholungsmessung. Nach Wiederöffnung erkannte die Seitenleiste die 98 US-Markierungen. Alle drei Kopien und beide Quellen wurden geprüft. |
| Frühere Sprach- und Layouttests | Zwölf Sprachläufe und sieben vollständige Dokumenttests mit zwei und 25 Seiten. Der frühere Teststand bestätigte 23 und 270 Striche im PDF. [Messwerte](evidence/2026-12-26-wortfugen.md) |
| Typografie | Im langen Testdokument blieben 24 Seiten, höchstens zwei aufeinanderfolgende Trennzeilen pro Absatz und keine neuen Trennungen am Seitenwechsel. [Früherer Vergleich mit Word und LibreOffice](evidence/2026-12-26-typografie.md) |
| Namensschutz RC2 | 270 von 270 Testzeilen mit Initiale blieben ohne Namenstrennung. Ohne Initiale wurden 46 von 90 deutschen Familiennamen getrennt. Mit allen zusätzlichen Hinweisen waren es 13 von 90. Ein gewöhnliches Kontrollwort verlor eine Trennung. |
| Frühere Namensprobe | Im Standardprofil blieben mit ausdrücklichem Kontext 600 von 600 Namensfällen ganz. Ohne dieses Signal wurden 76 von 200 deutschen, 14 von 200 US-amerikanischen und 12 von 200 britischen Namensfällen getrennt. Bei Übernahme aller zusätzlichen Hinweise verblieben 35, 6 und 6. Die Übernahme sperrte auch 15 reguläre Trennungen. |
| Britische Druckpraxis | In 21 historischen britischen Druckausgaben waren 1.326 Trennstellen mit passenden Randminima belegt. UK bot 1.099 an, US 1.229. Früherer Messwert. Die historischen PDFs ließen sich für RC3 nicht erneut abrufen. [Zahlen und Grenzen](evidence/2026-12-26-britischer-druck.md) |
| Sprachkern | LuaTeX, 30.737 Einträge einschließlich 30.000 künstlicher Kombinationen, keine Abweichung im Grundmustervergleich. Davon getrennt sind Namens-, Fugen- und Typografieregeln. |
| PDF | Erneute Drive-Exporte und die beiden separat gespeicherten privaten Test-PDFs hatten dieselben Bytes wie die geprüften Dateien. Der direkte Browserdownload aus der Einbettung bleibt separat zu testen. |
| Unterbrechungen | Keine automatische Wiederholung eines ungewissen Schreibvorgangs. Die Tests simulieren konkurrierende Revisionen, Abbruch beim Kopierbeleg, veraltete PDF-Metadaten, überlange Absätze und fehlerhafte Archive. [Früherer Live-Test zur Revisionsbindung](evidence/2026-12-25-atomare-aenderungen.md) |
| Datenschutz | Einzelne saubere Kopien und andere bestätigte Belege lassen sich getrennt verwalten. Die Sperre wurde in beiden echten Kopien geprüft. Tatsächliches Entkoppeln nur mit simulierten Diensten. Die vorhandenen Kopien bleiben verknüpft. |
| Bedienung | Deutsche und englische Oberfläche, Wortvorschau, freie Schutzliste, Verbindungsfehler, Datenschutz und Ergebnisanzeige. Die lokale Wortprobe wurde auch per Tastatur und in schmaler Ansicht getestet. |

## Welche Fassung wo läuft

| Fassung | Kennung oder Befehl | Verhalten |
|---|---|---|
| Einzelbuild ohne Argumente | `node spike/stufe-0/tools/build-addon.js` | Leseprobe ohne Kopier- oder Schreibaufträge |
| Privates Projekt | `8bf000c3` | Die beiden vereinbarten Testquellen sind über Prüfsummen festgelegt. Deutschsprachiger Start mit Umschalter. Nur diese Testbereitstellung wurde live aktualisiert. |
| Allgemeiner Kandidat | `43dc6188` mit [Projektlogo](https://marvinelling.github.io/Hyphenwise/assets/icon-128.png) | Eine im Add-on ausgewählte Datei kann als schreibgeschützte Quelle dienen. Nur verifizierte private Kopien sind beschreibbar. Diagnoseberichte sind ausgeblendet. Erstauswahl der Oberfläche nach Sprache. Dieser Modus wurde lokal samt Serverlogik getestet. |
| Öffentliche Version | Noch nicht erstellt | Die Website und die Logo-URL sind erreichbar. Die Inhaberschaft des Projektpfads ist bestätigt. Die OAuth-Prüfung, die endgültige Bereitstellung und der Installationstest stehen noch aus. |

Für alle Fassungen bleiben die Rechte `documents.currentonly`, `script.container.ui` und `drive.file` unverändert. Die Docs-Revision und die privaten Drive-Berechtigungen liegen in verschiedenen Diensten. Die Freigabe wird vor dem Schreiben und bei der PDF-Ausgabe erneut geprüft. Ein gleichzeitiger Freigabewechsel innerhalb des API-Aufrufs lässt sich nicht durch die Docs-Revision ausschließen. Während des Laufs bitte nicht freigeben oder weiterbearbeiten.

## Nachbau und Auslieferung

Mit Node 24 oder 26 und Python ab 3.10 im Projektstamm. Für die Referenzprüfung zusätzlich LuaTeX. Die Laufzeit braucht keine npm-Pakete.

```bash
python3 -B scripts/release.py --check --tex
python3 -B scripts/release.py --tex --out output/kandidat
cd output/kandidat
sha256sum --check SHA256SUMS
```

Der [Paketbau](../scripts/release.py) kopiert ausschließlich die [geprüfte Dateiauswahl](../scripts/source-files.txt) in einen leeren Ordner, prüft den Stand und erzeugt das Add-on und die Website ein zweites Mal. Er bricht bei ungleichen Bytes, falschen Berechtigungen oder verdächtigen Pfaden ab. Die Prüfung deckt nicht alle denkbaren privaten Daten ab. Vor jeder Freigabe auch manuell prüfen. ZIP-Dateien enthalten feste Reihenfolge und Zeitstempel. Eine Prüfsumme ist keine Signatur. Die [Prüfung auf GitHub](https://github.com/MarvinElling/Hyphenwise/actions/runs/52256346404) war mit Node.js 24 und 26 erfolgreich.

- **Source** enthält die geprüften Projektdateien und synthetischen Testdokumente ohne Git-Historie, private Proben oder Build-Ausgaben. Vor einer öffentlichen Übertragung auch die Autorendaten der bisherigen Commit-Historie prüfen.
- **Add-on** enthält ausschließlich `appsscript.json`, `Code.gs`, `Sidebar.html`, Lizenz und Quellenhinweise. Nur die ersten drei Dateien ins vorgesehene Apps-Script-Projekt übernehmen. Die allgemeine Fassung getrennt vom privaten Testprojekt betreiben.
- **Site** enthält die aktualisierte Wortprobe, Hilfe, Datenschutzhinweise und Nutzungsbedingungen in zwei Sprachen. Nach dem Entpacken `index.html` öffnen. Nach der [Veröffentlichung über GitHub Pages](https://github.com/MarvinElling/Hyphenwise/actions/runs/52256343106) am 28. Dezember 2026 stimmten alle 19 über HTTPS abgerufenen Dateien bytegenau mit dem RC3-Paket überein. Die [nachfolgende Aktualisierung](https://github.com/MarvinElling/Hyphenwise/actions/runs/52257466815) ergänzte den Kontakt in der deutschen und englischen Hilfe und den Datenschutzhinweisen. Alle 19 Dateien des neuen Builds und die separate HTML-Nachweisdatei wurden erneut per HTTPS abgeglichen.

## Vor der öffentlichen Freigabe

1. **Verantwortung und Datenschutz festlegen.** Der Betreiber und der [Supportkontakt](https://marvinelling.github.io/Hyphenwise/help.html) sind auf der Website angegeben. Die Frist für die Aufbewahrung und der Löschweg für nicht mehr erreichbare Kopien sind noch zu klären. Die Verwaltungsansicht kann auch Belege zu gelöschten Dateien in Gruppen von bis zu 25 entfernen. Maßgeblich ist der zuletzt vom Add-on bestätigte Stand. Alte Belege ohne verlässliche Statusangabe, laufende Vorgänge und die aktuelle Kopie sind ausgenommen. Ein Prozess für verbleibende Ausnahmefälle und die maximale Aufbewahrung ist offen. Die Entwürfe auf die tatsächliche Installation, das Hosting und die Betreiberangaben abstimmen. [Google zu Nutzerdaten](https://developers.google.com/terms/api-services-user-data-policy) · [Workspace-Datenrichtlinie](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)
2. **Domain und Produktnamen prüfen.** Google Search Console hat am 28. Dezember 2026 den URL-Präfix `https://marvinelling.github.io/Hyphenwise/` bestätigt. Die HTML-Nachweisdatei beim Aktualisieren des Zweigs `gh-pages` beibehalten. Die Inhaberschaft der gesamten Domain `marvinelling.github.io` bleibt für die OAuth-Markenprüfung offen. Es gibt keine zusätzliche persönliche Startseite für diesen Zweck. Die Namenssuche war eine Vorprüfung. [Google zur Markenprüfung](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)
3. **Paket für die Einreichung prüfen.** Das 128-Pixel-PNG liegt auf GitHub Pages. Falls sich der Host ändert, Logo-URL, Website und Cloud-Angaben gemeinsam aktualisieren und die neue Kennung prüfen. Nur die beiden Google-Dokument- und PDF-Linkpräfixe und die drei freigegebenen Berechtigungen verwenden. [Google zu URL-Präfixen](https://developers.google.com/apps-script/manifest/allowlist-url)
4. **In einem separaten, vom Betreiber autorisierten Projekt prüfen.** Das eigene Standard-Cloud-Projekt ist angelegt. Docs API, Drive API und Marketplace SDK sind aktiviert. Manifest, Servercode und Seitenleiste im separaten Apps-Script-Projekt stimmten nach erneutem Öffnen mit dem RC3-Add-on-Paket überein. Vor der Verknüpfung verlangt Google die Konfiguration des OAuth-Zustimmungsbildschirms. Danach Bereitstellung, Sichtbarkeit und OAuth-Status überprüfen. Rechte in allen drei Konfigurationen abgleichen. Einzelinstallation, verwaltete Installation, Ablehnung, Entzug, Wechsel des Kontos und erneute Installation testen. Ein zweites Konto oder einen Testmandanten und die Entscheidung zur öffentlichen Sichtbarkeit stellt der Betreiber. [Google zum Veröffentlichungsprozess](https://developers.google.com/workspace/add-ons/how-tos/publish-add-on-overview)
5. **Externe Abnahme.** Die konkurrierenden britischen Trennstellen fachlich prüfen und weitere Textsorten einbeziehen. Die neuen Druckbelege zeigen nur einzelne verwendete Varianten. Die [vorbereiteten Blindbögen für die neuen 3.600 Fälle](../spike/stufe-0/audit/language/README.md) von zwei sprachkundigen Personen je Variante getrennt bearbeiten lassen. Die Erhebung und die Auswertung sind vorbereitet. Es liegen keine ausgefüllten Urteile vor. Die automatisierte Prüfung und der Prüfagent ersetzen diese Personen nicht. Tastatur, Vergrößerung, Screenreader, Webbrowser-Downloads und die Pilotgruppe aus dem [Releaseplan](RELEASE.md) mit Zustimmung durchführen. Bei unklaren Berechtigungen, verlorenen Textstellen oder falsch freigegebenem PDF die Auslieferung stoppen.
6. **Erst nach diesen Entscheidungen einreichen.** Die [deutschen und englischen Texte und Grafiken](marketplace/LISTING.md) an die tatsächliche Freigabe anpassen. Authentische Screenshots des endgültigen Builds im Store-Format aufnehmen. Die je nach Konfiguration erforderlichen Google-Prüfungen abschließen. [Google zur Einreichung](https://developers.google.com/workspace/marketplace/create-listing) · [Prüfkriterien](https://developers.google.com/workspace/marketplace/about-app-review)

## Rückkehr bei einem Fehler

Vor Freigabe die letzte abgenommene Versionsnummer, Dateiprüfsummen und Manifestfassung sichern. Zunächst die Verteilung der fehlerhaften Version stoppen. Bestehende Kopien niemals pauschal bereinigen. Eine frühere Version nur mit kompatiblem Belegformat und identischen Rechten wieder aktivieren. Andernfalls die Schreibfunktion sperren, die Nutzer auf ihr unverändertes Original verweisen und eine neue Kopie nach der Korrektur testen. Änderungen an fremden Dokumenten oder Freigaben sind kein Bestandteil dieses Verfahrens.
