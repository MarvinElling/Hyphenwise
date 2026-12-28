# Beiträge zu Hyphenwise

Der eigene Code steht unter der MIT-Lizenz. Reiche nur eigene Beispiele oder Material mit nachgewiesenen, für den jeweiligen Einsatz geeigneten Rechten ein. Die App bleibt kostenlos. Der aktuelle Schwerpunkt liegt bei Deutsch, US-Englisch und britischem Englisch.

## Fehler reproduzieren

1. Verwende ein geheimnisfreies, erfundenes Beispiel. Nenne Sprache, Großschreibung, Satzkontext, gewünschte und unerwünschte Stellen sowie deine Quelle. Bei einer Layoutfrage helfen Seitenformat, Schrift und Breite. Teile keine Dokument- oder Konto-IDs.
2. Trenne den Worttest vom Umbruchtest. Dass ein Wort ganz bleibt, kann bei genügend Platz die richtige Entscheidung sein. Melde Sicherheitsprobleme [vertraulich](SECURITY.md).
3. Ergänze vor der Änderung einen Gegenfall unter `spike/stufe-0/tests`. Prüfe Groß- und Kleinschreibung, zerlegte Umlaute, Satzanfang, Titel und Homonyme. Erhalte den ursprünglichen Wortlaut.
4. Führe `python3 -B scripts/release.py --check --tex` aus. Bei neuen Dateien die [Positivliste](scripts/source-files.txt) in sortierter Reihenfolge ergänzen. Lies die betroffenen Lizenztexte. Prüfe neue externe Daten unabhängig vom Entwicklungssatz.

## Sprachpakete und Freigabe

Die [Sprachdokumentation](spike/stufe-0/SPRACHEN.md) beschreibt Wort-API, Daten und Ergänzungen. Ein neuer Paketstand braucht Herkunft, Versions- und Prüfsumme, Randminima, Referenzwörter und eine sprachkundige Gegenprüfung. Keine öffentliche Ableitung der lokalen LADEC-Proben oder einzelner Wörter aus Nutzerdokumenten. Ersetze eine fehlgeschlagene Messung nie kommentarlos durch neue Erwartungswerte.

Dokumentiere sichtbare Änderungen in [CHANGELOG.md](CHANGELOG.md). Für den Marketplace sind ein erneuter Test im privaten Projekt und ein Vergleich der drei Berechtigungen nötig. Die externe Veröffentlichung erfolgt separat durch die Projektverantwortlichen.

## Contributing in English

Use a synthetic example with locale, context, expected breaks and a reference. Include tests for ambiguous forms and case. Run `python3 -B scripts/release.py --check --tex`. Review new paths in `scripts/source-files.txt`. No private documents, credentials, restricted word lists or Drive links. For sensitive reports see [SECURITY.md](SECURITY.md).
