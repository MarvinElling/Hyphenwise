# Praxistests in Google Docs (06.12.2026)

Diese Tests sind der Grund für die Bauweise im [Plan](../PLAN.md). Sie zeigen, was Google Docs mit
Trennstellen tatsächlich macht.

## Wie getestet wurde

- Testdokumente über die Drive- und die Docs-API angelegt, Text mit langen deutschen Wörtern in einer
  schmalen Spalte (rund 180 pt).
- Jedes Dokument als PDF aus Google Docs exportiert und die Zeilen aus dem PDF gelesen
  (`pdftotext -layout`), zusätzlich als Bild angesehen.
- Gegenprobe mit LibreOffice 24 auf demselben Rechner.

**Grenze der Tests:** Geprüft ist der PDF-Export. Die Ansicht im Editor selbst wurde nicht gesehen
(der Testbrowser war nicht bei Google angemeldet). Nicht geprüft sind außerdem: im Editor getippte
Dokumente, alte Dokumente, die Mobil-Apps, Suche, Rechtschreibprüfung und Wortzählung.

## Ergebnisse

| Nr. | Frage | Ergebnis |
|---|---|---|
| 1 | Trennt Docs von selbst? | Nein. Auch eine Word-Datei mit eingeschalteter automatischer Silbentrennung wird nach dem Import nicht getrennt (Deutsch und Englisch). |
| 2 | Bleibt der weiche Trennstrich (U+00AD) im Dokument erhalten? | Ja. Er übersteht HTML-Import, Word-Import und das Einfügen über die API, und die API liefert ihn zurück. |
| 3 | Bricht Docs an U+00AD um? | In einem normalen Dokument ja (über die API angelegt oder aus Word importiert). In einem per HTML importierten Dokument nein. |
| 4 | Zeichnet Docs am Umbruch einen Trennstrich? | **Nein.** Die Zeile endet ohne Strich: „Arzneimittelherstellungsver / ordnung“. Gilt für Arial und Times New Roman. |
| 5 | Bricht Docs an echten Bindestrichen um? | In einem normalen Dokument ja, mit sichtbarem Strich. Im HTML-Import-Dokument nein. |
| 6 | Hält ein echter Trennstrich, den man genau an die gemessenen Zeilenenden setzt? | 5 von 6 hielten sofort. Der sechste passte mit Strich nicht mehr in die Zeile und rutschte in eine eigene, kurze Zeile. |
| 7 | Was passiert, wenn dabei weiche Trennstriche im Absatz bleiben? | Der Absatz bricht neu um, und echte Trennstriche stehen mitten in der Zeile („che-rungs“). Weiche und echte Trennstriche dürfen am Ende nicht gemischt stehen bleiben. |
| 8 | Nimmt der Word-Export die weichen Trennstriche mit? | Ja, als Zeichen U+00AD (92 von 92). LibreOffice zeigt sie danach korrekt mit Strich am Zeilenende. Word selbst wurde nicht geprüft. |
| 9 | Schreibt der Word-Export Sprache oder Silbentrennungs-Schalter? | Nein, beides fehlt in der exportierten Datei. |
| 10 | Liegt das abweichende Verhalten im HTML-Import am Text oder am Dokument? | Am Dokument. Auch nachträglich über die API eingefügte Absätze brechen dort nur an Leerzeichen um. Ein `lang="de"` in der HTML-Datei ändert nichts. Die Ursache ist ungeklärt. |
| 11 | Taugt das eigene Zeichen U+2010 als Trennstrich? | Nein. Docs bricht danach zwar um, zeichnet es in Arial aber mit einer Ersatzschrift (im PDF eingebettet: MS PGothic). Der gewöhnliche Bindestrich bleibt in der Schrift des Textes. |

## Belege

Seite 1 des PDF-Exports ([Bild](2026-12-06-docs-pdf-export-seite1.png)):

- Absatz A und B: weiche Trennstriche, Umbruch an den Trennstellen, aber kein Strich am Zeilenende.
- Absatz C: echte Bindestriche, Umbruch mit Strich.
- Absatz D: Kontrolle ohne Trennstellen, große Lücken im Blocksatz.

Seite 2 ([Bild](2026-12-06-docs-pdf-export-seite2.png)):

- Absatz E: echte Trennstriche nur an den in A gemessenen Zeilenenden. „Qualitätssiche-“ steht allein
  in einer Zeile.
- Absatz F: wie E, aber mit den übrigen weichen Trennstrichen. Hier stehen Striche mitten in der Zeile.
- Absatz G: U+2010 statt Bindestrich. Der Strich steht sichtbar abgesetzt, weil er aus einer anderen
  Schrift kommt.

Die Tests liefen über die REST-Schnittstelle von Docs und den Export aus Drive. Der im Plan
vorgesehene Weg über Apps Script (`DocumentApp`, `Document.getAs`) ist damit noch nicht erprobt.

Zeilen aus Absatz A (weiche Trennstriche als `[SHY]` sichtbar gemacht):

```
Die Arznei[SHY]mittel[SHY]her[SHY]stel[SHY]lungs[SHY]ver[SHY]
ord[SHY]nung regelt die Qua[SHY]li[SHY]täts[SHY]si[SHY]che[SHY]
rungs[SHY]maß[SHY]nah[SHY]men und die Do[SHY]ku[SHY]
```

Zeilen aus Absatz E (gehärtet):

```
Die Arzneimittelherstellungsver-
ordnung            regelt         die
Qualitätssiche-
rungsmaßnahmen und die Doku-
mentationspflichten der Herstel-
```

## Was daraus folgt

1. Ein Add-on, das nur weiche Trennstriche einfügt, füllt die Zeilen besser, liefert aber Wörter, die
   ohne Strich umbrochen sind. Das ist falscher Satz.
2. Richtig wird es in Docs nur mit echten Trennstrichen, die genau an den Zeilenenden stehen. Wo die
   Zeilen enden, verrät nur der PDF-Export, denn die API kennt keine Zeilen.
3. Das Setzen braucht mehrere Durchgänge und eine Schlussprüfung, weil ein Strich Platz braucht und den
   Umbruch verschieben kann.
4. Ein Dokument muss vor dem Setzen geprüft werden, ob es überhaupt an Trennstrichen umbricht.
