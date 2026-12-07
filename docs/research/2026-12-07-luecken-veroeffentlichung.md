# Was dem Plan für eine öffentliche Veröffentlichung fehlt (07.12.2026)

**Stand:** Prüfung, keine Entscheidung. Am 07.12.2026 abends in `PLAN.md` eingearbeitet: veraltete
Stellen berichtigt, neue Kriterien und Entscheidungen nur als Vorschläge (Abschnitt 7 und 9). Die
Befunde unten beschreiben den Stand vor dieser Einarbeitung; B5 (29 gegen 28 Striche) ist jetzt im
Beleg zu Stufe 0 erklärt.

**Verfahren:**
- Drei Prüfer haben nur gelesen, jeder mit eigenem Blick:
  - Plan gegen Beleg und Probe,
  - Googles Regeln für öffentliche Editor-Add-ons,
  - Recht und Organisation.
- Ein vierter hat ihre 75 Funde an Primärquellen nachgeprüft. Doppelte hat er zusammengelegt, einige Funde herabgestuft oder berichtigt und wenige verworfen.
- Selbst nachgerechnet (07.12.2026): die englischen Wörter unter C (mit den deutschen Mustern der Probe) und die Einstellung `exceptionLogging` im Manifest der Probe.
- „unbestätigt“ heißt: Es fand sich keine Primärquelle, oder die Quellen widersprechen sich.
- Rechtliche Punkte sind eine Einordnung, keine Rechtsberatung.
- Name und Marke wurden bewusst nicht gesucht (siehe B2).

## A Tor: was den Weg zur Veröffentlichung entscheidet

| # | Punkt | Stand |
|---|---|---|
| A1 | **Kriterium 1 ist nie gelaufen.** Alle Zahlen aus Stufe 0 kommen über REST und den Drive-Export. Ob `getAs('application/pdf')` mit `documents.currentonly` geht, sagt Googles Referenz nicht (bei `getAs` steht kein Recht, bei `getBody` und `addNamedRange` steht es). Das zeigt nur der Lauf. Das Kriterium prüft zudem noch weiche Trennstriche. Der neue Ablauf braucht etwas anderes: Behält `insertText('-')` die Formatierung? Geht `addNamedRange` mit dem schmalen Recht? Zeigt `getAs` gleich den neuen Stand? Wie lange dauern Export und Schreiben? Die Probe ist außerdem an das Dokument gebunden, ein veröffentlichtes Add-on ist ein eigenständiges Projekt. Eine bestandene Gegenprobe klärt deshalb nur den ersten Schritt. Der Nachweis ist nach dem Umstieg in einer Testbereitstellung zu wiederholen. | bestätigt |
| A2 | **Kriterien 2, 3 und 5 sind nur an erfundenen Dokumenten erfüllt.** Die drei echten Dokumente aus Abschnitt 7 fehlen. „Entfernen“ lief nur in Testdokument 1 wirklich im Dokument. | bestätigt |
| A3 | **Editor gleich PDF (Kriterium 6) hat niemand angesehen. Das seitenlose Format fehlt im Plan.** Bricht der Editor dort anders um, stehen im PDF richtige Striche im Editor mitten in der Zeile. Ob `getPageWidth()` dann `null` liefert und die Probe den Absatz auslässt, ist ungeprüft. Es fehlt eine Regel: seitenlose Dokumente erkennen und ablehnen oder zum Umstellen raten. | unbestätigt |
| A4 | **Zeit und Größe sind in Apps Script ungemessen, und Kriterium 4 ist veraltet.** „Höchstens 8 Durchgänge“ passt nicht mehr. Der Ablauf hat 1 Schreibvorgang und 2 Exporte; mit Rücknahme sind es 2 Schreibaufrufe und 3 Exporte. Eine Ausführung darf 6 Minuten dauern. Das PDF geht als ein Base64-Wert zurück, bis zu dreimal je Lauf. Beim Schreiben fallen 2 `DocumentApp`-Aufrufe je Strich an (bei 415 Strichen 830). Vorschlag: 1 Schreibvorgang plus höchstens 1 Rücknahme, unter 2 Minuten für 20 Seiten, gemessen in Apps Script. Dazu eine Regel für Dokumente, die an die 6-Minuten-Grenze kommen. | bestätigt |
| A5 | **Der Rückfallweg ist teurer, als der Plan sagt.** `documents.currentonly` gilt nicht für REST. Der PDF-Export über Drive braucht zusätzlich ein Drive-Recht. `drive` und `drive.readonly` sind eingeschränkt und verlangen eine jährliche Sicherheitsprüfung. Billiger wäre ein kartenbasiertes Workspace-Add-on mit `drive.file` für das geöffnete Dokument (nicht heikel). Dort gelten aber 30 s je Aufruf, die Oberfläche besteht aus Karten statt HTML, und die PDF-Auswertung müsste in Apps Script laufen. | bestätigt |

