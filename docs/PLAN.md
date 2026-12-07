# Hyphenwise – Plan

Stand: 06.12.2026 · Status: Entwurf, noch nicht freigegeben · Es gibt noch keinen Code.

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
Erst danach wird gebaut. Erste Ergebnisse an einem Testdokument (vorläufig): Docs bricht vorhersagbar
um; ein Schreibvorgang setzte alle 29 berechneten Striche richtig ([Beleg](evidence/2026-12-06-stufe-0.md)).

## 2. Ausgangslage

| Befund | Woher |
|---|---|
| Docs hat keine automatische Silbentrennung. Ein offener Wunsch im Google Issue Tracker (Januar 2026) ist unbeantwortet, der Workspace-Blog nennt bis November 2026 nichts. | Recherche, eigener Test |
| Kein Add-on und kein offenes Skript war zu finden, das im Dokument trennt. Zwei Add-ons erzeugen nur ein getrenntes Buch-PDF außerhalb des Dokuments. Nicht geprüft: der Chrome Web Store. Ein Forenbeitrag vom April 2025 erwähnt ein unveröffentlichtes privates Skript, das weiche Trennstriche einfügt. | Recherche (16 Suchen im Marketplace, GitHub; 4 davon gegengeprüft) |
| Docs bricht in normalen Dokumenten an weichen Trennstrichen um, zeichnet im PDF-Export aber keinen Strich. Die Ansicht im Editor ist ungeprüft. | eigener Test am PDF-Export |
| Per HTML importierte Dokumente brechen weder an weichen noch an echten Trennstrichen um. Ursache ungeklärt. | eigener Test |
| Echte Trennstriche an gemessenen Zeilenenden halten meist: Fünf von sechs standen sofort richtig. Der sechste passte mit Strich nicht mehr in die Zeile und rutschte mit seinem Wortteil in eine eigene kurze Zeile. | eigener Test |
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
  Wörter mit Bindestrich werden nur am vorhandenen Bindestrich umbrochen.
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
   Strichen nachrechnen, mit 0,25 pt Reserve. Geplant wird nur, was dabei sicher am Zeilenende landet.
   Wörter, die schon einen weichen Trennstrich enthalten, bleiben unberührt.
5. Alle geplanten Striche in einem Schreibvorgang einfügen. Jeder bekommt eine unsichtbare Markierung.
6. Schlussprüfung am neuen PDF: Jeder Strich steht am Zeilenende, kein Wortteil steht mit seinem Strich
   allein in einer Zeile, und der Umbruch ist der berechnete. Ein Absatz, der abweicht, wird ab der
   ersten abweichenden Zeile zurückgenommen und bleibt dort ungetrennt. Ein Dokument, das an
   Bindestrichen gar nicht umbricht (bisher: HTML-Import), fällt hier auf und wird ganz zurückgenommen.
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

- In der Seitenleiste (Browser des Nutzers): Kern, Sprachpakete, Auswertung des PDF, Steuerung der
  Durchgänge.
- In Apps Script (bei Google): nur Text lesen, Änderungen schreiben, PDF exportieren. Jeder Aufruf ist
  kurz. Welche Zeitgrenze für einen Aufruf aus der Seitenleiste gilt (6 Minuten oder 30 Sekunden),
  nennt Google nicht eindeutig; Stufe 0 misst es.
- Sprachpakete liegen im Add-on selbst und werden nicht von fremden Servern nachgeladen. Das spart eine
  zusätzliche Berechtigung. Dokumenttext wird an keinen fremden Server geschickt.

**Bauform und Rechte:**

- Bauform ist ein Editor-Add-on in Apps Script mit Menü und Seitenleiste. Nur diese Bauform hat beides
  und darf mit dem geöffneten Dokument arbeiten. Sie läuft nur im Browser am Rechner.
- Geschrieben wird über den eingebauten Dienst `DocumentApp`. Dafür genügen die Rechte „nur dieses
  Dokument“ (`documents.currentonly`) und „Seitenleiste anzeigen“ (`script.container.ui`). Beide gelten
  nicht als heikel.
- Die Docs-REST-Schnittstelle wird bewusst nicht benutzt. Sie verlangt das heikle Recht auf alle
  Dokumente des Nutzers und damit eine aufwendigere Prüfung durch Google mit Vorführvideo.
- Das PDF kommt aus `Document.getAs('application/pdf')`. Die Methode ist dokumentiert; ob sie mit dem
  schmalen Recht auskommt, prüft Stufe 0.
- **Noch nicht erprobt:** Die Praxistests vom 06.12.2026 liefen über die REST-Schnittstelle und den
  Export aus Drive, nicht über `DocumentApp` und `getAs`. Stufe 0 muss deshalb zuerst zeigen, dass der
  geplante Weg dasselbe leistet (Kriterien in Abschnitt 7). Die Probe dafür liegt in
  `spike/stufe-0/addon/`, die Anleitung in `spike/stufe-0/ANLEITUNG.md`. Gelingt das nicht, bleibt der Weg über die
  REST-Schnittstelle. Er kostet das heikle Recht auf alle Dokumente, eine Prüfung durch Google mit
  Vorführvideo und eine Obergrenze von 60 Schreibaufrufen je Minute und Nutzer.
