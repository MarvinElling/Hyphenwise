"""Testdokument 2 für die Erprobung: rund 24 Seiten synthetischer Verwaltungstext als Word-Datei.

Zweck: Seitenwechsel an einem echten Export prüfen. Absätze laufen über Seitenwechsel, auf vielen Seiten
stehen mehrzeilige Fußnoten, dazu Kopfzeile und eine zweizeilige Fußzeile mit Seitenzahl. Drei Schriften
in drei Größen, Blocksatz und linksbündig, einige Absätze mit Einzug rechts. Der Text ist erfunden und
wird mit festem Startwert erzeugt, jeder Lauf liefert dieselbe Datei.

Aufruf: python3 -I rest/testdoc2-docx.py <ausgabeordner> [--nr 3] [--schrift3 Lora] [--striche <set-requests.json>]
Schreibt testdoc<nr>.docx und spec.json (Absätze mit Stil, Fußnoten) in den Ordner, mit --striche nur
testdoc<nr>-gesetzt.docx.

Testdokument 3 (14.12.2026) hat denselben Text. Statt Georgia, das Docs vom Rechner des Nutzers nimmt, steht
darin eine Schrift, die Docs selbst mitliefert. --striche setzt die von rest/flow-run.js geplanten Striche
gleich in den Text ein (testdoc3-gesetzt.docx); das erspart Hunderte Schreibanfragen.
"""
import argparse
import json
import os
import random
import zipfile
from xml.sax.saxutils import escape

SEED = 20261207
TARGET_CHARS = 70000

