# Unabhängige Sprachprüfung im Google-Docs-Add-on

26. Dezember 2026 · Privates Add-on `e4be8830` · Deutsch, US-Englisch, britisches Englisch

## Ergebnis für den Release

Das Mengenziel ist für alle drei Sprachvarianten erreicht. Je 2.400 Wortformen
wurden gegen externe Trennangaben geprüft. Im echten Add-on erhielten je Variante
mehr als 1.400 unterschiedliche Wörter einen im PDF bestätigten Trennstrich.
**Die sprachliche Freigabe bleibt offen.** Die Beispiele zeigen problematische
Trennungen bei Namen und Wortfugen. Für britisches Englisch fehlt außerdem ein
ausreichend großes, eigenständiges britisches Verzeichnis erlaubter Trennstellen.

Die Prüfungen liefen mit unverändertem Sprachkern und unveränderten Sprachpaketen.
Niemand hat die Ausnahmen an die Messdaten angepasst. Die Unabhängigkeit bezieht
sich auf die Herkunft der Vergleichsangaben. Zwei sprachkundige Personen haben die
strittigen Fälle noch nicht unabhängig im Satzzusammenhang beurteilt.

[Messwerte](../../spike/stufe-0/audit/language/metrics.json) ·
[Positionen und Laufzeiten](../../spike/stufe-0/audit/language/observations.json) ·
[Quellen, Nachbau und Prüfverfahren](../../spike/stufe-0/audit/language/README.md)

## 1 · Wie viele angebotene Stellen belegt die externe Quelle?

| Variante | Wortformen | Vollständig gleich | Nur im Add-on / angeboten | Nur in Quelle / erwartet | Präzision | Abdeckung |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| de-DE | 2.400 | 2.207 | 27 / 5.844 | 202 / 6.019 | 99,54 % | 96,64 % |
| en-US | 2.400 | 1.478 | 204 / 4.246 | 1.134 / 5.176 | 95,20 % | 78,09 % |
| en-GB | 2.400 | 1.027 | 900 / 4.107 | 1.928 / 5.135 | 78,09 % | 62,45 % |

Präzision ist der Anteil der angebotenen Stellen, die auch die Quelle nennt.
Abdeckung ist der Anteil der Referenzstellen, die der Trenner anbietet. Ein Wort
zählt nur dann als vollständig gleich, wenn beide Mengen identisch sind. Die
Randminima gelten für beide Mengen. Fachlich zulässige Alternativen, Eigennamen
und verschiedene Konventionen können zu Unterschieden führen.
**Die Prozentsätze sind Übereinstimmungen mit Quellen. Sie geben keine
Fehlerwahrscheinlichkeit für einen beliebigen Text an.**

