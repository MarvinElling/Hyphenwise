# Hyphenwise – Plan

> Der aktuelle [Freigabestand](FREIGABE.md) und die [Ergebnisse der Wortfugen- und Namenprobe](evidence/2026-12-26-wortfugen.md) bilden die Grundlage für die nächste Veröffentlichung. Dieser Plan dokumentiert auch überholte Prototypen.

> **Fortschreibung vom 26.12.2026.** Kostenlos und Open Source sind entschieden.
> [MIT](../LICENSE) gilt für den eigenen Code. Für die Arbeitskopie gelten der
> [Releaseplan](RELEASE.md) und die [Sicherheitsprüfung mit automatischer Kopie](evidence/2026-12-25-arbeitskopie.md).
> Die Tests dokumentieren [Revisionsschutz und Laufzeiten](evidence/2026-12-25-atomare-aenderungen.md)
> sowie [Trennqualität und die drei Sprachpakete](evidence/2026-12-25-sprachen.md).
> Der [Typografievergleich](evidence/2026-12-26-typografie.md) zeigt den neuen Standard
> „Ausgewogen“ und die bisherige Variante „Kompakt“ im echten Add-on.
> Die [externe Sprachprüfung](evidence/2026-12-26-sprachpruefung.md) umfasst 2.400 Wortformen
> je Variante. Die Bewertung strittiger Fälle im Satz durch zwei Personen steht noch aus.
> Ältere Vorschläge und Entscheidungsfragen unten bleiben als Verlauf erhalten.

Stand: 14.12.2026, mit eingearbeiteter
[Lückenliste zur Veröffentlichung](research/2026-12-07-luecken-veroeffentlichung.md) · Status: Entwurf,
noch nicht freigegeben · Code gibt es nur als Wegwerf-Probe für Stufe 0 (`spike/stufe-0/`). Was dabei neu
hinzukam und noch nicht entschieden ist, steht als **Vorschlag** im Text.

Hyphenwise soll Silbentrennung richtig, schlank und für viele Sprachen liefern, zuerst in Google Docs.
Dieser Plan beantwortet die Ausgangsfrage, legt die Bauweise fest und beschreibt die Stufen bis zur
Veröffentlichung.

Begriffe in diesem Dokument:

- **Weicher Trennstrich:** das unsichtbare Zeichen U+00AD. Es markiert eine erlaubte Trennstelle. Ein
  Programm soll dort umbrechen und am Zeilenende einen Strich zeichnen.
- **Trennmuster:** Listen kurzer Buchstabenfolgen, aus denen ein Programm die Trennstellen eines Wortes
  berechnet (Verfahren von Liang, 1983, aus dem Satzprogramm TeX).
- **Sprachpaket:** eine Datei mit den Trennmustern und Regeln einer Sprache, wie Hyphenwise sie lädt.
- **Setzen:** der Arbeitsgang, der echte Trennstriche an die Zeilenenden eines Dokuments schreibt.

## 1. Kurzfassung

**Gibt es schon einen guten Silbentrenner für Google Docs? Nein.**

- Google Docs trennt nicht von selbst, auch Ende 2026 nicht.
- Im Marketplace und auf GitHub war kein Add-on zu finden, das im Dokument trennt. Der Chrome Web
  Store ließ sich nicht durchsuchen.
- Der naheliegende Weg, weiche Trennstriche einzufügen, scheitert an Docs selbst: Im PDF-Export bricht
  Docs dort zwar um, zeichnet aber keinen Strich ([Praxistests](evidence/2026-12-06-google-docs-tests.md)).
  Die Ansicht im Editor ist noch nicht geprüft.

**Was es schon gibt und nicht neu erfunden wird:** gute, gepflegte Trennmuster für rund 80 Sprachen
(Sammlung „tex-hyphen“), für Deutsch vom Projekt „Trennmuster“ aus einer Wortliste mit nach
eigener Angabe rund 505.000 Einträgen. Was fehlt, ist eine kleine, aktuelle Bibliothek, die diese Muster sauber verpackt,
und ein Werkzeug, das sie in Docs richtig anwendet.

**Was Hyphenwise wird:**

1. ein kleiner **Kern** ohne Abhängigkeiten, der Trennstellen berechnet,
2. **Sprachpakete**, die nachvollziehbar aus festgeschriebenen Quellen gebaut und geprüft werden,
3. ein **Google-Docs-Add-on**, das echte Trennstriche genau an die Zeilenenden setzt, das Ergebnis am
   PDF-Export nachprüft und alles rückstandsfrei wieder entfernen kann.

**Nächster Schritt:** eine Machbarkeitsprobe (Stufe 0) an echten Dokumenten mit festen Abbruchkriterien.
Erst danach wird gebaut. Erste Ergebnisse an drei Testdokumenten mit erfundenem Text (vorläufig, über
die REST-Schnittstelle): Docs bricht vorhersagbar um; je ein Schreibvorgang setzte alle berechneten
Striche richtig, 29 auf 2 Seiten und 415 auf 24 Seiten. In einem dritten Dokument, hochgeladen mit den
berechneten Strichen, standen alle 410 richtig ([Beleg](evidence/2026-12-06-stufe-0.md)). Ob
der geplante Weg über Apps Script dasselbe leistet (Kriterium 1 in Abschnitt 7), ist offen; der Lauf
steht aus.
Was eine öffentliche Veröffentlichung darüber hinaus verlangt, steht am Ende von Abschnitt 7.

## 2. Ausgangslage

| Befund | Woher |
|---|---|
| Docs hat keine automatische Silbentrennung. Ein offener Wunsch im Google Issue Tracker (Januar 2026) ist unbeantwortet, der Workspace-Blog nennt bis November 2026 nichts. | Recherche, eigener Test |
| Kein Add-on und kein offenes Skript war zu finden, das im Dokument trennt. Zwei Add-ons erzeugen nur ein getrenntes Buch-PDF außerhalb des Dokuments. Nicht geprüft: der Chrome Web Store. Ein Forenbeitrag vom April 2025 erwähnt ein unveröffentlichtes privates Skript, das weiche Trennstriche einfügt. | Recherche (16 Suchen im Marketplace, GitHub; 4 davon gegengeprüft) |
| Docs bricht in normalen Dokumenten an weichen Trennstrichen um, zeichnet im PDF-Export aber keinen Strich. Die Ansicht im Editor ist ungeprüft. | eigener Test am PDF-Export |
| Per HTML importierte Dokumente brechen weder an weichen noch an echten Trennstrichen um. Ursache ungeklärt. | eigener Test |
| Echte Trennstriche an gemessenen Zeilenenden halten meist: Fünf von sechs standen sofort richtig. Der sechste passte mit Strich nicht mehr in die Zeile und rutschte mit seinem Wortteil in eine eigene kurze Zeile. Überholt: Das war ein früher Test ohne Vorhersage. Der heutige Ablauf rechnet die Breite des Strichs mit ein; in allen drei Testdokumenten standen danach alle Striche richtig (der Weg über Apps Script ist noch nicht gelaufen; [Stufe 0](evidence/2026-12-06-stufe-0.md)). | eigener Test |
| Die Docs-Schnittstellen kennen keine Zeilen. Wo eine Zeile endet, zeigt nur der PDF-Export. | Recherche, eigener Test |
| Der Word-Export nimmt weiche Trennstriche mit; LibreOffice zeigt sie richtig. | eigener Test |
| Das Trennmuster-Verfahren ist weiterhin Stand der Technik. Neuere Forschung verbessert das Erzeugen der Muster, ersetzt sie aber nicht. Kein neuronaler Trenner ist in einem Browser oder Büroprogramm im Einsatz. | Recherche |
| Die deutschen Muster (Fassung 28.02.2024, MIT-Lizenz) trennen vorsichtig: „Ur-instinkt“, „Staubecken“ ungetrennt, „Druckerzeug-nis“. | Recherche mit eigenem Nachrechnen |
| Keine vorhandene JavaScript-Bibliothek passt sauber: Hyphenopoly braucht WebAssembly und hat eigene deutsche Muster von 2023, „hyphen“ (npm) hat 746 KB große deutsche Dateien und feste Randabstände, „hypher“ ist seit 2018 verwaist. | Recherche |
| LibreOffice und Chromium (damit auch Chrome und Android) trennen Deutsch mit Daten von 2017, sieben Jahre älter als die aktuellen Muster. | Recherche, gegengeprüft |
| Die Angaben zur deutschen Wortliste (Umfang, letzter Stand) stammen aus einer einzelnen Lesung; bei der Gegenprüfung war die Quelle nicht erreichbar. | Recherche |