- Erste Fassung: nur der aktive Tab des Dokuments, Fließtext und Tabellen. Kopf- und Fußzeilen sowie
  Fußnoten folgen später.

**Schon entschieden:** Der gesetzte Trennstrich ist der gewöhnliche Bindestrich (U+002D). Das eigene
Zeichen U+2010 scheidet aus, weil Docs es in Arial mit einer Ersatzschrift zeichnet (Test vom
06.12.2026). Wiedererkannt werden gesetzte Striche deshalb über unsichtbare Markierungen im Dokument
(benannte Bereiche), die beim Bearbeiten mitwandern.

**Offen bis Stufe 0:**

- Ob benannte Bereiche bei einigen tausend Trennstrichen schnell genug bleiben. Ersatz wäre ein
  unsichtbares Begleitzeichen hinter jedem gesetzten Strich.
- ~~Womit das PDF ausgewertet wird.~~ Stand Stufe 0: Ein eigener Leser von rund 450 Zeilen
  (`spike/stufe-0/src/pdfreader.js`) liest die PDF-Dateien von Docs vollständig, mit Schriftbreiten und
  Absatzmarken. pdf.js ist dafür nicht nötig.
- Was geschieht, wenn eine Zeile an einem weichen Trennstrich des Nutzers endet, denn dort steht ein
  Wort ohne Strich umbrochen (Vorschlag: „Setzen“ meldet die Stelle). Die Frage, woran „Entfernen“
  solche Striche von eigenen Resten unterscheidet, entfällt: Der neue Ablauf fügt keine weichen
  Trennstriche ein.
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
| Docs von Anfang bis Ende | Nach „Setzen“ steht kein Strich mitten in der Zeile, kein Wortteil steht mit seinem Strich allein in einer Zeile, und kein selbst eingefügter weicher Trennstrich ist übrig. Nach „Entfernen“ ist der Text zeichengleich. | Feste Testdokumente, darunter eines mit Tabellen und Fußnoten. |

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

- Eine neue Fassung erreicht die Nutzer ohne Neuinstallation: neue Version des Skripts anlegen und die
  Versionsnummer in der Marketplace-Einstellung hochsetzen. Nur wenn Rechte dazukommen, müssen Nutzer
  neu zustimmen und Google prüft erneut. Deshalb bleiben die Rechte von Anfang an schmal.
- Das Hochladen aus dem Repository übernimmt das Werkzeug clasp. Es braucht ab März 2027 einen eigenen
  Google-Cloud-Zugang, weil der mitgelieferte abgeschaltet wird. Das Hochsetzen der Versionsnummer
  bleibt nach heutigem Stand ein Handgriff in der Google-Konsole.
- Jede Add-on-Fassung enthält einen festen Musterstand und zeigt ihn an.
- Ein gesetztes Dokument ändert sich durch ein Update nicht. Neue Muster wirken erst beim nächsten
  „Setzen“, denn ein neuer Musterstand kann Zeilen anders umbrechen.
- „Entfernen“ hängt nicht vom Musterstand ab.
- Eigene Ausnahmen der Nutzer bleiben über Updates erhalten.
- Rückweg bei einem Fehler: die vorige Add-on-Fassung wieder bereitstellen. Veröffentlichte Sprachpakete
  werden nie überschrieben.

## 7. Stufen

| Stufe | Inhalt | Fertig, wenn |
|---|---|---|
| **0 Machbarkeit** | Der Ablauf „Setzen“ als Wegwerf-Skript in einem Testdokument, mit einem einfachen Kern für Deutsch. Klärt die offenen Punkte aus 5.3. | Die Abbruchkriterien unten sind entschieden. |
| **1 Kern** | Kern, Paketformat, Bauwerkzeug, Sperrdatei, Deutsch und Englisch, Vergleich mit TeX, Fallenwörter. | Alle Prüfungen aus 5.4 außer der Docs-Prüfung laufen grün. |
| **2 Add-on für den Eigengebrauch** | Seitenleiste mit „Setzen“ und „Entfernen“, Deutsch und Englisch, nur für das eigene Konto. | Die Docs-Prüfung läuft auf den Testdokumenten grün. Ein echtes Dokument wurde gesetzt, exportiert und wieder bereinigt. |
| **3 Qualität** | Eigene Ausnahmen, Überschriften-Schalter, Grenze für aufeinanderfolgende Trennungen, Bevorzugung der Wortfuge im Deutschen. | Messung „falsch gegen verpasst“ liegt vor, Schwelle ist festgelegt. |
| **4 Sprachen und Updates** | Alle frei bündelbaren Sprachen, Lizenzklärung für die übrigen, monatlicher Update-Lauf, Kommandozeilenwerkzeug für Word-Dateien (Weg C). | Jede Sprache hat ihre Prüfwörter. Der Update-Lauf hat einmal einen Vorschlag erzeugt. |
| **5 Veröffentlichung** | Paket auf npm, Eintrag im Marketplace, Datenschutzerklärung, Markenprüfung des Namens. | Öffentlich installierbar. |