## B Wo der Plan seinen eigenen Ergebnissen hinterherhinkt

1. **Der Umfang ist zu groß beschrieben.** §5.3 verspricht „Fließtext und Tabellen“. Tabellenzellen werden aber meist nicht getrennt (Testdokument 1: 0 von 4). Absätze mit Fußnotenzeichen bleiben immer ungetrennt (Testdokument 2: 153 von 1003 Zeilen). Dasselbe gilt für Absätze mit Chips, Bildern oder Zeilenumbruch und für zentrierte oder rechtsbündige Absätze.
2. **Öffentlichkeit und Namensprüfung kommen zu spät.**
   - §9 Nr. 3 („privat bis Ende Stufe 1“) ist überholt, das Repository ist schon öffentlich.
   - Die Namensprüfung steht erst in Stufe 5. Sie gehört vor Projektseite, npm-Name, Domain und Marketplace-Eintrag.
   - Die Recherche widerspricht sich (Zeile 1114 „frei“, Zeile 1253 „nicht geprüft“).
   - Für den Marketplace-Namen gilt: höchstens 50 Zeichen, kein „Google“, gleicher Name wie auf der Zustimmungsseite.
3. **Veraltete Stellen aus der Zeit der weichen Trennstriche:**
   - Kriterium 2 und §5.4 („kein selbst eingefügter weicher Trennstrich übrig“),
   - §8 „Setzen kommt nicht zur Ruhe“,
   - „Steuerung der Durchgänge“ (§5.3),
   - §2 „Fünf von sechs“.
   
   In §8 fehlen die neuen Risiken: Die Vorhersage trifft nicht (dann folgen Rücknahme und ein dritter Export), und große Dokumente laufen lange.
4. **Erkennung von HTML-Importen:** §8 legt sie in Schritt 4, §5.3 in Schritt 6, der Code hat keine. Eine kleine Vorprobe (wenige Striche setzen und prüfen) würde einen vollen Lauf mit Rücknahme sparen.
5. **Testdokument 1: 29 oder 28 Striche.** Der Beleg nennt 29 (REST-Weg), die Anleitung erwartet 28 (Add-on-Weg; der Absatz mit dem Fußnotenzeichen fällt weg). Erklärt ist das nirgends.
6. **Der Ersatz für benannte Bereiche widerspricht §8.** Gemeint ist ein unsichtbares Begleitzeichen. §8 sagt aber, Bereinigungs-Add-ons löschen unsichtbare Zeichen.
7. **Weiche Trennstriche des Nutzers am Zeilenende** werden gezählt (`userShyLineEnds`), aber nicht gemeldet.

## C Was für die Veröffentlichung fehlt

### Google und Marketplace

