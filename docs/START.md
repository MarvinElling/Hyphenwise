# Erste Schritte mit Hyphenwise

## Deutsch

Für die private Erprobung steht die [Testinstallation](../spike/stufe-0/TEST-ADDON.md) zur Verfügung. Die Wortprobe im Webseitenpaket läuft direkt über `index.html`. Sie benötigt kein Google-Konto.

1. Starte mit einem erfundenen Dokument in Google Docs mit genau einem Tab, einer Spalte und Seitenformat. Kläre offene Änderungsvorschläge. Lass Hyphenwise rechts auf genau diese Datei zugreifen.
2. Erstelle eine private Arbeitskopie, öffne sie und wähle in der Kopie wieder **Hyphenwise → Silbentrennung öffnen**. Kontrolliere, dass dort „Private Arbeitskopie“ steht. Nur das Original bleibt der aktuelle gemeinsame Arbeitsstand.
3. Wähle die Sprache des ganzen Textes und **Ausgewogen** oder **Kompakt**. Der Schalter oben rechts ändert die Sprache der Oberfläche. Bei Namenslisten kannst du unter **Wörter schützen** auch **Wörter mit großem Anfangsbuchstaben schützen** aktivieren. Dann bleiben ebenso deutsche Substantive und Satzanfänge ganz. Starte die Vorprüfung.
4. Öffne **Geplante Trennungen ansehen**. Über **Mögliche Familiennamen prüfen** kannst du geplante Trennungen mit einer zweiten Liste abgleichen. Auch Ortsnamen und alltägliche Wörter können darin vorkommen. Klicke auf eine Trennung, um das ganze Wort zu schützen, oder übernimm alle Vorschläge. Eine Änderung verwirft den bisherigen Plan. Prüfe den Text erneut. Die Liste enthält höchstens 500 verschiedene Wörter und gilt bis zum Schließen der Seitenleiste.
5. Bestätige das Setzen. Lass die Kopie während des Laufs privat, geöffnet und unbearbeitet. Bei Erfolg lade das geprüfte PDF herunter oder speichere es privat in Drive. Kontrolliere die Ausgabe.
6. Wähle **Eigene Trennungen entfernen**, bevor du die Kopie bearbeitest. Die separate PDF-Datei bleibt erhalten. Lösche nicht mehr benötigte Testdateien selbst in Drive.

Bei Verbindungsabbruch öffne die Seitenleiste wieder. **Status prüfen** sucht nach der früheren Kopie. Ein aufgegebener Auftrag löscht keine Dateien. Eine nicht bestätigte Änderung gibt kein PDF frei. Wenn der Dokumentstand unklar ist, sichere eigene Änderungen und verwende eine neue Kopie. Ersetze nie pauschal alle Bindestriche. Bei einem blockierten Download verwende das Speichern in Drive.

## English

The private release candidate requires a test deployment. The static word demo opens as `index-en.html` and needs no Google account.

1. For a test deployment, use an independent Apps Script project and synthetic Google Docs files. In the project folder run `node spike/stufe-0/tools/build-addon.js --test-source=YOUR_TEST_DOCUMENT_ID`. Copy only the generated `appsscript.json`, `Code.gs` and `Sidebar.html` into that project. Use **Deploy → Test deployments → Google Workspace add-on**. Check the three scopes in the manifest. The test build starts in German.
2. Use Pages mode, a single tab, one column and no open suggestions. In the right panel select **Hyphenwise**, then **Dieses Dokument auswählen**. Select **Arbeitskopie erstellen** to make a private working copy. Open it via **Arbeitskopie öffnen**. Start **Silbentrennung öffnen** in that copy.
3. Choose **English** for the interface. Select the document language separately. Start with **Balanced**. For lists of names, **Protect words** includes **Keep words starting with a capital letter whole**. This option also protects German nouns and sentence beginnings. Choose **Check document**. Under **Review planned breaks**, choose **Check for possible surnames** to flag likely names. Common words can match too. Protect individual words or all suggestions. Check again after changing the list or any setting. The list is local to this panel and holds up to 500 distinct words.
4. Confirm and apply. Leave the file private and stop editing while the sidebar is busy. Save the verified PDF privately in My Drive if the browser blocks direct downloads. Review the PDF before using it.
5. Remove the breaks before editing further. Real hyphens can affect copying and screen readers. Your original stays unchanged. Changes in either document do not sync. Delete test files in Drive when you no longer need them.

After an interruption, reopen the panel. Check the existing copy request before creating another one. If the document has changed and removal is blocked, preserve your own edits and start from a fresh copy. Avoid global search and replace. The verified PDF may differ from the live editor if the fonts differ.