ADV = [
    "Im vergangenen Haushaltsjahr", "Nach mehrjähriger Vorbereitung", "Zu Beginn des Berichtszeitraums",
    "Auf Grundlage der Prüfungsergebnisse", "Im Anschluss an die Bürgerbeteiligung", "Nach Abstimmung mit den Fachämtern",
    "Infolge der gestiegenen Anforderungen", "Mit Blick auf die Haushaltskonsolidierung", "Bereits im Frühjahr",
    "Nach Abschluss der Bestandsaufnahme",
]
SUBJ = [
    "die Kreisverwaltung", "der Zweckverband Wasserversorgung", "die Aufsichtsbehörde", "das Landesamt für Umweltschutz",
    "die Arbeitsgemeinschaft der Gesundheitsämter", "der Abfallwirtschaftsbetrieb", "die Straßenverkehrsbehörde",
    "das Rechnungsprüfungsamt", "die Denkmalschutzbehörde", "der Personalrat", "die Wirtschaftsförderungsgesellschaft",
    "das Jugendamt", "die Katastrophenschutzbehörde", "der Kreistagsausschuss für Bildungsangelegenheiten",
]
VERB = [
    "überarbeitete", "veröffentlichte", "prüfte", "erweiterte", "vereinheitlichte", "bewertete", "dokumentierte",
    "beschloss", "konkretisierte", "aktualisierte",
]
OBJ = [
    "die Beschaffungsrichtlinien", "den Haushaltssicherungsplan", "die Genehmigungsverfahren", "das Qualitätssicherungskonzept",
    "die Gefährdungsbeurteilungen", "den Nahverkehrsentwicklungsplan", "die Zuständigkeitsregelungen",
    "das Informationssicherheitsmanagement", "die Verwaltungsvorschriften", "den Katastrophenschutzbedarfsplan",
    "die Dokumentationspflichten", "das Beschwerdemanagementsystem", "die Überwachungsprogramme",
]
GEN = [
    "der Trinkwasseraufbereitungsanlagen", "des Denkmalschutzes", "der Abfallwirtschaftsbetriebe", "der Lebensmittelüberwachung",
    "der Schulentwicklungsplanung", "des Arbeitsschutzausschusses", "der Energieversorgungsunternehmen",
    "der Rettungsdienstbereiche", "der Infektionsschutzbehörden", "der Bauaufsichtsverfahren", "der Kindertagesstätten",
    "des Hochwasserschutzes", "der Sozialleistungsträger",
]
DAT = [
    "mit den Fachabteilungen", "nach Rücksprache mit den Zweckverbänden", "unter Beteiligung der Personalvertretung",
    "in enger Abstimmung mit den Nachbarlandkreisen", "gemeinsam mit den Hochschulen der Region",
    "auf Empfehlung des Rechnungsprüfungsausschusses", "im Einvernehmen mit der Kommunalaufsicht",
]
PL = [
    "Bearbeitungsfristen", "Zuständigkeitsabgrenzungen", "Verfahrensbeschreibungen", "Investitionsentscheidungen",
    "Personalbedarfsberechnungen", "Wirtschaftlichkeitsuntersuchungen", "Sicherheitsüberprüfungen", "Schulungsmaßnahmen",
    "Kooperationsvereinbarungen", "Berichtspflichten", "Instandhaltungsrückstände", "Fördermittelanträge",
    "Digitalisierungsvorhaben", "Ausschreibungsunterlagen",
]
ACC = [
    "eine verbindliche Priorisierung", "regelmäßige Wirksamkeitskontrollen", "zusätzliche Personalstellen",
    "eine medienbruchfreie Antragsbearbeitung", "transparente Entscheidungsgrundlagen", "landesweit einheitliche Mindeststandards",
    "eine vorausschauende Instandhaltungsplanung", "verlässliche Finanzierungszusagen",
]
EXTRA = [
    "Die Ergebnisse sind im Anhang tabellarisch zusammengefasst (vgl. § 12 Abs. 3 der Geschäftsordnung).",
    "Rund 37 Prozent der befragten Beschäftigten gaben an, dass die bisherigen Abläufe zu Doppelarbeit führten.",
    "Der Ausschuss bat um einen Zwischenbericht bis zum 30. Juni, spätestens jedoch zur Herbstsitzung.",
    "Die Mehrkosten von voraussichtlich 1,8 Mio. Euro sollen über Landeszuweisungen gedeckt werden.",
    "Kritisch angemerkt wurde, dass die Arzneimittel-Herstellungsbetriebe und Medizinprodukte-Hersteller bislang getrennt geprüft werden.",
    "Als „Leuchtturmprojekt“ gilt die gemeinsame Leitstelle von Feuerwehr, Rettungsdienst und Katastrophenschutz.",
    "Offen ist noch, ob die Online-Terminvergabe auch für Kfz-Zulassungsstellen und Bürgerbüros gelten soll.",
    "Die Verwaltung empfiehlt, die Maßnahme zunächst befristet auf zwei Jahre zu erproben und anschließend zu evaluieren.",
]
TOPICS = [
    "Organisation und Personal", "Haushalt und Finanzen", "Umwelt und Wasserwirtschaft", "Verkehr und Mobilität",
    "Bildung und Schulen", "Gesundheit und Verbraucherschutz", "Bauen und Denkmalpflege", "Sicherheit und Ordnung",
    "Digitalisierung der Verwaltung", "Soziales und Jugend", "Wirtschaft und Arbeit", "Katastrophenschutz",
]
FOOTNOTES = [
    "Vgl. Verwaltungsvorschrift zur Haushaltsführung in der jeweils geltenden Fassung.",
    "Die Zahlen beruhen auf der Stichtagserhebung zum 31. Dezember des Vorjahres und wurden nicht hochgerechnet.",
    "Grundlage ist die Kooperationsvereinbarung zwischen den beteiligten Landkreisen, den kreisfreien Städten und dem "
    "Landesamt, die eine gemeinsame Auswertung der Überwachungsdaten und eine abgestimmte Veröffentlichung vorsieht.",
    "Siehe Sitzungsniederschrift des Ausschusses, Tagesordnungspunkt 4.",
    "Die Abgrenzung folgt der bisherigen Zuständigkeitsverordnung; Änderungen durch die anstehende Funktionalreform sind "
    "noch nicht berücksichtigt und werden nach Inkrafttreten des Gesetzes nachgetragen.",
    "Angaben ohne Umsatzsteuer.",
    "Die Befragung wurde anonym durchgeführt. Teilgenommen haben 412 von 538 Beschäftigten, was einer Rücklaufquote von "
    "rund 77 Prozent entspricht. Freitextantworten wurden zusammengefasst und nach Themenbereichen geordnet; einzelne "
    "Aussagen lassen sich keinen Personen zuordnen.",
    "Vgl. Bericht des Rechnungsprüfungsamts, Abschnitt Beschaffungswesen.",
    "Hierzu liegt ein gesondertes Gutachten vor, das die Wirtschaftlichkeit verschiedener Betreibermodelle vergleicht und "
    "eine Empfehlung für die interkommunale Zusammenarbeit enthält.",
    "Stand der Planungen zum Redaktionsschluss.",
    "Die Mittel sind im Haushaltsplan unter der Produktgruppe Gebäudewirtschaft veranschlagt; überplanmäßige Ausgaben "
    "bedürfen der Zustimmung des Kreisausschusses.",
    "Einzelheiten regelt die Dienstvereinbarung über mobiles Arbeiten.",
    "Die Messwerte stammen aus dem landesweiten Überwachungsnetz. Ausreißer wurden nicht entfernt, aber im Anhang "
    "gekennzeichnet; die Messunsicherheit ist dort ebenfalls angegeben.",
    "Vgl. Antwort der Verwaltung auf die Anfrage der Fraktionen vom Frühjahr.",
]

