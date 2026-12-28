# Historische Messung und aktuelle Wortanalyse

Im Verzeichnis `spike/stufe-0` die [lokal erzeugte Stichprobe](README.md) für
den Vergleich verwenden. `PROBE` bezeichnet den Ordner mit den sechs JSON-Dateien.

```bash
node audit/language/report.js "$PROBE" --check
node audit/language/report.js "$PROBE" --compare
node audit/language/report.js "$PROBE" --check-comparison
node --test tests/independent-regression.test.js tests/language-audit.test.js
```

- `--check` prüft die 15 archivierten Add-on-Läufe von `e4be8830` gegen
  `observations.json` und `metrics.json`. Beide Dateien bleiben unverändert.
- `--compare` vergleicht die **angebotenen Trennstellen isolierter Wortformen**
  des früheren und des lokalen Sprachkerns. Die Ausgabe enthält nur Summen und
  Versionsangaben. Sie sagt nichts über die Trennung im konkreten Satz, den
  Seitenumbruch oder die Zahl aktuell gedruckter Striche aus.
- `--check-comparison` vergleicht diese Neuberechnung mit [regression.json](regression.json).
  Die Kennung `currentLanguageSha256` umfasst die acht Sprachmodule in der in
  [regression.js](regression.js) festgelegten Reihenfolge. Eine Änderung am
  Sprachkern erfordert eine erneute Auswertung und Prüfung der Differenzen.
  Die Tests ohne externe Dateien prüfen Rechenregeln, Summen und Kennung.

## Reproduktion von e4be8830

Für jede der sechs gehashten Dateien wurde im archivierten Sprachkern für
jede Zeile in der unveränderten Reihenfolge
`core.findBreaks(word, languages.select(locale).hyphenator)[0]?.breaks || []`
bestimmt. Das Ergebnis sind je Datei 2.400 bzw. 1.200 Positionslisten, auch
leere Listen. [score.js](score.js) enthält für jede dieser sechs Folgen
die SHA-256-Prüfsumme der UTF-8-Darstellung von `JSON.stringify` ohne Umbruch.

Für die vorliegenden Eingaben reproduzieren die unveränderten TeX-Pakete mit
ihren Ausnahmen und der Mindestlänge sechs alle 19.760 früheren Positionen.
Dieser Abgleich gilt ausschließlich für diese Eingaben. Jede Abweichung
stoppt die historische Prüfung vor der Auswertung der zugehörigen Live-Treffer.

## Auswertung

Je Sprachvariante stehen 2.200 reguläre Wortformen und 200 Namen in der
Hauptstichprobe. `whole` zählt Einträge ohne Angebot, auch solche, denen
schon vorher eine passende Trennstelle fehlte. Ein fehlendes Angebot ist
bei einem Namen oft erwünscht. `extra` bezeichnet nicht durch die jeweilige
Referenz gedeckte Stellen. Die englische Referenz Moby schränkt Aussagen
über britische Konventionen ein.

Beide englischen Zielreihen enthalten je 1.200 Zusammensetzungen.
Als Treffer zählt nur das Angebot an der vorgegebenen LADEC-Wortfuge.
Die 1.200 deutschen Ziele sind bereits in der Hauptstichprobe enthalten.
Sie liegen möglichst mittig im Wort und sind keine unabhängigen Belege für
Wortfugen. Die getrennte Auswertung für Namen zeigt den Einfluss des
Namensschutzes. `adjacent` zählt Zielwörter mit einem benachbarten Angebot.
Weitere Stellen bleiben in diesen Zielreihen unbewertet.