| Punkt | Inhalt | Stand |
|---|---|---|
| Eigenständiges Skript und Standard-Cloud-Projekt | Google beschreibt Editor-Add-ons als eigenständige Projekte. Zum Veröffentlichen braucht es ein selbst angelegtes Standard-Cloud-Projekt. Der Wechsel ist endgültig, alle bisherigen Nutzer stimmen neu zu. Ein späterer Projektwechsel kostet Eintrag, Nutzer und Bewertungen. Vorher festlegen, welches Konto dauerhaft Eigentümer ist. | bestätigt |
| Bestätigung in zwei Schritten | Seit 12.05.2025 Pflicht für die Cloud-Konsole, auch bei privaten Konten. | bestätigt |
| Eigene Domain | Öffentliche Startseite, Datenschutzerklärung auf derselben Domain, Bestätigung in der Search Console. Dazu URLs für Nutzungsbedingungen und Support. Ob eine github.io-Adresse reicht, ist nicht belegt. | bestätigt |
| Zustimmungsseite | Nutzertyp External, Status In production. Die Rechte müssen in Zustimmungsseite, SDK und Manifest übereinstimmen. Ob bei nur nicht heiklen Rechten die Markenprüfung genügt (meist 2 bis 3 Werktage) oder eine volle OAuth-Verifizierung nötig ist, sagen Googles Seiten widersprüchlich. `script.container.ui` ist nirgends eingestuft: unter „Data Access“ ablesen. | teils unbestätigt |
| Store-Eintrag | Name bis 50 Zeichen, Kurzbeschreibung bis 200 Zeichen, Beschreibung unter 16.000 Zeichen, Kategorie, Sprachen. Symbole 32×32 und 128×128 px, Banner 220×140 px, 1 bis 10 Screenshots (empfohlen 1280×800). | bestätigt |
| Googles Prüfkriterien für die Seitenleiste | Option „nur Auswahl“, wenn das ganze Dokument geändert wird (Auslegungsfrage). Bestätigung vor Aktionen, die das ganze Dokument ändern. Fehler in einem Dialog. Nur eine blaue Hauptaktion je Ansicht. Höchstens 300 px Breite. Externe Links in einem neuen Fenster. Dokumentation. Heute zeigt die Probe rohe Fehlertexte und interne Codes. | bestätigt |
| Rechte beim Öffnen | `onOpen` läuft in Dokumenten, in denen das Add-on noch nicht benutzt wurde, in `AuthMode.NONE`. Die Probe hält das ein, das Produkt muss es beibehalten. Prüfbar ist das schon in einer Testbereitstellung. | bestätigt |
| Einzelne Rechte abwählbar | Seit Dezember 2025 können Nutzer einzelne Rechte ablehnen. Das Add-on soll das prüfen (`ScriptApp`, `AuthorizationInfo`) und verständlich melden. | bestätigt |
| Updates | Neue Prüfungen lösen auch Änderungen an Name, Sprache und Beschreibung im Eintrag aus, nicht nur neue Rechte (§6 ist da zu eng). Im bestehenden Deployment „Neue Version“ wählen, keine neue Bereitstellung anlegen. Einen Rückweg auf eine alte Fassung beschreibt Google nicht; einmal mit Testern erproben. | bestätigt |
| clasp | Der eingebaute OAuth-Client wird am 1. März 2027 abgeschaltet. Dann braucht es einen eigenen Client vom Typ Desktop-App. Service-Konten sind laut README experimentell, unbeaufsichtigtes Hochladen aus der CI ist also nicht verlässlich. | bestätigt |
| Schulen und Firmen | „Individual + Admin Install“ beibehalten. Admins können über Freigabelisten steuern. In Education sind Apps für Minderjährige gesperrt, bis ein Admin sie freigibt. | unbestätigt |
| Bauform | Google stellt Editor-Add-ons als ideal für individuelle oder interne Nutzung dar. Für viele Nutzer empfiehlt Google Workspace-Add-ons. Das ist keine Abkündigung, aber ein Pflegerisiko für §8. | bestätigt |

### Technik für fremde Nutzer

- **„Entfernen“ ist nicht in jedem Fall rückstandsfrei.** Einfügen und Markieren sind zwei Aufrufe; scheitert der zweite, bleibt ein Strich ohne Markierung. Die volle Bereinigung löscht verschobene Markierungen, lässt den Strich aber stehen. Die Restprüfung zählt nur Markierungen.
- **Ein Abbruch nach dem Schreiben bleibt unbemerkt.** Ursachen sind Seitenleiste zu, Netz weg oder die 6-Minuten-Grenze. Bis zum nächsten „Setzen“ kann ein PDF mit ungeprüften Strichen entstehen.
- **„Seitdem geändert“ und der Vermerk haben keine Grundlage.** Es gibt keinen Speicherort und keinen Textabgleich. Dokument-Eigenschaften sind für alle Add-on-Nutzer des Dokuments sichtbar. Sie haben Grenzen von 9 KB je Wert, 500 KB je Speicher und 50.000 Zugriffen am Tag, und in `AuthMode.NONE` sind sie gesperrt.
- **Fremdsprachige Wörter werden falsch getrennt.** Mit den deutschen Mustern nachgerechnet: „nowhe-re“, „lear-ning“, „da-ta-ba-se“. Das verletzt „Richtig vor vollständig“. Es fehlt eine Regel für englische Begriffe in deutschen Texten.
- **Vorschlagsmodus und offene Vorschläge** sind ungeklärt. Die Probe weicht aus, indem sie Vorschläge vorher auflösen lässt.
- **Zwei Lücken bei gleichzeitiger Arbeit:**
  - Formatänderungen zwischen Export und Schreiben fallen erst bei der Prüfung auf.
  - Gegen zwei gleichzeitige Läufe gibt es keine Sperre (`LockService`).