FONTS = [("Arial", 22), ("Times New Roman", 24), ("Georgia", 21)]  # Größe in halben Punkten


def sentence(rng):
    k = rng.randrange(7)
    if k == 0:
        return f"{rng.choice(ADV)} {rng.choice(VERB)} {rng.choice(SUBJ)} {rng.choice(OBJ)} {rng.choice(GEN)}."
    if k == 1:
        s = rng.choice(SUBJ)
        return f"{s[0].upper()}{s[1:]} {rng.choice(VERB)} {rng.choice(OBJ)} {rng.choice(DAT)}."
    if k == 2:
        a, b = rng.sample(PL, 2)
        return f"Dabei standen {a} und {b} {rng.choice(GEN)} im Mittelpunkt."
    if k == 3:
        return f"Für {rng.choice(ACC)} sind zusätzliche {rng.choice(PL)} vorgesehen, die {rng.choice(DAT)} abgestimmt werden."
    if k == 4:
        return f"Nach Einschätzung {rng.choice(GEN)} lassen sich {rng.choice(PL)} nur durch {rng.choice(ACC)} dauerhaft sichern."
    if k == 5:
        return rng.choice(EXTRA)
    a, b = rng.sample(PL, 2)
    return f"Zugleich wurden {a}, {b} und {rng.choice(PL)} {rng.choice(DAT)} neu geordnet."


def paragraph_text(rng, target):
    out = []
    while sum(len(s) + 1 for s in out) < target:
        out.append(sentence(rng))
    return " ".join(out)


def build():
    rng = random.Random(SEED)
    paras = []
    footnotes = []
    total = 0
    section = 0
    while total < TARGET_CHARS:
        topic = TOPICS[section % len(TOPICS)]
        font, size = FONTS[section % len(FONTS)]
        paras.append({"style": "Heading1", "text": f"{section + 1}. {topic}", "font": font})
        for _ in range(rng.randint(4, 7)):
            p = {"style": "Normal", "font": font, "size": size,
                 "align": "both" if rng.random() < 0.7 else "left",
                 "text": paragraph_text(rng, rng.randint(250, 1600))}
            r = rng.random()
            if r < 0.12:
                p["indentRight"] = 720  # 36 pt
                p["indentLeft"] = 720
            elif r < 0.25:
                p["firstLine"] = 425  # gut 21 pt
            if len(footnotes) < len(FOOTNOTES) and rng.random() < 0.22:
                words = [i for i, ch in enumerate(p["text"]) if ch in ".,"]
                at = words[rng.randrange(len(words))] if words else len(p["text"])
                p["footnoteAt"] = at
                p["footnoteId"] = len(footnotes) + 1
                footnotes.append(FOOTNOTES[len(footnotes)])
            paras.append(p)
            total += len(p["text"])
        section += 1
    return paras, footnotes


def run_xml(text, font, size, extra=""):
    rpr = f'<w:rFonts w:ascii="{font}" w:hAnsi="{font}" w:cs="{font}"/>' if font else ""
    if size:
        rpr += f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/>'
    return f'<w:r><w:rPr>{rpr}{extra}</w:rPr><w:t xml:space="preserve">{escape(text)}</w:t></w:r>'


def para_xml(p):
    ppr = f'<w:pStyle w:val="{p["style"]}"/>'
    if p["style"] == "Normal":
        ppr += f'<w:jc w:val="{p["align"]}"/>'
        ind = []
        if "indentLeft" in p:
            ind.append(f'w:left="{p["indentLeft"]}" w:right="{p["indentRight"]}"')
        if "firstLine" in p:
            ind.append(f'w:firstLine="{p["firstLine"]}"')
        if ind:
            ppr += f'<w:ind {" ".join(ind)}/>'
    font, size = p.get("font"), p.get("size")
    text = p["text"]
    if "footnoteAt" in p:
        at = p["footnoteAt"] + 1
        ref = (f'<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr>'
               f'<w:footnoteReference w:id="{p["footnoteId"]}"/></w:r>')
        runs = run_xml(text[:at], font, size) + ref + run_xml(text[at:], font, size)
    else:
        runs = run_xml(text, font, size)
    return f"<w:p><w:pPr>{ppr}</w:pPr>{runs}</w:p>"


W_NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"')


def document_xml(paras):
    body = "".join(para_xml(p) for p in paras)
    sect = ('<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader"/>'
            '<w:footerReference w:type="default" r:id="rIdFooter"/>'
            '<w:footnotePr><w:numFmt w:val="decimal"/></w:footnotePr>'
            '<w:pgSz w:w="11906" w:h="16838"/>'
            '<w:pgMar w:top="1417" w:right="1417" w:bottom="1134" w:left="1417" w:header="709" w:footer="709" w:gutter="0"/>'
            '</w:sectPr>')
    return f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {W_NS}><w:body>{body}{sect}</w:body></w:document>'