Einzelheiten und Quellen: [Recherche](research/2026-12-06-recherche.md).

## 3. Ziele

**Ziele**

- **Richtig vor vollständig.** Lieber eine Trennung auslassen als eine falsche setzen.
- **Schlank.** Der Kern bleibt eine einzelne kleine Datei ohne Abhängigkeiten. Sprachen werden einzeln
  geladen (Deutsch rund 120 KB gepackt, US-Englisch rund 17 KB).
- **Viele Sprachen.** Alles, was die Quellsammlung hergibt und die Lizenz erlaubt.
- **Nachvollziehbar aktualisierbar.** Jede Musterdatei ist auf eine Quelle mit Prüfsumme festgeschrieben.
  Ein neuer Stand kommt nur über einen geprüften Lauf herein.
- **Rückstandsfrei.** „Entfernen“ stellt den Text des Dokuments zeichengleich wieder her.
- **Privat.** Kein Dokumenttext verlässt Google und den Browser des Nutzers.

**Nicht-Ziele**

- Keine eigenen Trennmuster. Die Sprachgemeinschaften pflegen sie besser.
- Keine KI im Kern.
- Keine Trennung während des Tippens. Docs meldet einem Add-on keine Bearbeitung. Eine offene
  Seitenleiste könnte nur in Abständen nachsehen; jedes Setzen braucht aber mehrere Exporte.
- Keine Mobil-Apps. Add-ons laufen nur im Browser am Rechner.

**Was auf keinen Fall passieren darf**

- Ein Trennstrich steht mitten in der Zeile.
- Ein Wort ist ohne Strich umbrochen.
- Eine Trennung ändert die Schreibweise oder führt in die Irre („Urin-stinkt“).
- Das Dokument lässt sich nicht in den Ausgangszustand zurückbringen.

## 4. Wege

| Weg | Was passiert | Vorteil | Nachteil |
|---|---|---|---|
| **A: Weich einfügen** | Das Add-on schreibt weiche Trennstriche in alle Wörter. | Wenig Aufwand, übersteht späteres Bearbeiten. | Docs zeichnet im PDF keinen Strich. Das Ergebnis ist falsch. |
| **B: Gemessen setzen** | Das Add-on liest am PDF-Export, wie Docs umbricht, berechnet daraus, wo echte Trennstriche am Zeilenende landen, setzt sie und prüft am Export nach. | Richtig in dem PDF, das Docs selbst erzeugt. Umkehrbar. | Mehr Aufwand. Nach späterem Bearbeiten muss neu gesetzt werden. |
| **C: Außerhalb setzen** | Der Text bekommt weiche Trennstriche erst in der exportierten Word-Datei; das PDF entsteht in Word oder LibreOffice. | Einfach, weil diese Programme den Strich selbst zeichnen. Mit LibreOffice geprüft. | Der Umbruch weicht von Docs ab, Seitenzahlen können sich verschieben. Verlässt Docs. Mit Word noch nicht geprüft. |

**Gewählt: B**, weil nur dieser Weg ein richtiges Ergebnis in Docs selbst liefert. Weg A bleibt nur im
Rückfall-Ablauf von B als Sonde. Weg C fällt als Nebenprodukt ab, sobald der Kern steht: ein kleines
Kommandozeilenwerkzeug, das Trennstellen in der Form in die Word-Datei schreibt, die Word dafür
vorsieht (`w:softHyphen`). Er ist der Rückfall, falls Stufe 0 scheitert.

Der Kern und die Sprachpakete sind bei allen drei Wegen gleich.

## 5. Aufbau

```
Hyphenwise/
  core/      Kern in JavaScript, eine Datei, keine Abhängigkeiten
  data/      erzeugte Sprachpakete, Quellen-Sperrdatei, Lizenzhinweise
  tools/     Muster holen, prüfen, packen; Vergleich mit TeX
  addon/     Google-Docs-Add-on (Apps Script)
  tests/     Prüfwörter je Sprache, Testdokumente
  docs/      dieser Plan, Nachweise, Recherche
```

### 5.1 Kern

Der Kern ist eine reine Rechenfunktion: Wort und Sprachpaket hinein, Trennstellen heraus.

```js
const de = createHyphenator(sprachpaketDeutsch);
de.breaks("Arzneimittel");              // [3, 6, 9]  (Arz-nei-mit-tel)
de.hyphenate("Arzneimittel", "\u00AD"); // "Arz\u00ADnei\u00ADmit\u00ADtel"
```

- **Verfahren:** Liang-Trennmuster, wie in TeX. Rund 100 Zeilen.
- **Sprache des Codes:** schlichtes JavaScript mit Typangaben als Kommentar, damit dieselbe Datei ohne
  Übersetzungsschritt in Apps Script, im Browser und in Node läuft. Tests mit dem eingebauten
  Testwerkzeug von Node.
- **Regeln je Sprache**, im Sprachpaket hinterlegt:
  - Mindestzahl Buchstaben vor und nach der Trennstelle (Deutsch 2 und 2, Englisch 2 und 3).
  - Sperrfilter für Trennstellen, die eine Schreibänderung bräuchten. Belegt für Niederländisch
    („re-ëel“) und Katalanisch („pa-ral·-lel“). Solche Stellen bleiben in der ersten Fassung
    ungetrennt.
  - Ausnahmelisten, zum Beispiel die veröffentlichte Ausnahmeliste für US-Englisch.
- **Was der Kern überspringt:** kurze Wörter (Vorgabe: unter 6 Buchstaben), Internetadressen und
  E-Mail-Adressen, Wörter mit Ziffern, Wörter mit Buchstaben außerhalb des Alphabets der Sprache.
  In Wörtern mit eigenem Bindestrich werden nur lange Teile ab etwa 10 Buchstaben getrennt
  („Arzneimittel-Herstel-lungsbetriebe“, aber nicht „Change-Control“). Das hat der Eigentümer am
  14.12.2026 entschieden; vorher wurden sie nur am eigenen Bindestrich umbrochen.
  - **Vorschlag** (nicht entschieden, Abschnitt 9, Nr. 13): Neben dem eigenen Bindestrich bleiben
    mindestens 3 Buchstaben stehen (nicht „Kfz-Zu-“). Wörter und Teile mit einem Großbuchstaben nach dem
    ersten Buchstaben bleiben ganz („EUDAMED“, „BioNTech“). Die Probe rechnet so.