- **Deutsch** verwendet die Trennangaben des [deutschen Wiktionary über Wiktextract und Kaikki](https://kaikki.org/dewiktionary/rawdata.html).
  Die Auswahl umfasst 650 Substantive, 350 Verben, 300 Adjektive, 400 lange Formen,
  400 fachlich markierte Einträge, 200 Namen und 100 ungetrennte Kontrollformen.
  Von 27 zusätzlich angebotenen Stellen stammen 18 aus der Gruppe der Namen.
- **Englisch** verwendet [Grady Wards Moby Hyphenation List](https://www.gutenberg.org/cache/epub/3204/pg3204-images.html).
  [SCOWL](https://wordlist.aspell.net/scowl_v1-readme/) grenzt den Wortschatz ab.
  Pro Variante stehen 1.000 Formen nur in der jeweiligen regionalen Liste. Die
  übrigen 1.400 Formen kommen in beiden Auswahlen vor. Darunter sind 200 Namen,
  200 mögliche Zusammensetzungen und 100 ungetrennte Kontrollen. Gleiche
  Schreibweise bedeutet keine identische Satzkonvention. Bei 627 der 1.400
  gemeinsamen Wortformen unterscheiden sich die angebotenen Stellen.
- **Britische Konvention** lässt sich mit Moby allein nicht beurteilen. Die
  [britischen TeX-Muster](../../spike/stufe-0/vendor/tex-hyphen/hyph-en-gb.tex)
  gehen auf eine eigene Wortliste der Oxford University Press zurück. Eine
  Anpassung an Moby könnte legitime Unterschiede beseitigen. Bei den je 1.000
  regionalen Schreibweisen beträgt die Übereinstimmung der Angebote mit Moby
  95,54 % für US und 76,34 % für GB. Der zweite Test in Abschnitt 3 prüft
  deshalb eine von Moby unabhängige Eigenschaft.

### Getrennte Schlussprüfung

Die Stichprobe wurde per Hash ausgewählt und vor der Auswertung fixiert. Je Gruppe
blieb jedes fünfte Wort beim ersten Vergleich außen vor. Die folgenden Werte
stammen aus dem separaten Aufruf für diesen Teil. Die Gesamtwerte oben enthalten ihn.

| Variante | Gleiche Wörter / 480 | Zusätzlich / angeboten | Fehlend / erwartet | Präzision | Abdeckung |
| --- | ---: | ---: | ---: | ---: | ---: |
| de-DE | 442 | 5 / 1.166 | 38 / 1.199 | 99,57 % | 96,83 % |
| en-US | 290 | 42 / 856 | 234 / 1.048 | 95,09 % | 77,67 % |
| en-GB | 208 | 187 / 838 | 404 / 1.055 | 77,68 % | 61,71 % |

Die Streuung wurde zusätzlich in 5.000 Wiederholungen mit Zurücklegen geschätzt.
Dazu wurden innerhalb jeder Gruppe jeweils vollständige Wörter samt allen
Trennstellen neu gezogen. Die mittleren 95 % der Werte für Präzision und Abdeckung
lagen bei **99,37–99,69 % und 96,17–97,10 %** für Deutsch, **94,55–95,85 %
und 76,92–79,25 %** für US und **76,83–79,35 % und 61,08–63,74 %** für GB.
Diese Spannen gelten für den gewählten Wortmix. Sie berücksichtigen weder
systematische Unterschiede der Wörterbücher noch die Abhängigkeit verwandter
Wortformen.

Die bisherige Projektsammlung und die Wörter aus den beiden Testtexten wurden
vor der Auswahl ausgeschlossen. Ein US-Wort ist zugleich eine mitgelieferte
TeX-Ausnahme. Ohne dieses Wort ergeben sich 95,19 % und 78,08 %. Weitere
Überschneidungen mit historischen Eingabedaten der TeX-Muster lassen sich nicht
ausschließen. Die Schlussstichprobe ist nach diesem Lauf bekannt. Für Änderungen
an den Sprachregeln braucht die nächste Schlussprüfung neue Wörter.

## 2 · Was stand wirklich am Zeilenende?

Die 2.400 Wörter standen je Sprache in 60 Absätzen zu 40 Wörtern. Die folgende
Tabelle enthält nur die eingefügten Wortlisten. Vorhandener Kontrolltext ist
ausgeschlossen. „Ausgewogen“ ist der Standardmodus.

| Variante | Breite und Modus | Wörter geprüft | PDF-Stellen | Davon in der Quelle | Anteil |
| --- | --- | ---: | ---: | ---: | ---: |
| de-DE | breit, ausgewogen | 2.320 | 192 | 191 | 99,48 % |
| de-DE | schmal, ausgewogen | 2.400 | 228 | 226 | 99,12 % |
| de-DE | schmal, kompakt | 2.400 | 375 | 369 | 98,40 % |
| en-US | breit, ausgewogen | 2.240 | 118 | 108 | 91,53 % |
| en-US | schmal, ausgewogen | 2.400 | 181 | 174 | 96,13 % |
| en-US | schmal, kompakt | 2.400 | 274 | 264 | 96,35 % |
| en-GB | breit, ausgewogen | 2.160 | 114 | 94 | 82,46 % |
| en-GB | schmal, ausgewogen | 2.400 | 174 | 127 | 72,99 % |
| en-GB | schmal, kompakt | 2.400 | 275 | 212 | 77,09 % |

Bei der ersten Satzbreite widersprachen zwei, vier und sechs Absätze dem
nachgebauten Umbruch. Der Planer ließ sie aus. Bei der zweiten Anordnung wurden
alle 60 Absätze pro Variante vollständig verarbeitet. Bei gleicher Breite nutzte
„Kompakt“ mehr Trennstellen. Aus dieser Stichprobe folgt kein durchgängig
besserer Sprachwert für eines der Profile.

Über die drei Anordnungen zusammen blieben nach Abzug identischer Paare aus Wort
und Position **8 von 705** deutschen, **23 von 472** amerikanischen und
**107 von 478** britischen Stellen ohne Treffer in der jeweiligen Quelle.
Die Beurteilung einer einzelnen Stelle kann sich mit einer zweiten Quelle ändern.

## 3 · Hält der Umbruch eine vorgegebene Wortfuge ein?

Im kompakten Modus erhielt jedes Zielwort einen eigenen Absatz. Eine vorab
berechnete Füllbreite ließ am Zeilenende Platz für den erwarteten Wortanfang und
einen Trennstrich. Je Sprache liefen zwei Serien à 600 Wörter. Die Auswahl der
Stellen kannte die Ausgabe von Hyphenwise nicht.

- Deutsch verwendet 1.200 Wörter aus Abschnitt 1. Gewählt wurde die der Wortmitte
  nächste Referenzstelle mit mindestens drei Buchstaben auf jeder Seite.
- In Englisch stammen je 1.200 **zusätzliche** zusammengesetzte Wörter aus
  [LADEC von Gagné, Spalding und Schmidtke](https://doi.org/10.7939/r3-dyqx-9b36).
  Die [Forschungsarbeit](https://link.springer.com/article/10.3758/s13428-019-01282-6)
  dokumentiert die Zerlegung. Die Auswahl verlangt unter anderem einen eindeutigen
  Eintrag und einen Treffer im jeweiligen englischen Lexikonprojekt und in SCOWL.
  Geprüft wurde nur die Grenze zwischen den zwei Wortteilen. Weitere zulässige
  Stellen lassen sich daraus nicht ableiten.

| Variante | Zielstellen | Im PDF genau getroffen | Andere Stelle | Ganz geblieben | Trefferanteil |
| --- | ---: | ---: | ---: | ---: | ---: |
| de-DE | 1.200 | 1.164 | 33 | 3 | 97,00 % |
| en-US | 1.200 | 1.064 | 8 | 128 | 88,67 % |
| en-GB | 1.200 | 1.060 | 7 | 133 | 88,33 % |

**Alle vom Sprachkern angebotenen Zielstellen erschienen an der vorgesehenen
Position im PDF.** Für die übrigen 36, 136 und 140 Zielstellen fehlte das Angebot
bereits vor der Layoutentscheidung. Bei 660 identischen englischen Komposita
trafen beide Varianten 538 Fugen, nur US 51, nur GB 44 und beide verfehlten 27.
Daraus folgt keine belastbare Rangfolge zwischen den beiden Varianten.

## 4 · Gegenprüfung an weiteren Wörterbüchern

Die nachträgliche Sichtung von 31 auffälligen Fällen steht getrennt von den
Messwerten. Sie dient der Priorisierung. Die US-Prüfung liest die Trennpunkte
des Stichworts nach dem [Leitfaden von Merriam-Webster](https://merriam-webster.com/assets/mw/static/pdf/help/guide-to-pronunciation.pdf#page=2).
Für die spätere Doppelbewertung liegen lokal zwei unterschiedlich sortierte
Bögen vor. Sie enthalten diese 31 Wortformen und 31 weitere tatsächlich
getrennte Kontrollwörter in neu verfassten Sätzen. Alle Urteilsfelder sind leer.

**Deutsch.** Über alle fünf Läufe weichen 12 von 1.716 verschiedenen gedruckten
Stellen von der Quelle ab. Acht betreffen Namen. Bei den vier übrigen Fällen
ergibt die Zweitprüfung ein gemischtes Bild.

| Gedruckt | Einordnung |
| --- | --- |
| Emp-fangsbereiche | Der Anlaut entspricht dem [Singular bei Duden](https://www.duden.de/rechtschreibung/Empfangsbereich). |
| Asym-ptote | Bei [Duden](https://www.duden.de/rechtschreibung/Asymptote) zulässig, bevorzugt wird eine andere Stelle. |
| Kolo-skopie | [Duden](https://www.duden.de/rechtschreibung/Koloskopie) empfiehlt diese Stelle. |
| Whistleb-lowers | Widerspricht der Wortfuge des [Duden-Grundworts](https://www.duden.de/rechtschreibung/Whistleblower). Im Zieltest stand an derselben Wortform auch Whistle-blowers. |

**US-Englisch.** Von 23 abweichenden Stellen aus Abschnitt 2 fanden sich für zwölf
dieselbe Wortform und eine explizite Markierung der Wortteilung bei Merriam-Webster.
In den übrigen elf Fällen fehlte eine direkt vergleichbare Form.

| Ergebnis der Gegenprobe | Nachgeschlagene Wortformen |
| --- | --- |
| Gedruckte Stelle belegt | [conformity](https://www.merriam-webster.com/dictionary/conformity), [omnivorous](https://www.merriam-webster.com/dictionary/omnivorous), [organized](https://www.merriam-webster.com/dictionary/organized), [phalange](https://www.merriam-webster.com/dictionary/phalange), [finalization](https://www.merriam-webster.com/dictionary/finalization), [donative](https://www.merriam-webster.com/dictionary/donative), [simonize](https://www.merriam-webster.com/dictionary/simonize) |
| Gedruckte Stelle fehlt auch hier | [pastoralize](https://www.merriam-webster.com/dictionary/pastoralize), [fibril](https://www.merriam-webster.com/dictionary/fibril), [peevishly](https://www.merriam-webster.com/dictionary/peevishly), [acanthopterygian](https://www.merriam-webster.com/dictionary/acanthopterygian), [granophyre](https://www.merriam-webster.com/dictionary/granophyre) |
| Im Zieltest andere Stelle als die Fuge, aber im Wörterbuch belegt | [pocketknife](https://www.merriam-webster.com/dictionary/pocketknife), [coffeepot](https://www.merriam-webster.com/dictionary/coffeepot), [featherbed](https://www.merriam-webster.com/dictionary/featherbed), [humankind](https://www.merriam-webster.com/dictionary/humankind), [stomachache](https://www.merriam-webster.com/dictionary/stomachache), [pianoforte](https://www.merriam-webster.com/dictionary/pianoforte), [middleweight](https://www.merriam-webster.com/dictionary/middleweight) |

**Britisches Englisch.** Im PDF stand zweimal Stut-tgart. Der deutsche Ortsname
wird bei [Duden](https://www.duden.de/rechtschreibung/Stuttgart) vor dem g
getrennt. Bei den sieben abweichenden Positionen im Zieltest lag das Ergebnis
jeweils einen Buchstaben neben der Wortfuge. Besonders deutlich war dasselbe
Wort im identischen Aufbau mit US **home-town** und GB **homet-own**. Bei
[hometown](https://www.merriam-webster.com/dictionary/hometown),
[fallout](https://www.merriam-webster.com/dictionary/fallout),
[blowout](https://www.merriam-webster.com/dictionary/blowout),
[dropout](https://www.merriam-webster.com/dictionary/dropout) und den Grundformen
[printout](https://www.merriam-webster.com/dictionary/printout) sowie
[stingray](https://www.merriam-webster.com/dictionary/stingray) unterstützt die
US-Quelle die Fuge. Eine britische Fachprüfung dieser Fälle bleibt erforderlich.

## 5 · Sicherheit, Laufzeiten und nächste Schritte

In 15 vollständigen Vorprüfungen, Schreibvorgängen und Rücknahmen im privaten
Google-Docs-Add-on blieben **5.470** bestätigte Zeilenendstriche. Davon gehören
**5.267** zur Stichprobe und 203 zum vorhandenen Kontrolltext. Jeder Eintrag
wurde im separat exportierten PDF und über die markierten Docs-Positionen
geprüft. Ein zweiter Textabgleich mit Poppler kontrollierte die gedruckten
Wortfragmente. In den endgültigen PDFs blieb kein eigener Strich mitten in
einer Zeile und kein isoliertes Anfangsfragment.

| Variante | Verschiedene Wörter mit PDF-Trennung | Striche der Stichprobe inkl. Wiederholungen | Kontrolltext |
| --- | ---: | ---: | ---: |
| de-DE | 1.493 | 1.992 | 128 |
| en-US | 1.497 | 1.645 | 0 |
| en-GB | 1.495 | 1.630 | 75 |

Die sechs gezielten Läufe mit jeweils 27 oder 28 Seiten benötigten 8,3–12,4 s
für die Vorprüfung, 16,5–21,7 s für Schreiben und PDF-Prüfung sowie 11,0–17,3 s
für die Rücknahme. Mehrere Kopien liefen parallel. Die Werte beschreiben dieses
Testfenster. Jeweils 600 kurze Absätze unterscheiden sich von gewöhnlichem Fließtext.

Nach jeder Rücknahme waren die vollständigen Tab-Daten und PDF-Bytes wieder
identisch zum Stand vor dem Setzen. Nach Entfernung der Proben waren alle drei
Arbeitskopien wieder im Ausgangszustand. Bei beiden getrennt geprüften
Quelldokumenten stimmten Inhalt, Revision und Änderungszeit vorher und nachher
überein. Die Kopien behalten ihre Bearbeitungshistorie. Es wurden weder neue
Berechtigungen erteilt noch Wörterbuchdaten in das Add-on übernommen.

**Für die Freigabe priorisieren**

1. Zwei unabhängige sprachkundige Urteile zu strittigen Stellen im selben Satz
   einholen. Die 154 im PDF auffälligen Wortformen mit unauffälligen Kontrollen
   mischen. Die Herkunft der Stelle bis zur Abstimmung verdecken.
2. Zuerst Trennungen direkt neben einer sicheren Wortfuge, die US-Fälle mit
   zwei übereinstimmenden Gegenquellen und Namen prüfen. Die bestehende
   Schutzliste ist eine Zwischenlösung für bekannte Namen.
3. Neue Regeln an ganzen Wortfamilien prüfen. Mit frischer Stichprobe,
   eigenständiger britischer Referenz und realen, freigegebenen Texten sowohl
   ausgelassene als auch irreführende Trennungen erneut messen.
