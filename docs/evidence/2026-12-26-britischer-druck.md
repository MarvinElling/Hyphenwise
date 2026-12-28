# Britische Druckpraxis im Vergleich

26. Dezember 2026 · Ergänzung zur [Sprachprüfung](2026-12-26-sprachpruefung.md) · Lokale Prüfung der Wort-API von 0.1.0-rc.1

**Das US-Paket bot mehr der tatsächlich gedruckten Trennstellen an als das britische Paket.** Die 21 britischen Druckausgaben von 1933 bis 1964 zeigen einen eng begrenzten Sprachgebrauch. Sie enthalten keine Liste verbotener Trennstellen. Aus diesem Vergleich lässt sich weder die Präzision der Programme noch die heute übliche Schreibpraxis in Großbritannien ableiten.

## Was beobachtet wurde

Im Text und in den Koordinaten von 3.290 gescannten Seiten waren 1.764 verschiedene Kombinationen aus Wort und Trennposition erkennbar. Nach Wortschatzprüfung, Abgleich mit durchgehend geschriebenen Wörtern und Ausschlüssen blieben 1.332 Stellen in 1.094 Wortformen. Beide Sprachpakete setzen rechts mindestens drei Zeichen voraus. Sechs Stellen mit nur zwei Zeichen rechts blieben daher im Gesamtwert sichtbar, entfielen aber im direkten Vergleich der erreichbaren Positionen.

| Bereich | Wortformen | Stellen | Beide | Nur UK | Nur US | Keines |
|---|---:|---:|---:|---:|---:|---:|
| Alle berücksichtigten Belege | 1.094 | 1.332 | 1.045 | 54 | 184 | 49 |
| Gemeinsame Randminima | 1.088 | 1.326 | 1.045 | 54 | 184 | 43 |
| Davon in mehreren Dokumenten | 469 | 560 | 460 | 19 | 73 | 8 |
| Mit eindeutiger Moby-Schreibweise | 797 | 985 | 775 | 40 | 140 | 30 |
| Davon Position fehlt in Moby | 54 | 55 | 3 | 22 | 9 | 21 |

Die beiden Teilgruppen „in mehreren Dokumenten“ und „mit eindeutiger Moby-Schreibweise“ beziehen sich jeweils auf die 1.326 erreichbaren Positionen. Ihre Überschneidungen sind beabsichtigt.

- Das britische Paket deckte 1.099 dieser 1.326 Stellen ab (82,88 %). Für die 1.088 Wörter schlug es insgesamt 2.111 Stellen vor, im Mittel 1,94 pro Wort.
- Das US-Paket deckte 1.229 Stellen ab (92,68 %). Es schlug 2.162 Stellen vor, im Mittel 1,99 pro Wort. Wer mehr Stellen anbietet, hat mehr Chancen, einen belegten Umbruch zu treffen. Über die Güte der übrigen Vorschläge sagt das nichts aus.
- Bei den 560 Positionen aus mindestens zwei verschiedenen Publikationen lagen die Werte bei 479 für UK und 533 für US. Auch verschiedene Publikationen können identische Formulierungen wiederholen.
- Von 55 gedruckten Stellen, die im eindeutigen kleingeschriebenen Moby-Eintrag fehlen, traf UK 25 und US 12. Damit gibt es Belege für beide Richtungen. Die Abweichungen zur Moby-Liste brauchen ein eigenes Urteil.

## Auswahl vor der Messung