- **Eigene Ausnahmen:** Nutzer können Wörter mit festen Trennstellen hinterlegen (Produktnamen,
  Fachwörter). Sie haben Vorrang vor den Mustern.

### 5.2 Sprachpakete

Ein Sprachpaket ist eine JSON-Datei mit Mustern, Regeln und Herkunft:

```json
{
  "format": 1,
  "lang": "de-1996",
  "dataVersion": "2026.12",
  "source": { "repo": "hyphenation/tex-hyphen", "commit": "…", "file": "hyph-de-1996.tex",
              "sha256": "…", "upstreamVersion": "2024-02-28", "licence": "MIT" },
  "leftMin": 2, "rightMin": 2,
  "patterns": "…", "exceptions": [], "filters": []
}
```

**Quelle:** die Sammlung tex-hyphen (88 Musterdateien, letzter Stand auf CTAN vom 21.02.2026). Die
deutschen Dateien stammen vom Projekt Trennmuster.

**Lizenzen** entscheiden, was mitgeliefert wird:

| Klasse | Sprachen (Auswahl) | Umgang |
|---|---|---|
| Frei bündelbar (MIT, BSD, freizügig) | Deutsch (neu, alt, Schweiz), Englisch (US, GB), Französisch, Spanisch, Italienisch, Niederländisch, Portugiesisch, Polnisch, Slowakisch, Dänisch, Norwegisch, Ukrainisch, Griechisch, Kroatisch, Slowenisch, Bulgarisch, Latein | Im Standardumfang, Lizenzhinweis liegt bei. |
| Mit Auflagen (LPPL, MPL, LGPL) | Schwedisch, Russisch, Katalanisch, Türkisch, Ungarisch, Isländisch, Lettisch | Erst nach Lesen der jeweiligen Lizenzfassung. Offen ist, ob das Umpacken in das eigene Format als Bearbeitung zählt. Dann als eigenes Paket mit unveränderter Quelldatei und Hinweis. |
| Nicht bündeln | Tschechisch (GPL; es gibt einen MIT-Ersatz von 2021), Serbisch in kyrillischer Schrift, Indonesisch und Irisch (GPL), Rumänisch (keine Lizenz angegeben), Finnisch (Wortlaut erlaubt nur Weitergabe) | Tschechisch über den Ersatz. Die übrigen erst nach Klärung mit den Pflegern. |

Die vollständige Tabelle steht in der [Recherche](research/2026-12-06-recherche.md). Jede weitere Sprache
wird vor der Aufnahme auf Lizenz und auf Trennstellen mit Schreibänderung geprüft.

### 5.3 Google-Docs-Add-on

**Was der Nutzer sieht:** eine Seitenleiste.

```
┌ Hyphenwise ──────────────────────────────┐
│ Sprache   [ Deutsch (neue Rechtschr.) ▾ ] │
│ ☐ Auch Überschriften trennen              │
│                                           │
│ [ Setzen ]            [ Entfernen ]       │
│                                           │
│ Gesetzt am 06.12.2026, 214 Trennungen     │
│ Muster 2026.12                            │
│ ⚠ Seitdem geändert. Bitte neu setzen.     │
└───────────────────────────────────────────┘
```

**Ablauf „Setzen“:**

1. Sprache festlegen. Vorschlag ist die Dokumentsprache; je Absatz lässt Docs keine Sprache auslesen.
   Die erste Fassung trennt nur in der gewählten Sprache. Für gemischtsprachige Dokumente gibt es noch
   keine Lösung.
2. Das Dokument als PDF exportieren und je Absatz die Zeilen und die Breite jedes Zeichens lesen.
3. Je Absatz den heutigen Umbruch nachrechnen. Docs füllt jede Zeile so weit wie möglich; das lässt
   sich aus dem PDF genau nachbauen. Trifft der Nachbau den Export nicht genau, bleibt der Absatz
   ungetrennt.
4. Je Absatz berechnen, wo die Zeilen mit Trennstellen enden würden, und den Endzustand mit echten
   Strichen nachrechnen, mit 0,05 pt Reserve (bis 14.12.2026: 0,25 pt). Dabei zählt mit, dass ein
   Strich den engen Abstand mancher Buchstabenpaare aufhebt („ff“, „rg“). Geplant wird nur, was dabei
   sicher am Zeilenende landet.
   Wörter, die schon einen weichen Trennstrich enthalten, bleiben unberührt.
5. Alle geplanten Striche in einem Schreibvorgang einfügen. Jeder bekommt eine unsichtbare Markierung.
6. Schlussprüfung am neuen PDF: Jeder Strich steht am Zeilenende, kein Wortteil steht mit seinem Strich
   allein in einer Zeile, und der Umbruch ist der berechnete. Ein Absatz, der abweicht, wird ab der
   ersten abweichenden Zeile zurückgenommen und bleibt dort ungetrennt. Ein Dokument, das an
   Bindestrichen gar nicht umbricht (bisher: HTML-Import), soll hier auffallen und ganz zurückgenommen
   werden. Die Probe hat dafür noch keine eigene Erkennung.
7. Im Dokument vermerken: Datum, Zahl der Trennungen, Stand von Kern und Mustern.

Dieser Ablauf braucht einen Schreibvorgang und zwei Exporte, dazu einen dritten Export, wenn etwas
zurückgenommen wurde. Weiche Trennstriche fügt er nicht ein. Grundlage ist der Beleg
[Stufe 0, vorläufig](evidence/2026-12-06-stufe-0.md). Trägt die Vorhersage an echten Dokumenten nicht,
bleibt als Rückfall der frühere Ablauf: weiche Trennstriche als Sonde einfügen, Zeilenenden im Export
lesen, dort echte Striche setzen und in mehreren Durchgängen nachbessern.

**Ablauf „Entfernen“:** alle gesetzten Trennstriche löschen; beim Rückfall-Ablauf auch weiche
Trennstriche, die ein abgebrochener Lauf hinterlassen hat. Danach muss der Text zeichengleich dem Stand
vor dem Setzen entsprechen. Weiche Trennstriche, die der Nutzer selbst im Dokument hatte, bleiben
stehen.

**Folgen des gesetzten Zustands,** die der Nutzer kennen muss: Solange gesetzt ist, findet die Suche
getrennte Wörter nicht als Ganzes, und die Rechtschreibprüfung kann sie anstreichen. Wer Text
herauskopiert, kopiert die Striche mit; Vorleseprogramme und Übersetzung können darüber stolpern. Wer
danach Text ändert, muss neu setzen. „Setzen“ ist deshalb der letzte Schritt vor dem PDF.

**Wo was läuft:**

- In der Seitenleiste (Browser des Nutzers): Kern, Sprachpakete, Auswertung des PDF, Steuerung des
  Ablaufs.
- In Apps Script (bei Google): nur Text lesen, Änderungen schreiben, PDF exportieren. Das PDF geht als
  ein Base64-Wert an die Seitenleiste, bis zu dreimal je Lauf. Beim Schreiben fallen innerhalb eines
  Skriptlaufs je Strich zwei `DocumentApp`-Aufrufe an (Einfügen, Markieren), bei 415 Strichen also
  830. Welche Zeitgrenze für einen Aufruf des Skripts aus der Seitenleiste (`google.script.run`) gilt,
  nennt Google nicht ausdrücklich: Die Quotenseite nennt 6 Minuten je Ausführung und 30 Sekunden nur
  für Workspace-Add-ons und benutzerdefinierte Funktionen. Stufe 0 misst es.