Zu Stufe 2 und 5: Mit einem privaten Google-Konto (gmail.com) lässt sich ein Add-on nur öffentlich im
Marketplace einstellen; ein privater oder versteckter Eintrag braucht ein Workspace-Konto. Für den
Eigengebrauch reicht eine Testbereitstellung des Skripts ohne Marketplace. Ein öffentlicher Eintrag
kostet nichts, wird von Google geprüft (üblich sind mehrere Tage) und braucht eine bestätigte
Zustimmungsseite mit Datenschutzerklärung.

**Abbruchkriterien für Stufe 0** (mein Vorschlag), gemessen an drei echten Dokumenten, eines davon mit
Tabellen und Fußnoten, eines mit mindestens 20 Seiten:

- Der geplante technische Weg trägt: Ein über `DocumentApp` eingefügter weicher Trennstrich bleibt
  erhalten, das PDF aus `getAs` zeigt die Änderung und enthält die weichen Trennstriche lesbar, und
  beides gelingt mit dem Recht „nur dieses Dokument“.
- Nach der Schlussprüfung steht kein Trennstrich mitten in der Zeile, kein selbst eingefügter weicher
  Trennstrich ist übrig, und kein Wortteil steht mit seinem Strich allein in einer eigenen Zeile.
- Mindestens 95 von 100 der Striche, die ohne Sicherheitsabstand möglich wären, werden gesetzt.
  Gezählt wird in den Zeilen, die nachgerechnet werden konnten. Der Anteil dieser Zeilen am ganzen
  Dokument wird berichtet, ist aber keine Bedingung. Der Rest ist ungetrennt, nicht falsch.
  (Neufassung, vom Eigentümer am 07.12.2026 entschieden.)
- Höchstens 8 Durchgänge und unter 2 Minuten für 20 Seiten.
- „Entfernen“ stellt den Text zeichengleich wieder her.
- Im Editor sieht das Ergebnis aus wie im PDF.

Trägt nur der erste Punkt nicht, bleibt der Weg über die REST-Schnittstelle (Abschnitt 5.3) mit seinen
Kosten. Wird eines der übrigen Kriterien verfehlt und lässt sich nicht beheben, wird Weg C das Produkt
für Docs. Kern und Sprachpakete bleiben in beiden Fällen unverändert.

## 8. Risiken und offene Punkte

| Punkt | Folge | Umgang |
|---|---|---|
| Die Editor-Ansicht ist ungeprüft. | Bildschirm und PDF könnten sich unterscheiden. | Ein Blick des Eigentümers in das Testdokument; Teil von Stufe 0. |
| Manche Dokumente brechen an Trennstrichen gar nicht um (bisher: HTML-Import). | Dort kann nicht gesetzt werden. | Schritt 4 im Ablauf erkennt das. Stufe 0 prüft alte und im Editor getippte Dokumente. |
| Das Setzen kommt nicht zur Ruhe. | Lange Laufzeit. | Obergrenze an Durchgängen; betroffene Absätze bleiben ungetrennt. |
| Zeilen im PDF lassen sich dem Text nicht sicher zuordnen (Tabellen, Fußnoten, Spalten). | Trennungen fehlen dort. | Was nicht sicher zugeordnet ist, bleibt ungetrennt. |
| Google ändert das Verhalten von Docs oder liefert eine eigene Silbentrennung. | Das Add-on wird teilweise überflüssig. | Die Schlussprüfung bemerkt Änderungen. Kern und Sprachpakete behalten ihren Wert. |
| Lizenzen mit Auflagen (LPPL, MPL). | Sprachen fehlen im Standardumfang. | Klassen aus 5.2; Klärung in Stufe 4. |
| Der Name ist in Markenregistern und im Marketplace nicht geprüft. | Umbenennung vor Veröffentlichung. | Prüfung in Stufe 5, vor dem ersten öffentlichen Paket. |
| Bereinigungs-Add-ons anderer Anbieter löschen weiche Trennstriche als „unsichtbare Zeichen“. | Stört nur während des Setzens. | Am Ende bleiben keine weichen Trennstriche im Dokument. |

## 9. Entscheidungen des Eigentümers

1. **Weg B freigeben** und mit Stufe 0 beginnen, oder gleich den einfacheren Weg C nehmen.
2. **Lizenz des Projekts.** Vorschlag: MIT, passend zu den deutschen Mustern.
3. **Öffentlich ab wann.** Vorschlag: Repository privat bis zum Ende von Stufe 1.
4. **Abbruchkriterien** aus Abschnitt 7 bestätigen oder ändern. Kriterium 3 ist entschieden
   (07.12.2026): Die alte Fassung bezog sich auf die Probe mit weichen Trennstrichen, die der neue
   Ablauf nicht mehr braucht. Es gilt die Neufassung in Abschnitt 7. Der Anteil der nachgerechneten
   Zeilen wird nur berichtet; eine Untergrenze gibt es nicht.