Die [21 Originalquellen mit Prüfsummen](../../spike/stufe-0/audit/language/uk-print-inputs.json) stammen aus dem britischen Gesetzesarchiv. Dazu gehören die Druckausgaben zum [lokalen Verwaltungsrecht von 1933](https://www.legislation.gov.uk/ukpga/Geo5/23-24/51/pdfs/ukpga_19330051_en.pdf), zur [Einkommensteuer von 1952](https://www.legislation.gov.uk/ukpga/1952/10/pdfs/ukpga_19520010_en.pdf) und zum [Bibliothekswesen von 1964](https://www.legislation.gov.uk/ukpga/1964/75/pdfs/ukpga_19640075_en.pdf). Die Auswahl ist eine Gelegenheitsstichprobe. Einige Scanbände enthalten auch Teile der benachbarten Drucksachen. Moderne Berichte mit vorwiegend festen Bindestrichen wurden bei der Quellensuche verworfen. Die britischen TeX-Muster stammen aus einer anderen Quelle, einer Liste von Oxford University Press. Die Wörter dieser Liste sind für einen Abgleich von Überschneidungen nicht verfügbar. [Herkunft der Muster](https://ctan.org/pkg/ukhyph?lang=en)

1. Poppler 24.02.0 las die gedruckten Zeichen in Ausgabereihenfolge und getrennt davon mit den Koordinaten der Wortblöcke aus. Beide Verfahren nutzen dieselbe bereits vorhandene Texterkennung im PDF. Bei einigen älteren PDFs rekonstruierte Poppler beim Öffnen die Querverweistabelle.
2. Schriftbild und Ausgabereihenfolge mussten auf derselben Seite dieselben Wortteile liefern. Im selben Textblock musste die erste Zeile mit dem Wortanfang und einem Strich enden und die nächste mit dem restlichen Wort beginnen. Zeilenbreite, Zeilenabstand und Einzug wurden begrenzt. Je Seite und Position genügte ein Vorkommen.
3. Aufnahme nur bei kleinen lateinischen Buchstaben a bis z und mindestens sechs Zeichen. Das Wort musste als Ganzes in der britischen SCOWL-Liste und an anderer Stelle im Text vorkommen. Kam das Wort auch innerhalb einer Zeile mit Bindestrich vor, schied es aus. Der Filter entfernt viele Mehrdeutigkeiten. Schreibvarianten, feste Bindestriche und fehlerhafte Texterkennung bleiben mögliche Fehlerquellen.
4. Die sechs früheren Prüfdateien und drei neueren Proben zu Wortfugen und Namen wurden ausgeschlossen. Auch die Entwicklungswörter aus der Auswahlliste in `sample.excluded()` entfielen. Erst nach dem Fixieren der Prüfsumme über alle Wortformen, Positionen und Fundorte lief die Wortanalyse beider Sprachpakete. Moby diente nur zum anschließenden Vergleich.
5. Als Sichtkontrolle wurden die ersten zwölf Paare nach Sortierung über SHA-256 der Python-Darstellung von `[Wort, Position]` und je vier weitere, ausschließlich von UK oder US angebotene Paare aus derselben Reihenfolge geprüft. Im ersten Fundort jedes Paars war der entsprechende Umbruch in allen 20 gerenderten Seitenausschnitten zu sehen. Diese technische Stichprobe ist keine unabhängige sprachliche Beurteilung.

## Konsequenz

Die 184 ausschließlich in der US-Variante angebotenen Stellen bleiben ein Prüfauftrag für britische Fachleute. Priorität haben die 73 unter ihnen, die in mindestens zwei Dokumenten vorkommen. Auch die 54 allein vom britischen Paket vorgeschlagenen Stellen und eine zufällige Vergleichsgruppe sind zu beurteilen. Vor einer Änderung an den Regeln braucht es gegenwärtige britische Belege zu zulässigen und irreführenden Trennungen sowie eine neue, zuvor unbenutzte Kontrollgruppe.

Die Ergebnisse messen das Angebot einzelner Trennpositionen in der Wort-API. Ob die Typografie im echten Add-on eine Position tatsächlich nutzt, wurde auf der [separaten Google-Docs-Stichprobe](2026-12-26-wortfugen.md) geprüft. Es wurde kein historisches Dokument in Google Docs hochgeladen.

[Rechenweg](../../spike/stufe-0/audit/language/README.md#historische-britische-druckausgaben) · [Aggregierte Zähler und Prüfsumme](../../spike/stufe-0/audit/language/uk-print-results.json)