- Sprachpakete liegen im Add-on selbst und werden nicht von fremden Servern nachgeladen. Das spart eine
  zusätzliche Berechtigung. Dokumenttext wird an keinen fremden Server geschickt.

**Bauform und Rechte:**

- Bauform ist ein Editor-Add-on in Apps Script mit Menü und Seitenleiste aus HTML. Nur diese Bauform
  hat beides. Sie läuft nur im Browser am Rechner. Auch kartenbasierte Workspace-Add-ons dürfen mit dem
  geöffneten Dokument arbeiten (Recht `drive.file` je Dokument), zeigen aber Karten statt HTML und
  haben 30 Sekunden je Aufruf. Google stellt Editor-Add-ons als ideal für individuelle oder interne
  Nutzung dar und empfiehlt für viele Nutzer Workspace-Add-ons (Risiko in Abschnitt 8).
- Geschrieben wird über den eingebauten Dienst `DocumentApp`. Dafür genügen laut Googles Referenz die
  Rechte „nur dieses Dokument“ (`documents.currentonly`) und „Seitenleiste anzeigen“
  (`script.container.ui`). Googles Liste führt `documents.currentonly` als nicht heikel;
  `script.container.ui` ist nirgends eingestuft, das zeigt erst die Zustimmungsseite in der
  Cloud-Konsole.
- Die Docs-REST-Schnittstelle wird bewusst nicht benutzt. `documents.currentonly` gilt für sie nicht.
  Ein Editor-Add-on bräuchte für sie praktisch das heikle Recht auf alle Dokumente des Nutzers
  (`documents`) und damit eine aufwendigere Prüfung durch Google mit Vorführvideo.
- Das PDF kommt aus `Document.getAs('application/pdf')`. Die Methode ist dokumentiert, aber Googles
  Referenz nennt bei ihr kein Recht (bei `getBody` und `addNamedRange` schon). Ob sie mit dem schmalen
  Recht auskommt, zeigt erst der Lauf in Stufe 0.
- **Noch nicht erprobt:** Die Praxistests vom 06.12.2026 liefen über die REST-Schnittstelle und den
  Export aus Drive, nicht über `DocumentApp` und `getAs`. Stufe 0 muss deshalb zuerst zeigen, dass der
  geplante Weg dasselbe leistet (Kriterien in Abschnitt 7). Die Probe dafür liegt in
  `spike/stufe-0/addon/`, die Anleitung in `spike/stufe-0/ANLEITUNG.md`. Die Probe ist an ein
  Dokument gebunden, ein veröffentlichtes Add-on dagegen ist ein eigenständiges Skriptprojekt. Was die
  Probe zeigt, muss deshalb vor der Veröffentlichung in einer Testbereitstellung des eigenständigen
  Projekts noch einmal gelingen.
- **Rückfälle,** falls der geplante Weg nicht trägt:
  - die REST-Schnittstelle: das heikle Recht `documents`, eine Prüfung durch Google mit Vorführvideo,
    eine Obergrenze von 60 Schreibaufrufen je Minute und Nutzer (600 je Projekt). Für den PDF-Export
    über Drive kommt ein Drive-Recht hinzu; `drive` und `drive.readonly` sind eingeschränkt und
    verlangen eine jährliche Sicherheitsprüfung.
  - **Vorschlag** (nicht entschieden): als zweiter Rückfall ein kartenbasiertes Workspace-Add-on mit
    `drive.file` für das geöffnete Dokument (nicht heikel). Dort gelten 30 Sekunden je Aufruf, die
    Oberfläche besteht aus Karten statt HTML, und die PDF-Auswertung müsste in Apps Script laufen.
- Erste Fassung: nur der aktive Tab des Dokuments, Fließtext und Tabellen. Kopf- und Fußzeilen sowie
  Fußnoten folgen später. Tabellen bleiben Ziel, die Probe trennt sie aber noch kaum (siehe unten).
  Ungetrennt bleiben nach dem Stand der Probe (`Code.gs`, `getSnapshot`): Überschriften (ein
  Schalter folgt in Stufe 3), Inhaltsverzeichnisse, Absätze mit Fußnotenzeichen, Bildern, Smart Chips, Formeln oder anderen
  Teilen außer Text, Absätze mit Zeilenumbruch, zentrierte und rechtsbündige Absätze, Kopf- und
  Fußzeilen und die Fußnoten selbst. Tabellenzellen werden nur getrennt, wenn ihr rechter Rand sicher
  bestimmbar ist und ein Strich sicher passt; in Testdokument 1 bekam keine der vier Zellen einen
  Strich. Absätze mit Fußnotenzeichen machten in Testdokument 2 153 von 1003 Fließtext- und
  Überschriftenzeilen aus.

**Schon entschieden:** Der gesetzte Trennstrich ist der gewöhnliche Bindestrich (U+002D). Das eigene
Zeichen U+2010 scheidet aus, weil Docs es in Arial mit einer Ersatzschrift zeichnet (Test vom
06.12.2026). Wiedererkannt werden gesetzte Striche deshalb über unsichtbare Markierungen im Dokument
(benannte Bereiche), die beim Bearbeiten mitwandern.

**Offen bis Stufe 0:**

- Ob benannte Bereiche bei einigen tausend Trennstrichen schnell genug bleiben. Ersatz wäre ein
  unsichtbares Begleitzeichen hinter jedem gesetzten Strich. Es hätte aber dieselbe Schwäche wie weiche
  Trennstriche: Bereinigungs-Add-ons löschen unsichtbare Zeichen (Abschnitt 8).
- ~~Womit das PDF ausgewertet wird.~~ Stand Stufe 0: Ein eigener Leser von rund 450 Zeilen
  (`spike/stufe-0/src/pdfreader.js`) liest die PDF-Exporte aus Drive vollständig, mit Schriftbreiten
  und Absatzmarken. pdf.js ist dafür nicht nötig. Ob `getAs` gleich aufgebaute Dateien liefert, zeigt
  erst der Lauf in Stufe 0.
- Was geschieht, wenn eine Zeile an einem weichen Trennstrich des Nutzers endet, denn dort steht ein
  Wort ohne Strich umbrochen (Vorschlag: „Setzen“ meldet die Stelle). Die Probe zählt solche Stellen
  (`userShyLineEnds`), meldet sie aber noch nicht. Die Frage, woran „Entfernen“ solche Striche von
  eigenen Resten unterscheidet, entfällt: Der neue Ablauf fügt keine weichen Trennstriche ein.
- Wie der Editor Dokumente im seitenlosen Format umbricht. Bricht er dort anders um als das PDF,
  stünden Striche, die im PDF richtig sind, im Editor mitten in der Zeile. Die Probe lässt Absätze
  außerhalb von Tabellen aus, wenn Seitenbreite oder rechter Rand fehlen (`getPageWidth()`,
  `getMarginRight()`); Tabellenzellen plant sie weiter. Ob seitenlose Dokumente dort kein Maß liefern,
  ist ungeprüft. Es fehlt eine Regel (Vorschlag unter Kriterium 6 in Abschnitt 7).
