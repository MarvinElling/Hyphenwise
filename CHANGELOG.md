# Änderungen

## 0.1.0-rc.3 · 27. Dezember 2026

- Deutliche Titel und Namensfelder schützen unbekannte Schreibweisen auch vor und nach ihrer Nennung in derselben Prüfung. Schwächere Hinweise wirken lokal. Ein zusätzlicher Schalter schützt Großanfänge.
- Das britische Paket ergänzt belegte Varianten und berücksichtigt weitere Endungen. Die US-Worttrennung bleibt im Vergleich unverändert. Die lokale Wortprobe zeigt eng benachbarte Alternativen als einzelne Wörter an.
- [Sechs private Docs-Läufe, 935 geprüfte Trennungen und 22 britische Fachberichte](docs/evidence/2026-12-27-kontext-uk.md) dokumentieren Wirkung und Grenzen. Die Berechtigungen bleiben unverändert. Seit dem 28. Dezember 2026 sind die [Wortprobe](https://marvinelling.github.io/Hyphenwise/) und die [RC3-Pakete](https://github.com/MarvinElling/Hyphenwise/releases/tag/v0.1.0-rc.3) öffentlich verfügbar.

## 0.1.0-rc.2 · 27. Dezember 2026

- Die [zweisprachige Website](https://marvinelling.github.io/Hyphenwise/) ist öffentlich. Die Wortprobe läuft lokal im Browser. Das Add-on bleibt im privaten Test.
- Der Namensindex enthält 111.441 Schreibweisen. Vornamen sind getrennt erfasst. Initialen, Zuschreibungen, Firmenbezeichnungen und Namen wie „Alexander Müller“ werden besser erkannt.
- Die Wort-API meldet mehrdeutige Schreibweisen mit `ambiguousName`. Die Wortprobe erklärt den Unterschied zwischen „Müller“ und „Dr. Müller“.
- [4.500 Wortformen und vier Läufe in Google Docs](docs/evidence/2026-12-27-namen.md) dokumentieren den Nutzen der Zusatzliste und fehlende Namenshinweise.
- Der allgemeine Build verwendet das öffentliche 128-Pixel-Symbol. Die drei OAuth-Berechtigungen sind unverändert.

## 0.1.0-rc.1 · 26. Dezember 2026

Erster lokal paketierter Kandidat für die private Erprobung. Die öffentliche Store-Freigabe steht aus.

- Private Arbeitskopien, Einzelfreigabe und revisionsgebundene Änderungen. Bei unbestätigter Kopierantwort lässt sich der Auftrag suchen oder ohne Dateilöschung aufgeben.
- Deutsche und englische Oberfläche mit getrennten Paketen für de-DE, en-US und en-GB. Ausgewogener und kompakter Umbruch, erkennbare Wortfugen, automatische Namenshinweise und lokale Wortvorschau mit Schutzliste.
- Kontrolle im PDF, begrenzte automatische Korrekturen und optionale private PDF-Speicherung in Drive mit Prüfsummenvergleich.
- Freiwillige Zusatzprüfung geplanter Trennungen anhand von 389.976 Schreibweisen von Familiennamen. Abgleich und Auswahl laufen im Browser.
- Die Verwaltung der Kopierbelege schützt laufende Aufträge und erlaubt das Entfernen alter Zuordnungen ohne Löschen der Dateien in Drive.
- Schutz bei offenen Vorschlägen, mehrspaltigen oder seitenlosen Dokumenten, beschädigten PDFs und sehr langen Eingaben.
- Wort-API v1 und statische Wortprobe, Release-Pakete, Prüfsummen, lokale Tests und CI-Konfiguration.
- [Messwerte und Grenzen](docs/evidence/2026-12-26-wortfugen.md) · [Offene Punkte](docs/FREIGABE.md)

Ältere Prototypen sind unter [Nachweise](docs/RELEASE.md) dokumentiert. Bei früheren Markierungen bleibt die Rücknahme gesperrt. Bitte mit einer frischen Kopie starten.
