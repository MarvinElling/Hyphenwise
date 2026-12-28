# Hyphenwise

**Kostenlose Silbentrennung für Google Docs** mit Deutsch, US-Englisch und britischem Englisch. Hyphenwise plant den Satz anhand des PDF-Umbruchs. Das Original bleibt schreibgeschützt. Erst nach der Bestätigung fügt das Add-on echte Bindestriche in einer privaten Arbeitskopie ein und prüft das PDF erneut.

[Wortprobe ohne Anmeldung](https://marvinelling.github.io/Hyphenwise/) · [Hilfe](https://marvinelling.github.io/Hyphenwise/help.html) · [Datenschutz](https://marvinelling.github.io/Hyphenwise/privacy.html)

**Add-on 0.1.0-rc.3 · Private Erprobung.** Der Google Workspace Marketplace ist noch nicht freigeschaltet. Für die Erprobung bitte synthetische Dokumente verwenden. [Aktueller Freigabestand](docs/FREIGABE.md) · [Testinstallation](spike/stufe-0/TEST-ADDON.md) · [Schritt für Schritt](docs/START.md)

| Vorher | Mit Hyphenwise |
|---|---|
| ![Deutscher Beispielabsatz mit großen Lücken](docs/evidence/2026-12-24-blocksatz-vorher.png) | ![Derselbe Absatz mit ausgewählten Trennungen](docs/evidence/2026-12-24-blocksatz-nachher.png) |

Im Umfangstest mit RC1 wurden aus 25 Seiten 24. Das Add-on hat 38 von 308 geplanten Trennungen im Nachlauf entfernt. Die verbliebenen 270 standen im PDF am Zeilenende. Das Beispiel enthält besonders viele lange Wörter. Das Ergebnis ist keine Schätzung für beliebige Dokumente.

- **Ausgewogen** begrenzt auf zwei aufeinanderfolgende Trennzeilen je Absatz. **Kompakt** priorisiert kleinere Lücken.
- Initialen, Titel und Vornamen helfen beim Erkennen von Eigennamen. „A. Müller“ bleibt ganz. „Müller“ allein kann auch ein Beruf sein. Die Wortvorschau schützt ausgewählte Wörter im ganzen Text. Ein optionaler Vergleich mit 389.976 Schreibweisen von Familiennamen macht auf mögliche Treffer aufmerksam. Es bleiben mehrdeutige Wörter und unerkannte Namen.
- In der aktuellen Prüfung helfen deutliche Titel oder Namensfelder auch bei Wiederholungen unbekannter Namen. Für Namenslisten lässt sich unter **Wörter schützen** der Schutz aller Wörter mit großem Anfangsbuchstaben einschalten. Das erfasst auch deutsche Substantive und Satzanfänge.
- Die Kopie braucht einen Tab, eine Spalte, Seitenformat und geklärte Änderungsvorschläge. Text in Tabellen, verlinkte Bereiche und unklare Umbrüche können ausgelassen werden.
- Für die Ausgabe zählt das verifizierte PDF. Die Bindestriche beeinflussen Suche, Textübernahme und Vorlesen. Entferne sie vor dem Weiterarbeiten. Die Arbeitskopie synchronisiert sich nicht mit dem Original.

## In English

Free, open-source hyphenation for Google Docs. Choose German, American English or British English in a German or English sidebar. Review breaks before applying them to a private working copy. Download the checked PDF or save it privately in My Drive. Remove the hard hyphens before editing. The add-on is in private testing. [Try a word without signing in](https://marvinelling.github.io/Hyphenwise/index-en.html) · [English quick start and limitations](docs/START.md#english) · [Security](SECURITY.md)

## Lokal ausprobieren

Für die reine Wortprobe reicht Node.js 24 oder 26. Keine Paketinstallation, Google-Anmeldung oder Netzanfrage erforderlich.

```bash
node -e 'console.log(require("./spike/stufe-0/src/analysis").analyseWord("Schifffahrt", "de-DE"))'
python3 -B site/build.py output/demo
```

Danach `output/demo/index.html` lokal öffnen. Dieselbe Wort-API steht außerhalb von Docs zur Verfügung. [Schnittstelle und Sprachdaten](spike/stufe-0/SPRACHEN.md)

## Testen und paketieren

Mit Node.js und Python 3.10 oder neuer. Der vollständige Vergleich mit LuaTeX benötigt zusätzlich `luatex`.

```bash
python3 -B scripts/release.py --check
python3 -B scripts/release.py --tex
```

Der zweite Befehl erzeugt drei getrennte ZIP-Dateien mit Prüfsummen in einem neuen Ordner unter `output/`. Die [Dateiliste](scripts/source-files.txt) begrenzt den Inhalt. Bei erneutem Bau ein neues Ziel mit `--out` angeben. Der normale Einzelbuild `node spike/stufe-0/tools/build-addon.js` erlaubt nur die Vorprüfung. Die private Testbereitstellung und der allgemeine Kandidat unterscheiden sich in der Auswahl des Originals. Beide schreiben ausschließlich in nachgewiesene private Arbeitskopien. [Installations- und Freigabeweg](docs/FREIGABE.md)

## Messungen

- [RC3 mit sechs echten Docs-Läufen, unbekannten Namen und britischen Druckbelegen](docs/evidence/2026-12-27-kontext-uk.md). Die [Wortprobe](https://marvinelling.github.io/Hyphenwise/) nutzt RC3. Die [Pakete mit Prüfsummen](https://github.com/MarvinElling/Hyphenwise/releases/tag/v0.1.0-rc.3) stehen als Vorabversion bereit.
- [RC2 mit 4.500 Wortformen, vier echten Docs-Läufen und einer Prüfung nach Neustart](docs/evidence/2026-12-27-namen.md)
- [Frühere Wortfugen- und Namenprobe mit zwölf Sprachläufen und sieben Dokumenttests](docs/evidence/2026-12-26-wortfugen.md)
- [Frühere Sprachprüfung mit 2.400 Wortformen je Variante](docs/evidence/2026-12-26-sprachpruefung.md) und [Vergleich zum aktuellen Sprachkern](spike/stufe-0/audit/language/regression.md)
- [Typografie und Vergleich mit Word und LibreOffice](docs/evidence/2026-12-26-typografie.md)
- [Parallele Bearbeitung und Revisionsschutz](docs/evidence/2026-12-25-atomare-aenderungen.md) · [Automatische Arbeitskopie](docs/evidence/2026-12-25-arbeitskopie.md)
- [Änderungen](CHANGELOG.md) · [Beiträge](CONTRIBUTING.md) · [Sicherheit](SECURITY.md) · [MIT-Lizenz](LICENSE) · [Lizenzen der Sprachdaten](THIRD_PARTY_NOTICES.md)