- Ob alle Sprachpakete zusammen (über 1 MB) in ein Apps-Script-Projekt passen. Eine Obergrenze war
  nicht zu finden.
- Wie schnell `DocumentApp` einige tausend Zeichen einfügt, und ob ein Lauf für den Nutzer ein einziger
  Schritt in „Rückgängig“ ist.
- Wie sich Kommentare, Vorschläge, Links und Lesezeichen an einem Wort verhalten, das einen Trennstrich
  bekommt.

### 5.4 Prüfungen

| Prüfung | Was sie sicherstellt | Maßstab |
|---|---|---|
| Vergleich mit TeX | Der Kern wendet die Muster genau so an wie das Original. | Je Sprache eine Stichprobe von Wörtern; jede Abweichung ist ein Fehler. |
| Fallenwörter | Bekannte Problemfälle bleiben richtig (Urinstinkt, Wachstube, Staubecken, Druckerzeugnis, Analphabet, Talentwässerung). | Kein falscher Umbruch. |
| Falsch gegen verpasst | Je Sprache werden falsche und verpasste Trennstellen getrennt gezählt, auf einer handgeprüften Stichprobe mit Wörtern, die nicht in der Wortliste stehen. | Die Schwelle wird nach der ersten Messung festgelegt. Ein neuer Musterstand darf die Zahl falscher Trennungen nicht erhöhen. |
| Schreibänderungen | Keine Sprache liefert eine Trennstelle, die eine andere Schreibweise bräuchte. | Liste je Sprache, vor der Aufnahme geprüft. |
| Docs von Anfang bis Ende | Nach „Setzen“ steht kein Strich mitten in der Zeile, kein Wortteil steht mit seinem Strich allein in einer Zeile, und jeder gesetzte Strich trägt seine Markierung (wie der Vorschlag unter Kriterium 2 in Abschnitt 7, noch nicht entschieden). Beim Rückfall-Ablauf ist zudem kein selbst eingefügter weicher Trennstrich übrig. Nach „Entfernen“ ist der Text zeichengleich. | Feste Testdokumente, darunter eines mit Tabellen und Fußnoten. |

## 6. Aktualisierung

**Muster**

- `data/sources.lock.json` hält je Sprache fest: Quelle, Stand (Commit), Datei, Prüfsumme, Lizenz.
- `tools/update-data` holt einen neuen Stand, baut die Sprachpakete neu, lässt alle Prüfungen laufen und
  schreibt einen Bericht: welche Prüfwörter jetzt anders getrennt werden.
- Ein monatlicher automatischer Lauf prüft, ob sich die Quelle geändert hat, und schlägt die Änderung
  mit Bericht vor. Übernommen wird sie von Hand.
- Die Quelle ändert Musterdaten selten (2021 bis 2024 gar nicht, 2025 und 2026 einige Male). Die
  deutsche Wortliste ist den veröffentlichten Mustern gut zweieinhalb Jahre voraus. Eigene deutsche
  Muster aus der aktuellen Wortliste zu erzeugen ist eine spätere Option.

**Versionen**

- Der Kern bekommt Versionsnummern nach dem üblichen Schema (1.2.3).
- Die Muster bekommen einen Datumsstand (zum Beispiel 2026.12).
- Das Paketformat hat eine eigene Nummer. Der Kern lehnt ein unbekanntes Format ab.

**Add-on**

- Eine neue Fassung erreicht die Nutzer ohne Neuinstallation: im bestehenden Deployment eine neue
  Version anlegen (keine neue Bereitstellung) und die Versionsnummer in der Marketplace-Einstellung
  hochsetzen. Kommen Rechte dazu, müssen Nutzer neu zustimmen, und Google prüft erneut. Deshalb bleiben
  die Rechte von Anfang an schmal. Eine erneute Prüfung lösen auch Änderungen am Eintrag aus, etwa an
  Name, Sprache oder Beschreibung.
- Das Hochladen aus dem Repository übernimmt das Werkzeug clasp. Sein eingebauter Anmelde-Client wird
  am 1. März 2027 abgeschaltet; danach braucht es einen eigenen OAuth-Client vom Typ Desktop-App.
  Unbeaufsichtigtes Hochladen aus einer CI ist nicht verlässlich, denn Service-Konten nennt das
  clasp-README experimentell. Das Hochsetzen der Versionsnummer bleibt nach heutigem Stand ein
  Handgriff in der Google-Konsole.
- Jede Add-on-Fassung enthält einen festen Musterstand und zeigt ihn an.
- Ein gesetztes Dokument ändert sich durch ein Update nicht. Neue Muster wirken erst beim nächsten
  „Setzen“, denn ein neuer Musterstand kann Zeilen anders umbrechen.
- „Entfernen“ hängt nicht vom Musterstand ab.
- Eigene Ausnahmen der Nutzer bleiben über Updates erhalten.
- Rückweg bei einem Fehler: die vorige Add-on-Fassung wieder bereitstellen. Google beschreibt diesen
  Weg nicht (unbestätigt); er ist vor dem ersten öffentlichen Eintrag einmal mit Testern zu erproben.
  Veröffentlichte Sprachpakete werden nie überschrieben.

## 7. Stufen

| Stufe | Inhalt | Fertig, wenn |
|---|---|---|
| **0 Machbarkeit** | Der Ablauf „Setzen“ als Wegwerf-Skript in einem Testdokument, mit einem einfachen Kern für Deutsch. Klärt die offenen Punkte aus 5.3. | Die Abbruchkriterien unten sind entschieden. |
| **1 Kern** | Kern, Paketformat, Bauwerkzeug, Sperrdatei, Deutsch und Englisch, Vergleich mit TeX, Fallenwörter. | Alle Prüfungen aus 5.4 außer der Docs-Prüfung laufen grün. |
| **2 Add-on für den Eigengebrauch** | Seitenleiste mit „Setzen“ und „Entfernen“, Deutsch und Englisch, nur für das eigene Konto. | Die Docs-Prüfung läuft auf den Testdokumenten grün. Ein echtes Dokument wurde gesetzt, exportiert und wieder bereinigt. |
| **3 Qualität** | Eigene Ausnahmen, Überschriften-Schalter, Grenze für aufeinanderfolgende Trennungen, Bevorzugung der Wortfuge im Deutschen. | Messung „falsch gegen verpasst“ liegt vor, Schwelle ist festgelegt. |
| **4 Sprachen und Updates** | Alle frei bündelbaren Sprachen, Lizenzklärung für die übrigen, monatlicher Update-Lauf, Kommandozeilenwerkzeug für Word-Dateien (Weg C). | Jede Sprache hat ihre Prüfwörter. Der Update-Lauf hat einmal einen Vorschlag erzeugt. |
| **5 Veröffentlichung** | Paket auf npm, Eintrag im Marketplace, Datenschutzerklärung, Markenprüfung des Namens, dazu Googles Vorgaben aus „Was Stufe 5 verlangt“ am Ende dieses Abschnitts (die übrigen Punkte dort sind Vorschläge). | Öffentlich installierbar. |