- **Lücken im Ablauf (unbestätigt):**
  - Dokumente mit mehreren Tabs.
  - Nutzer mit Lese- oder Kommentarrecht.
  - Rückgängig und Wiederholen nach „Entfernen“ könnte Striche ohne Markierung zurückbringen.
  - Schreibrichtung von rechts nach links.
- **Hilfe, Grenzen und erster Start fehlen:**
  - Erklärung der Zustimmung.
  - Der Hinweis, dass „Setzen“ der letzte Schritt vor dem PDF ist.
  - Der Rat, erst an einer Kopie zu üben.
  - Erkennen mehrerer angemeldeter Konten; Google unterstützt sie für Add-ons nicht.
- **Oberflächensprachen.** Die Oberfläche ist fest auf Deutsch. Für alle Nutzer braucht es mindestens Englisch, auch in Eintrag, Hilfe und Fehlermeldungen.
- **Barrierefreiheit.** Es fehlen `lang`, `aria-live` und Beschriftungen, die Schrift hat eine feste Größe.
- **Eine Beta-Stufe fehlt.** Ein gmail.com-Konto kann nicht privat einstellen, der erste fremde Nutzer ist also gleich öffentlich. Google erlaubt bis zu 100 Entwurfstester mit Gmail-Adressen, eine Abmelde-URL ist Pflicht.

### Recht und Organisation

- **Lizenzdatei fehlt.** Ohne Lizenz dürfen andere den Code ansehen und auf GitHub forken, aber nicht verwenden. Ein npm-Paket hätte keine Nutzungsgrundlage. Eine freizügige Lizenz erlaubt jedem, das Add-on selbst zu veröffentlichen, auch gegen Geld.
- **Lizenzhinweise der Trennmuster gehen beim Packen verloren.** Sie stehen nur als JS-Kommentar. Es fehlen eine Datei mit Drittlizenzen, eine sichtbare Stelle im Add-on und eine Bauprüfung.
- **Datenschutzerklärung.** Google verlangt eine öffentliche, vollständige Beschreibung des Datenzugriffs und Hinweise im Add-on. Hinein gehören: welche Rechte und wozu, wo verarbeitet wird (Apps Script, Browser), Markierungen und Vermerk im Dokument, wo eigene Ausnahmen liegen, Fehlerprotokolle, keine Weitergabe.
- **Nutzungsbedingungen und Support.** Laut Entwicklervertrag ist der Entwickler allein für Support zuständig und stellt Google von Ansprüchen frei. Zu klären sind Kanal und Antwortzeit.
- **Haftung.** Ein pauschaler Ausschluss wie bei MIT greift nach § 309 Nr. 7 BGB nicht vollständig; bei kostenloser Überlassung gelten §§ 521, 524 BGB. Das ist fachlich zu prüfen. (unbestätigt)
- **npm.** Es fehlen Konto und öffentliche Identität, Zwei-Faktor-Anmeldung, „Trusted Publishing“, der Paketname und die Pflichtdateien. (unbestätigt)

## D Entscheidungen des Eigentümers, die in §9 fehlen

1. **Kostenlos oder bezahlt, und zwar vor dem ersten Eintrag.**
   - Der Entwicklervertrag verbietet, später Geld für Kopien zu verlangen, die kostenlos abgegeben wurden. Eine Testphase mit späterem Kauf ist erlaubt.
   - Der Marketplace kassiert nicht.
   - Eine Lizenzprüfung bräuchte weitere Rechte, einen eigenen Server und Kundendaten, also gegen das Ziel „Privat“.
   - Zur Listing-Gebühr widersprechen sich Googles Quellen.
2. **Wer als Anbieter auftritt.**
   - Im Eintrag stehen der Entwicklername und eine Website.
   - Für den EWR ist der Händlerstatus anzugeben; Händler nennen eine Postanschrift.
   - Googles Richtlinien verlangen allgemein Name, Anschrift und eine betreute Support-Adresse.
   - § 5 DDG und § 18 MStV können eine Anbieterkennzeichnung verlangen. Ob und mit welcher Anschrift für eine Privatperson mit kostenlosem Add-on, ist rechtlich zu klären. (unbestätigt)
   - Die Commits im öffentlichen Repository zeigen schon heute die Autor-E-Mail-Adresse.
