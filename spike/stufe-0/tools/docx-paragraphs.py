"""Liest die Absatztexte einer aus Google Docs exportierten DOCX-Datei (Fließtext und Tabellenzellen in
Lesereihenfolge). Aufruf: python3 -I tools/docx-paragraphs.py <datei.docx>  -> JSON auf stdout"""
import json, sys, zipfile
import xml.etree.ElementTree as ET
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
root = ET.fromstring(zipfile.ZipFile(sys.argv[1]).read("word/document.xml"))
out = []
for n, p in enumerate(root.iter(W + "p")):
    text = ""
    for el in p.iter():
        if el.tag == W + "t":
            text += el.text or ""
        elif el.tag == W + "softHyphen":
            text += "\u00AD"
        elif el.tag == W + "tab":
            text += "\t"
        elif el.tag == W + "br":
            text += "\u000b"
        elif el.tag == W + "footnoteReference":
            text += "\uFFFC"
    out.append({"id": "p%d" % n, "text": text})
json.dump(out, sys.stdout, ensure_ascii=False)