Zu Stufe 2 und 5: Mit einem privaten Google-Konto (gmail.com) lässt sich ein Add-on nur öffentlich im
Marketplace einstellen; ein privater Eintrag braucht ein Workspace-Konto. Ob mit gmail.com ein
versteckter (nicht gelisteter) Eintrag geht, ist unbestätigt. Die Sichtbarkeit lässt sich nach dem
Speichern nicht mehr ändern. Für den Eigengebrauch reicht eine
Testbereitstellung des Skripts ohne Marketplace. Ein öffentlicher Eintrag wird von Google geprüft
(üblich sind mehrere Tage) und braucht eine bestätigte Zustimmungsseite mit Datenschutzerklärung, dazu
eine eigene Domain, Nutzungsbedingungen und eine Support-Adresse. Ob der Eintrag etwas kostet, sagen
Googles Quellen widersprüchlich.

**Abbruchkriterien für Stufe 0** (mein Vorschlag), gemessen an drei echten Dokumenten, eines davon mit
Tabellen und Fußnoten, eines mit mindestens 20 Seiten:

- Der geplante technische Weg trägt: Ein über `DocumentApp` eingefügter weicher Trennstrich bleibt
  erhalten, das PDF aus `getAs` zeigt die Änderung und enthält die weichen Trennstriche lesbar, und
  beides gelingt mit dem Recht „nur dieses Dokument“.
  - **Vorschlag zur Neufassung** (nicht entschieden, siehe Abschnitt 9, Nr. 4): Der neue Ablauf
    fügt keine weichen Trennstriche ein. Geprüft wird deshalb mit den Rechten `documents.currentonly`
    und `script.container.ui`, ob `getAs('application/pdf')` den Stand direkt nach dem Schreiben
    liefert, ob `insertText` den Strich mit der Formatierung seiner Umgebung einfügt, ob
    `addNamedRange` jeden Strich markiert und ob „Entfernen“ alle Markierungen findet. Zu zeigen
    zuerst in der an das Dokument gebundenen Probe, vor der Veröffentlichung noch einmal in einer
    Testbereitstellung des eigenständigen Projekts.
- Nach der Schlussprüfung steht kein Trennstrich mitten in der Zeile, kein selbst eingefügter weicher
  Trennstrich ist übrig, und kein Wortteil steht mit seinem Strich allein in einer eigenen Zeile.
  - **Vorschlag zur Neufassung** (nicht entschieden): statt „kein selbst eingefügter weicher
    Trennstrich ist übrig“ künftig „jeder gesetzte Strich trägt seine Markierung“. Die Bedingung zu
    weichen Trennstrichen gilt dann nur noch für den Rückfall-Ablauf.
  - **Vorschlag zur Ergänzung** (nicht entschieden, 14.12.2026): Passt ein Wort auch mit den erlaubten
    Trennstellen nicht in seine Spalte, etwa in einer schmalen Tabellenzelle, darf ein Wortteil mit seinem
    Strich allein stehen. Docs bricht solche Wörter heute ohne Strich mitten im Wort um. Die Probe hält sich
    an die Bedingung und lässt so einen Absatz ganz ungetrennt.
- Mindestens 95 von 100 der Striche, die ohne Sicherheitsabstand möglich wären, werden gesetzt.
  Gezählt wird in den Zeilen, die nachgerechnet werden konnten. Der Anteil dieser Zeilen am ganzen
  Dokument wird berichtet, ist aber keine Bedingung. Der Rest ist ungetrennt, nicht falsch.
  (Neufassung, vom Eigentümer am 07.12.2026 entschieden.) Zählweise, ergänzt am 07.12.2026 nach
  Testdokument 2: Je Absatz zählen höchstens so viele Striche, wie ohne Sicherheitsabstand am
  Zeilenende stünden. Mit Abstand können in einem Absatz mehr Zeilen an einem Strich enden; ohne diese
  Regel käme die Abdeckung über 100 %.
  - **Vorschlag zur Zählweise** (nicht entschieden, 14.12.2026): Striche, nach denen ein Wortteil allein in
    der Zeile stünde, zählen nicht als möglich, weil die Bedingung darüber sie verbietet. Die Probe zählt
    so; in den Testdokumenten kam es nicht vor.
- Höchstens 8 Durchgänge und unter 2 Minuten für 20 Seiten.
  - **Vorschlag zur Neufassung** (nicht entschieden): Der neue Ablauf kennt keine Durchgänge mehr.
    Künftig: ein Schreibvorgang und höchstens eine Rücknahme, unter 2 Minuten für 20 Seiten, gemessen
    im echten Add-on-Lauf (Export und Schreiben in Apps Script, Auswerten und Prüfen in der
    Seitenleiste). Dazu eine Regel für Dokumente, die an die Zeitgrenze kommen (laut Quotenseite
    6 Minuten je Ausführung; ob das für Aufrufe aus der Seitenleiste gilt, ist offen, Abschnitt 5.3).
- „Entfernen“ stellt den Text zeichengleich wieder her.
- Im Editor sieht das Ergebnis aus wie im PDF.
  - **Vorschlag zur Ergänzung** (nicht entschieden): auch im seitenlosen Format prüfen. Sieht es dort
    anders aus, erkennt „Setzen“ seitenlose Dokumente und lehnt sie mit dem Rat ab, auf das Format
    mit Seiten umzustellen.

Trägt nur der erste Punkt nicht, bleibt der Weg über die REST-Schnittstelle (Abschnitt 5.3) mit seinen
Kosten; dort steht auch der Vorschlag eines kartenbasierten Add-ons als zweiter Rückfall. Wird eines
der übrigen Kriterien verfehlt und lässt sich nicht beheben, wird Weg C das Produkt für Docs. Kern und
Sprachpakete bleiben in beiden Fällen unverändert.

**Was Stufe 5 verlangt.** Einzelheiten und Quellen stehen in der
[Lückenliste](research/2026-12-07-luecken-veroeffentlichung.md). Die Punkte unter „Bei Google“ sind
Googles Vorgaben, nachgeprüft am 07.12.2026 an Googles Seiten. Die Punkte unter „Technik für fremde
Nutzer“ und „Recht und Organisation“ sind Befunde aus der Lückenliste; offen ist, wie und wann sie
gelöst werden. Einzelne Vorschläge sind als solche markiert. Die rechtlichen Punkte sind eine
Einordnung, keine Rechtsberatung.

- **Bei Google**
  - Eigenständiges Skriptprojekt mit selbst angelegtem Standard-Cloud-Projekt. Der Umstieg vom
    automatisch angelegten Cloud-Projekt des Skripts auf ein selbst angelegtes ist endgültig, und alle
    bisherigen Nutzer stimmen neu zu (Eigentümerkonto: Abschnitt 9, Nr. 7).
  - Bestätigung in zwei Schritten für die Cloud-Konsole, auch bei privaten Konten.
  - Eigene Domain mit Startseite, Datenschutzerklärung und Nutzungsbedingungen, bestätigt in der
    Search Console, dazu eine Support-Adresse. Ob eine github.io-Adresse reicht, ist unbestätigt.
  - Zustimmungsseite mit Nutzertyp „External“ im Status „In production“. Die Rechte müssen in
    Zustimmungsseite, Marketplace-SDK und Manifest übereinstimmen. Ob dafür Googles Prüfung des
    Auftritts genügt („brand verification“, meist 2 bis 3 Werktage) oder eine volle
    OAuth-Verifizierung nötig ist, ist unbestätigt.
  - Eintrag: Name bis 50 Zeichen, Kurzbeschreibung bis 200 Zeichen, Kategorie, Sprachen, Symbole mit
    32 und 128 px, Banner mit 220 × 140 px, 1 bis 10 Screenshots (empfohlen 1280 × 800 px).
  - Googles Prüfkriterien für die Seitenleiste: Bestätigung vor Änderungen am ganzen Dokument, Fehler
    in einem Dialog statt roher Fehlertexte und interner Codes, nur eine Hauptaktion je Ansicht,
    höchstens 300 px breit, externe Links in einem neuen Fenster, Dokumentation. Ob zusätzlich eine
    Option „nur die Auswahl“ nötig ist, ist eine Auslegungsfrage. Die Probe erfüllt das alles noch
    nicht.
  - Beim Öffnen weiter ohne Rechte arbeiten (`onOpen` in `AuthMode.NONE`), wie die Probe es schon
    tut. Seit Dezember 2025 können Nutzer einzelne Rechte ablehnen. **Vorschlag:** Das Add-on prüft
    das (`ScriptApp`, `AuthorizationInfo`) und meldet es verständlich.
  - **Vorschlag:** Installation durch Einzelne und durch Admins zulassen („Individual + Admin
    Install“). Wie Schulen und Firmen das freigeben, ist unbestätigt.