3. **Fehlerprotokolle und Nutzungsstatistik.** Das Manifest der Probe setzt `exceptionLogging` auf `STACKDRIVER`. Unbehandelte Fehler fremder Nutzer landen dann mit Stacktrace im Cloud-Projekt. Enthält eine Meldung Dokumenttext, verletzt das das Ziel „Privat“. Zu entscheiden: abschalten, filtern oder offenlegen.
4. **Erste öffentliche Fassung nur mit frei bündelbaren Sprachen?** Die Auflagen von LPPL, MPL und LGPL sind noch nicht gelesen.
5. **Domain und Projektseite, Support-Kanal, Lizenz** (siehe C).

## Aussagen des Plans, nachgeprüft

| Aussage | Ergebnis |
|---|---|
| §5.3: beide Rechte „nicht heikel“ | unbestätigt. Für `documents.currentonly` belegt (Googles Scope-Liste: NON_SENSITIVE), `script.container.ui` ist nirgends eingestuft. |
| §5.3: REST braucht das heikle Recht auf alle Dokumente | widerlegt, zu absolut. Die Docs API nimmt auch `drive.file`. Für ein Editor-Add-on bleibt es praktisch bei `documents` (heikel). |
| §5.3: 60 Schreibaufrufe je Minute und Nutzer | bestätigt (dazu 600 je Projekt) |
| §5.3: Grenze 6 min oder 30 s | weiter offen. Die Quotenseite nennt 6 Minuten je Ausführung, 30 s nur für Workspace-Add-ons und benutzerdefinierte Funktionen. Für `google.script.run` nennt keine Seite eine Grenze; 6 Minuten ist nur die naheliegende Lesart. Stufe 0 misst weiter. |
| §5.3: Nur das Editor-Add-on darf mit dem geöffneten Dokument arbeiten | widerlegt. Kartenbasierte Add-ons können `drive.file` je Dokument anfordern. |
| §6: Rechte dazu → neue Prüfung, sonst nicht | widerlegt, zu eng. Auch Änderungen am Eintrag lösen eine Prüfung aus. |
| §6: Rückweg = vorige Fassung bereitstellen | unbestätigt |
| §6: clasp ab März 2027 | bestätigt (1. März 2027) |
| §7: gmail.com nur öffentlich | bestätigt; die Sichtbarkeit ist nach dem Speichern nicht änderbar. Ob „unlisted“ geht, ist unbestätigt. |
| §7: Eintrag kostenlos, Prüfung mehrere Tage, Zustimmungsseite mit Datenschutzerklärung | bestätigt, aber unvollständig: Dazu kommen eigene Domain, Nutzungsbedingungen und Support-URL. Zur Gebühr widersprechen sich die Quellen. |

## Quellen (Auswahl)

- https://developers.google.com/apps-script/reference/document/document
- https://developers.google.com/apps-script/guides/services/quotas
- https://developers.google.com/workspace/add-ons/concepts/editor-scopes
- https://developers.google.com/workspace/add-ons/concepts/editor-auth-lifecycle
- https://developers.google.com/workspace/add-ons/editors/gsao/editor-actions
- https://developers.google.com/workspace/add-ons/how-tos/building-editor-addons
- https://developers.google.com/workspace/add-ons/how-tos/testing-editor-addons
- https://developers.google.com/workspace/add-ons/how-tos/update-published-add-on
- https://developers.google.com/workspace/add-ons/guides/editor-restrictions
- https://developers.google.com/workspace/marketplace/about-app-review
- https://developers.google.com/workspace/marketplace/create-listing
- https://developers.google.com/workspace/marketplace/enable-configure-sdk
- https://developers.google.com/workspace/marketplace/manage-app-listing
- https://developers.google.com/workspace/marketplace/terms/policies
- https://workspace.google.com/terms/marketplace/devtos/
- https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- https://developers.google.com/apps-script/guides/client-verification
- https://developers.google.com/terms/api-services-user-data-policy
- https://docs.cloud.google.com/docs/authentication/mfa-requirement
- https://workspaceupdates.googleblog.com/2025/08/granular-oauth-consent-in-google-apps.html
- https://raw.githubusercontent.com/google/clasp/master/README.md
- https://www.gesetze-im-internet.de/ddg/__5.html
