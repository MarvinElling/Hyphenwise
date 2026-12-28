"""Vergleichsexport mit LibreOffice Writer und einem isolierten temporären Profil."""
import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import time
import uuid
from xml.sax.saxutils import escape

import uno
from com.sun.star.beans import PropertyValue
from com.sun.star.lang import Locale
from com.sun.star.style.ParagraphAdjust import BLOCK


def prop(name, value):
    item = PropertyValue()
    item.Name = name
    item.Value = value
    return item


def register(profile, directory, tags):
    # Nur die Testinstanz sieht die angegebenen Wörterbücher.
    entries = []
    for tag in sorted(tags):
        if tag not in ("de-DE", "en-US", "en-GB"):
            raise ValueError("Unbekannte Sprachvariante")
        dictionary = directory / ("hyph_" + tag.replace("-", "_") + ".dic")
        location = escape(dictionary.resolve(strict=True).as_uri())
        entries.append(f"""
          <item oor:path="/org.openoffice.Office.Linguistic/ServiceManager/Dictionaries">
            <node oor:name="check-{tag}" oor:op="replace">
              <prop oor:name="Locations" oor:type="oor:string-list"><value><it>{location}</it></value></prop>
              <prop oor:name="Format" oor:type="xs:string"><value>DICT_HYPH</value></prop>
              <prop oor:name="Locales" oor:type="oor:string-list"><value><it>{tag}</it></value></prop>
            </node>
          </item>""")
    user = profile / "user"
    user.mkdir()
    (user / "registrymodifications.xcu").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<oor:items xmlns:oor="http://openoffice.org/2001/registry" '
        'xmlns:xs="http://www.w3.org/2001/XMLSchema" '
        'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
        + "".join(entries) + "</oor:items>", encoding="utf-8")


def export(desktop, hyphenator, spec, output):
    locale = Locale(*spec["locale"].split("-"), "")
    if not hyphenator.hasLocale(locale):
        raise RuntimeError("Fehlendes Trennwörterbuch für " + spec["locale"])
    doc = desktop.loadComponentFromURL("private:factory/swriter", "_blank", 0, (prop("Hidden", True),))
    try:
        page = doc.StyleFamilies.getByName("PageStyles").getByName(doc.Text.createTextCursor().PageStyleName)
        page.Width = 21000
        page.Height = 29700
        page.LeftMargin = 2500
        page.RightMargin = page.Width - page.LeftMargin - round(spec["width"] * 2540 / 72)
        page.TopMargin = page.BottomMargin = 2000
        doc.Text.String = "\n".join(spec["text"])
        cursor = doc.Text.createTextCursor()
        cursor.gotoEnd(True)
        cursor.CharHeight = float(spec["size"])
        cursor.CharFontName = "Arial"
        cursor.CharLocale = locale
        cursor.ParaAdjust = BLOCK
        cursor.ParaIsHyphenation = True
        cursor.ParaHyphenationMaxLeadingChars = 3
        cursor.ParaHyphenationMaxTrailingChars = 3
        cursor.ParaHyphenationMaxHyphens = 2
        if not (cursor.ParaIsHyphenation and cursor.ParaHyphenationMaxHyphens == 2 and
                cursor.ParaHyphenationMaxLeadingChars == cursor.ParaHyphenationMaxTrailingChars == 3 and
                cursor.CharLocale.Country == locale.Country and cursor.CharLocale.Language == locale.Language):
            raise RuntimeError("Writer hat die Testeinstellungen nicht übernommen")
        doc.storeToURL(output.as_uri(), (prop("FilterName", "writer_pdf_Export"), prop("Overwrite", False)))
        print(spec["locale"], output.name, round(cursor.CharHeight, 2), "pt")
    finally:
        doc.close(True)


def run(profile, tasks):
    pipe = "pipe,name=typography" + uuid.uuid4().hex + ";urp;"
    proc = subprocess.Popen(["libreoffice", "--headless", "--norestore", "--nofirststartwizard",
                             "--accept=" + pipe, "-env:UserInstallation=" + profile.as_uri()])
    desktop = None
    try:
        ctx = uno.getComponentContext()
        resolver = ctx.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", ctx)
        for _ in range(100):
            try:
                remote = resolver.resolve("uno:" + pipe + "StarOffice.ComponentContext")
                break
            except uno.getClass("com.sun.star.connection.NoConnectException"):
                time.sleep(0.1)
        else:
            raise TimeoutError("Writer nicht erreichbar")
        service = remote.ServiceManager.createInstanceWithContext
        desktop = service("com.sun.star.frame.Desktop", remote)
        hyphenator = service("com.sun.star.linguistic2.LinguServiceManager", remote).getHyphenator()
        for spec, output in tasks:
            export(desktop, hyphenator, spec, output)
    finally:
        if desktop:
            desktop.terminate()
        else:
            proc.terminate()
        proc.wait(timeout=12)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dict", type=Path, help="Ordner mit hyph_de_DE.dic, hyph_en_US.dic, hyph_en_GB.dic")
    parser.add_argument("specs", type=Path, nargs="+", help="JSON-Eingaben aus compare-layout.py")
    args = parser.parse_args()
    tasks = []
    for path in args.specs:
        output = path.absolute().with_suffix(".pdf")
        if output.exists():
            raise FileExistsError(output)
        tasks.append((json.loads(path.read_text(encoding="utf-8")), output))
    with TemporaryDirectory(prefix="hyphenwise-writer-") as directory:
        profile = Path(directory).resolve()
        if args.dict:
            register(profile, args.dict, {s["locale"] for s, _ in tasks})
        run(profile, tasks)