- **Technik für fremde Nutzer**
  - Die beiden Lücken aus Abschnitt 8: Abbruch nach dem Schreiben und Strich ohne Markierung.
  - Eine Grundlage für den Vermerk (Schritt 7) und die Anzeige „Seitdem geändert“: Es gibt noch keinen
    Speicherort und keinen Textabgleich. Naheliegend wären Dokument-Eigenschaften (der Speicher eines
    Add-ons je Dokument, `PropertiesService`). Die sehen aber alle Add-on-Nutzer des Dokuments; sie
    haben Grenzen (9 KB je Wert, 500 KB je Speicher, 50.000 Zugriffe am Tag) und sind in
    `AuthMode.NONE` gesperrt, also etwa beim Öffnen eines Dokuments, in dem das Add-on noch nicht
    benutzt wurde.
  - Klären, wie das Add-on umgeht mit dem Docs-Modus „Vorschlagen“ und offenen Änderungsvorschlägen
    anderer, mit Formatänderungen anderer zwischen Export und Schreiben und mit zwei gleichzeitigen
    Läufen (Sperre etwa über `LockService`).
  - Noch unbestätigt: Dokumente mit mehreren Tabs, Nutzer mit Lese- oder Kommentarrecht, Rückgängig
    und Wiederholen nach „Entfernen“, Schreibrichtung von rechts nach links.
  - Hilfe und erster Start: die Zustimmung erklären, „Setzen“ als letzten Schritt vor dem PDF nennen,
    zum Üben an einer Kopie raten, mehrere angemeldete Konten erkennen (Google unterstützt sie für
    Add-ons nicht).
  - Seitenleiste, Eintrag, Hilfe und Fehlermeldungen mindestens auch auf Englisch.
  - Barrierefreiheit: Sprachangabe (`lang`), Meldungen für Vorleseprogramme (`aria-live`),
    Beschriftungen, keine feste Schriftgröße.
- **Recht und Organisation**
  - Lizenz des Projekts (Abschnitt 9, Nr. 2). Ohne Lizenz darf niemand den Code verwenden; ein
    npm-Paket hätte keine Nutzungsgrundlage.
  - Lizenzhinweise der Trennmuster: Heute stehen sie nur als Kommentar im Code und gehen beim Packen
    verloren. Nötig sind eine eigene Datei mit Drittlizenzen, eine sichtbare Stelle im Add-on und eine
    Bauprüfung.
  - Datenschutzerklärung mit dem, was Google verlangt: welche Rechte wozu, wo verarbeitet wird
    (Apps Script, Browser), Markierungen und Vermerk im Dokument, wo eigene Ausnahmen liegen,
    Fehlerprotokolle, keine Weitergabe.
  - Nutzungsbedingungen und Support. Laut Entwicklervertrag ist der Entwickler allein für Support
    zuständig. Die Haftung ist fachlich zu prüfen (unbestätigt).
  - npm: Konto, Zwei-Faktor-Anmeldung, Paketname, Pflichtdateien (unbestätigt).

Auch danach erreicht das Add-on nicht alle: Es läuft nicht auf Handy und Tablet (Abschnitt 3), trennt
eine Sprache je Dokument (Abschnitt 5.3), und Admins von Schulen und Firmen können es voraussichtlich
sperren (unbestätigt).

## 8. Risiken und offene Punkte

| Punkt | Folge | Umgang |
|---|---|---|
| Der Editor zeichnet manche Schriften mit denen des Rechners. Fehlt dort eine (auf dem Testrechner: Georgia), nimmt er eine andere. | Der Bildschirm bricht dann anders um als das PDF: Striche stehen mitten in der Zeile oder früher als nötig. Das PDF ist richtig. | Gesehen am 14.12.2026 in Testdokument 2. Mit Arial, Times New Roman und Lora zeigt der Editor dasselbe wie das PDF (Testdokument 3). **Vorschlag:** Die Seitenleiste warnt, wenn eine Schrift des Dokuments auf dem Rechner fehlt (Abschnitt 9, Nr. 14). |
| Die Ansicht im seitenlosen Format ist ungeprüft. | Bildschirm und PDF könnten sich unterscheiden. | Eine Regel fehlt (Vorschlag unter Kriterium 6). |
| Manche Dokumente brechen an Trennstrichen gar nicht um (bisher: HTML-Import). | Dort kann nicht gesetzt werden. | Die Schlussprüfung (Schritt 6) soll das erkennen; die Probe hat dafür noch keine eigene Erkennung. **Vorschlag:** eine kleine Vorprobe mit wenigen Strichen vor dem vollen Lauf; sie erspart einen ganzen Lauf mit Rücknahme. Stufe 0 prüft alte und im Editor getippte Dokumente. |
| Die Vorhersage trifft einen Absatz nicht. | Ein zweiter Schreibaufruf und ein dritter Export; der Absatz bleibt ab der abweichenden Zeile ungetrennt. | Nachbau-Prüfung (Schritt 3) und 0,05 pt Reserve (Schritt 4); was abweicht, wird zurückgenommen (Schritt 6). |
| Große Dokumente laufen lange. | Laut Quotenseite darf eine Ausführung 6 Minuten dauern (ob das für Aufrufe aus der Seitenleiste gilt, ist offen, Abschnitt 5.3); das PDF geht bis zu dreimal als Base64-Wert an die Seitenleiste, beim Schreiben fallen zwei `DocumentApp`-Aufrufe je Strich an. | Messung in Stufe 0 (Kriterium 4). Eine Regel für Dokumente nahe der Grenze fehlt noch. |
| Ein Lauf bricht nach dem Schreiben ab (Seitenleiste geschlossen, Netz weg, Zeitgrenze). | Striche stehen ungeprüft im Dokument; bis zum nächsten „Setzen“ kann so ein PDF entstehen. Der Nutzer merkt es nicht. | Fehlt noch; vor Stufe 5 zu lösen. |
| Einfügen und Markieren sind zwei `DocumentApp`-Aufrufe. Scheitert der zweite, bleibt ein Strich ohne Markierung. | „Entfernen“ findet ihn nicht, und die Restprüfung zählt nur Markierungen. Das Dokument ist nicht rückstandsfrei. | Fehlt noch; vor Stufe 5 zu lösen. |
| Wörter aus anderen Sprachen werden mit den Mustern der gewählten Sprache getrennt. | Falsche Trennungen; mit den deutschen Mustern nachgerechnet: „nowhe-re“, „lear-ning“, „da-ta-ba-se“, in Wörtern mit Bindestrich „Mainten-ance-Vertrag“. Das verstößt gegen „Richtig vor vollständig“. | Eine Regel für fremdsprachige Wörter fehlt noch. |
| Google stellt Editor-Add-ons als ideal für individuelle oder interne Nutzung dar und empfiehlt für viele Nutzer Workspace-Add-ons. | Keine Abkündigung, aber ein Pflegerisiko für die Bauform. | Beobachten. Kern und Sprachpakete hängen nicht an der Bauform. |
| Zeilen im PDF lassen sich dem Text nicht sicher zuordnen (Tabellen, Fußnoten, Spalten). | Trennungen fehlen dort. | Was nicht sicher zugeordnet ist, bleibt ungetrennt. |
| Google ändert das Verhalten von Docs oder liefert eine eigene Silbentrennung. | Das Add-on wird teilweise überflüssig. | Die Schlussprüfung bemerkt Änderungen. Kern und Sprachpakete behalten ihren Wert. |
| Lizenzen mit Auflagen (LPPL, MPL). | Sprachen fehlen im Standardumfang. | Klassen aus 5.2; Klärung in Stufe 4. |
| Der Name ist in Markenregistern und im Marketplace nicht geprüft. | Umbenennung vor Veröffentlichung. Das Repository ist unter dem Namen schon öffentlich. | Bisher in Stufe 5 vorgesehen. **Vorschlag:** vorziehen (Abschnitt 9, Nr. 10). |
| Bereinigungs-Add-ons anderer Anbieter löschen weiche Trennstriche als „unsichtbare Zeichen“. | Betrifft nur den Rückfall-Ablauf, der weiche Trennstriche als Sonde einfügt. | Am Ende bleiben keine weichen Trennstriche im Dokument. Aus demselben Grund taugt ein unsichtbares Begleitzeichen nur bedingt als Ersatz für die Markierungen (Abschnitt 5.3). |