def footnotes_xml(footnotes):
    sep = ('<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>'
           '<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>')
    items = "".join(
        f'<w:footnote w:id="{i + 1}"><w:p><w:pPr><w:pStyle w:val="FootnoteText"/></w:pPr>'
        f'<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r>'
        f'<w:r><w:t xml:space="preserve"> {escape(t)}</w:t></w:r></w:p></w:footnote>'
        for i, t in enumerate(footnotes))
    return f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:footnotes {W_NS}>{sep}{items}</w:footnotes>'


def header_xml(nr):
    return (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {W_NS}><w:p><w:pPr><w:jc w:val="right"/></w:pPr>'
            f'{run_xml(f"Hyphenwise Stufe 0 – Testdokument {nr} (synthetisch, kann gelöscht werden)", "Arial", 18)}</w:p></w:hdr>')


def footer_xml():
    line1 = run_xml("Erfundener Text für die Machbarkeitsprobe, kein echter Inhalt", "Arial", 16)
    page = ('<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>'
            '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>'
            '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>'
            '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r>'
            '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>')
    return (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {W_NS}>'
            f'<w:p><w:pPr><w:jc w:val="center"/></w:pPr>{line1}</w:p>'
            f'<w:p><w:pPr><w:jc w:val="center"/></w:pPr>{run_xml("Seite ", "Arial", 16)}{page}</w:p></w:ftr>')


STYLES = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles {W_NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="de-DE"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
<w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="FootnoteText"><w:name w:val="footnote text"/><w:basedOn w:val="Normal"/>
<w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="FootnoteReference"><w:name w:val="footnote reference"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>
</w:styles>'''

CONTENT_TYPES = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>'''

ROOT_RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>'''

DOC_RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rIdFootnotes" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/>
<Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>'''


def insert_hyphens(paras, path):
    """Setzt Striche an den Dokumentindizes aus set-requests.json ein (Stand vor dem Schreiben)."""
    with open(path, encoding="utf-8") as f:
        wanted = sorted(r["insertText"]["location"]["index"] for r in json.load(f))
    start, done = 1, 0  # der Haupttext eines Google-Dokuments beginnt bei Index 1
    for p in paras:
        text = p["text"]
        at = [i - start for i in wanted if start < i < start + len(text)]
        if at and "footnoteAt" in p:
            raise SystemExit("Strich in einem Absatz mit Fußnote: nicht vorgesehen")
        p["text"] = "".join(("-" if i in at else "") + ch for i, ch in enumerate(text))
        done += len(at)
        start += len(text) + 1 + ("footnoteAt" in p)  # Absatzende und Fußnotenzeichen zählen je einen Index
    if done != len(wanted):
        raise SystemExit(f"nur {done} von {len(wanted)} Strichen zugeordnet")


def main():
    args = argparse.ArgumentParser()
    args.add_argument("out")
    args.add_argument("--nr", type=int, default=2)
    args.add_argument("--schrift3", default="Georgia")
    args.add_argument("--striche")
    a = args.parse_args()
    out = a.out
    os.makedirs(out, exist_ok=True)
    FONTS[2] = (a.schrift3, FONTS[2][1])
    paras, footnotes = build()
    if a.striche:
        insert_hyphens(paras, a.striche)
    path = os.path.join(out, f"testdoc{a.nr}{'-gesetzt' if a.striche else ''}.docx")
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        # Feste Zeitstempel, damit dieselbe Eingabe dieselbe Datei ergibt
        def put(name, data):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 7, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, data)
        put("[Content_Types].xml", CONTENT_TYPES)
        put("_rels/.rels", ROOT_RELS)
        put("word/_rels/document.xml.rels", DOC_RELS)
        put("word/document.xml", document_xml(paras))
        put("word/styles.xml", STYLES)
        put("word/footnotes.xml", footnotes_xml(footnotes))
        put("word/header1.xml", header_xml(a.nr))
        put("word/footer1.xml", footer_xml())
    if not a.striche:
        with open(os.path.join(out, "spec.json"), "w", encoding="utf-8") as f:
            json.dump({"seed": SEED, "paragraphs": paras, "footnotes": footnotes}, f, ensure_ascii=False, indent=1)
    chars = sum(len(p["text"]) for p in paras)
    print(json.dumps({"paragraphs": len(paras), "headings": sum(p["style"] == "Heading1" for p in paras),
                      "footnotes": len(footnotes), "chars": chars, "bytes": os.path.getsize(path)}))


if __name__ == "__main__":
    main()