## 9. Entscheidungen des Eigentümers

1. **Weg B freigeben** und mit Stufe 0 beginnen, oder gleich den einfacheren Weg C nehmen.
2. **Lizenz des Projekts.** Vorschlag: MIT, passend zu den deutschen Mustern.
3. **Öffentlich ab wann.** Vorschlag: Repository privat bis zum Ende von Stufe 1. Stand 07.12.2026:
   Das Repository ist bereits öffentlich, noch ohne Lizenz (Nr. 2).
4. **Abbruchkriterien** aus Abschnitt 7 bestätigen oder ändern. Kriterium 3 ist entschieden
   (07.12.2026): Die alte Fassung bezog sich auf die Probe mit weichen Trennstrichen, die der neue
   Ablauf nicht mehr braucht. Es gilt die Neufassung in Abschnitt 7. Der Anteil der nachgerechneten
   Zeilen wird nur berichtet; eine Untergrenze gibt es nicht. In Abschnitt 7 stehen seit 07.12.2026
   Vorschläge zur Neufassung der Kriterien 1, 2 und 4 und zur Ergänzung von Kriterium 6, seit 14.12.2026
   auch eine Ergänzung zu Kriterium 2 und eine zur Zählweise von Kriterium 3, alle noch nicht entschieden.

Neu aus der [Lückenliste](research/2026-12-07-luecken-veroeffentlichung.md) vom 07.12.2026, alle noch
offen. Die Punkte 5 bis 7 lassen sich nach dem ersten Eintrag nicht oder nur mit großem Verlust
umkehren.

5. **Kostenlos oder bezahlt,** vor dem ersten Eintrag. Laut Entwicklervertrag darf für Kopien, die
   kostenlos abgegeben wurden, später kein Geld verlangt werden; eine Testphase mit späterem Kauf ist
   erlaubt. Der Marketplace kassiert nicht. Eine eigene Lizenzprüfung bräuchte weitere Rechte, einen
   Server und Kundendaten, also gegen das Ziel „Privat“.
6. **Sichtbarkeit des Eintrags.** Mit einem gmail.com-Konto geht nur „öffentlich“, und das lässt sich
   nach dem Speichern nicht ändern; der erste fremde Nutzer ist dann gleich öffentlich. Vorschlag:
   vorher eine Beta mit Entwurfstestern (bis zu 100 Gmail-Adressen; Pflicht ist eine Abmelde-URL, also eine Webseite).
7. **Eigentümerkonto und Cloud-Projekt.** Welches Konto dauerhaft Eigentümer des Skripts und des
   Standard-Cloud-Projekts ist. Ein späterer Projektwechsel kostet Eintrag, Nutzer und Bewertungen.
8. **Wer als Anbieter auftritt** und welche Angaben dafür im Eintrag und auf der Website nötig sind.
   Für eine Privatperson rechtlich zu klären.
9. **Fehlerprotokolle.** Das Manifest der Probe schickt unbehandelte Fehler mit Stacktrace an das
   Cloud-Projekt (`exceptionLogging: STACKDRIVER`). Enthält eine Meldung Dokumenttext, verletzt das
   das Ziel „Privat“. Zu entscheiden: abschalten, filtern oder offenlegen. Vorschlag: abschalten.
10. **Namensprüfung vorziehen.** Vorschlag: Markenregister und Marketplace prüfen, bevor Domain,
    npm-Name und Eintrag angelegt werden. Der Marketplace-Name hat höchstens 50 Zeichen, enthält kein
    „Google“ und gleicht dem Namen auf der Zustimmungsseite.
11. **Sprachen der ersten öffentlichen Fassung.** Vorschlag: nur die frei bündelbaren aus
    Abschnitt 5.2; die Auflagen von LPPL, MPL und LGPL sind noch nicht gelesen.
12. **Domain, Projektseite und Support.** Welche Domain, welcher Support-Kanal und welche
    Antwortzeit.

Neu am 14.12.2026 nach dem Blick des Eigentümers in Testdokument 2 (manche Striche hätten später im
Wort stehen können):

13. **Wörter mit eigenem Bindestrich.** Entschieden am 14.12.2026: Nur lange Teile ab etwa 10 Buchstaben
    werden getrennt. In Testdokument 2 blieben an solchen Wörtern bis zu 92 pt einer Zeile frei, gut 3 cm;
    mit der Regel sind es höchstens 32 pt. Dafür hat ein Wort dann mehr als einen Strich. Kurze Teile
    bleiben ganz, weil sie kaum Lücken lassen und oft englisch sind. Noch offen sind zwei Zusatzregeln,
    mit denen die Probe rechnet; Vorschlag: beide übernehmen.
    - Neben dem eigenen Bindestrich bleiben mindestens 3 Buchstaben stehen.
    - Wörter und Teile mit einem Großbuchstaben nach dem ersten Buchstaben bleiben ganz. Das schützt
      Abkürzungen und Namen, betrifft aber auch ganz groß geschriebene Wörter wie
      „VERWALTUNGSVORSCHRIFT“.
14. **Warnung bei fehlenden Schriften.** Soll die Seitenleiste sagen, wenn der Bildschirm vom PDF
    abweichen wird, weil eine Schrift auf dem Rechner fehlt? Noch offen. Vorschlag: ja, in Stufe 2.
