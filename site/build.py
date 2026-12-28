"""Build the static, self-contained product preview. No account or network needed."""
from pathlib import Path
import shutil
import sys

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
JS = ("core", "patterns-de-1996", "patterns-en-us", "patterns-en-gb", "wordnet", "names", "structure", "languages", "analysis")
REPO = "https://github.com/MarvinElling/Hyphenwise"
PAGES = "https://marvinelling.github.io/Hyphenwise/"


def render(page, en):
    def tr(de, us):
        return us if en else de
    def href(p, english=en):
        return p + ("-en" if english else "") + ".html"
    titles = {"index":tr("Silbentrennung für Google Docs","Hyphenation for Google Docs"),
              "privacy":tr("Datenschutz","Privacy"),"terms":tr("Nutzung","Terms of service"),
              "help":tr("Hilfe","Support")}
    def link(p):
        return f'<a href="{href(p)}">{titles[p]}</a>'
    language = tr("de","en")
    description = {
        "index": tr("Trennstellen für Deutsch, US-Englisch und britisches Englisch kostenlos im Browser prüfen. Vorschau auf das quelloffene Add-on für Google Docs.",
                    "Try free German, US and UK English hyphenation in your browser and preview the open-source add-on for Google Docs."),
        "privacy": tr("Wie Hyphenwise eingegebene Wörter und Dokumente verarbeitet und was GitHub Pages beim Besuch der Website speichert.",
                      "How Hyphenwise processes words and documents, and what GitHub Pages logs when you visit this site."),
        "help": tr("Hilfe zur Wortprobe, zum Schutz von Namen und zur Arbeit mit einer privaten Kopie in Google Docs.",
                   "Help with word breaks, name protection and working with a private copy in Google Docs."),
        "terms": tr("Nutzung der kostenlosen Wortprobe und der privaten Testversion des Add-ons Hyphenwise.",
                    "Terms for the free word demo and private tests of the Hyphenwise add-on."),
    }[page]
    def public_url(english):
        return PAGES + ("" if page == "index" and not english else href(page, english))
    header = f"""<!doctype html>
<html lang="{language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>{titles[page]} · Hyphenwise</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{public_url(en)}">
<link rel="alternate" hreflang="de" href="{public_url(False)}">
<link rel="alternate" hreflang="en" href="{public_url(True)}">
<link rel="icon" href="assets/icon-48.png">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header>
<a class="logo" href="{href('index')}"><img src="assets/icon-48.png" width="38" height="38" alt="">Hyphenwise</a>
<nav aria-label="{tr('Navigation','Navigation')}">{link('help')}<a href="{REPO}">GitHub</a>
<a href="{href(page,not en)}" lang="{tr('en','de')}">{tr('English','Deutsch')}</a></nav>
</header><main>"""
    footer = f"""</main>
<footer><span>Hyphenwise · {tr('Kostenlos','Free')} · Open Source</span>
<nav aria-label="{tr('Rechtliches','Policies')}">{link('privacy')}{link('terms')}<a href="notices.txt">{tr('Lizenzen','Licenses')}</a></nav>
</footer></body></html>"""
    if page != "index":
        article = (BASE / href(page)).read_text(encoding="utf-8")
        return header + f'<article><h1>{titles[page]}</h1>{article}</article>' + footer
    examples = tr("Schifffahrt","universities")
    steps = [
      (tr("Private Kopie erstellen","Make a private copy"),
       tr("Wähle das Dokument in Hyphenwise aus. Das Add-on legt eine separate Kopie in deiner Ablage an. Öffne Hyphenwise in dieser Kopie.",
          "Select the document in Hyphenwise. The add-on creates a separate copy in My Drive. Open Hyphenwise in that copy.")),
      (tr("Trennstellen prüfen","Review the plan"),
       tr("Wähle die Sprache und starte die Vorprüfung. Ein Klick in der Wortvorschau schützt den Begriff im ganzen Text. Prüfe danach erneut.",
          "Choose the language and check the document. Click a suggested break to protect that word throughout your text. Check again after changes.")),
      (tr("Geprüftes PDF sichern","Save the verified PDF"),
       tr("Bestätige die Änderungen. Lade das geprüfte PDF herunter oder speichere es privat in Drive. Entferne die Trennungen, bevor du weiterarbeitest.",
          "Confirm the changes. Download the checked PDF or save it privately in Drive. Remove the breaks before editing further."))]
    columns = "".join(f'<section><h3>{i}. {h}</h3><p>{b}</p></section>' for i,(h,b) in enumerate(steps,1))
    options = "".join(f'<option value="{tag}"{" selected" if sel else ""}>{text}</option>'
      for tag,text,sel in [("de-DE",tr("Deutsch","German"),not en),("en-US","English (US)",en),("en-GB","English (UK)",False)])
    body = f"""<div class="intro">
<section>
<p class="eyebrow">{tr("Silbentrennung für Google Docs","Hyphenation for Google Docs")} · Open Source</p>
<h1>{tr("Kleinere Lücken im Blocksatz","Less space between words")}</h1>
<p class="lead">{tr("Hyphenwise findet passende Trennstellen für Deutsch und Englisch und prüft die Zeilenenden im PDF. Dein Original bleibt unverändert.",
"Hyphenwise finds line breaks for German and English, then verifies them in the PDF. Your original stays unchanged.")}</p>
<a class="action" href="#guide">{tr("So funktioniert es","How it works")}</a>
<p class="small">{tr("Die Wortprobe ist kostenlos und ohne Anmeldung nutzbar. Das Add-on wird derzeit privat getestet.",
"The free word demo needs no sign-in. The add-on is currently in private testing.")}</p>
</section>
<div class="try">
<p id="fallback">{tr("Für die lokale Wortprobe JavaScript aktivieren.","Enable JavaScript for the local demo.")}</p>
<form id="demo" hidden autocomplete="off">
<label for="language">{tr("Sprache des Wortes","Language")}</label>
<select id="language">{options}</select>
<label for="word">{tr("Ein Wort ausprobieren","Try a word")}</label>
<input id="word" value="{examples}" maxlength="128" spellcheck="false" autocapitalize="off" autocomplete="off">
<button type="submit">{tr("Trennstellen anzeigen","Show break points")}</button>
<div role="status" aria-live="polite" aria-atomic="true"><span id="marked"></span><p id="note"></p></div>
</form>
<p class="hint">{tr("Diese Wortprobe läuft lokal. Im Dokument entscheiden zusätzlich der Kontext und der freie Platz am Zeilenende.",
"This demo runs locally. In documents, context and the space left on each line also affect the result.")}</p>
</div></div>
<section id="guide" class="guide"><h2>{tr("So funktioniert der Satz in Docs","How it works in Docs")}</h2><div class="steps">{columns}</div></section>
<details><summary>{tr("Welche Dokumente eignen sich?","Which documents are supported?")}</summary><p>{tr(
"Fließtext in einem Dokument mit einem Tab, einer Spalte und Seitenformat. Wähle Deutsch, US-Englisch oder britisches Englisch für das ganze Dokument. Unklare Stellen werden übersprungen. Mehr dazu unter",
"Use body text in a single tab, in Pages mode, with one column. Select German, US or UK English for the entire document. Uncertain passages are skipped. Read more in")} {link('help')}.</p></details>
<details><summary>{tr("Warum eine Kopie?","Why a copy?")}</summary><p>{tr(
"Die Bindestriche bleiben als Zeichen im Text und können die Suche, das Kopieren und das Vorlesen beeinflussen. Hyphenwise eignet sich für die fertige Ausgabe eines Textes. Spätere Änderungen am Original gelangen nicht in die Kopie.",
"The hyphens are real characters and can affect search, copying and screen readers. Use Hyphenwise for final output. Later changes to the original are not synced to the copy.")}</p></details>
<details><summary>{tr("Kann ich mitmachen?","Can I contribute?")}</summary><p>{tr(
"Ja. Die Anwendung ist kostenlos und der eigene Code steht unter der MIT-Lizenz. Für die Sprachdaten gelten die jeweiligen Lizenzen.",
"Yes. The tool is free and the project code is MIT licensed. Language data has separate licenses.")} <a href="{REPO}">{tr("Zum Projekt","Project repository")}</a></p></details>
<script src="words.js"></script><script src="app.js"></script>"""
    return header + body + footer


def build(dest):
    if dest.is_symlink() or (dest.exists() and (not dest.is_dir() or any(dest.iterdir()))):
        raise ValueError("Choose an empty website directory.")
    dest.mkdir(parents=True,exist_ok=True)
    for name in ("style.css","app.js"):
        shutil.copyfile(BASE/name,dest/name)
    (dest/"assets").mkdir()
    for name in ("banner.svg","card-220x140.png","hyphenwise.svg","icon-32.png",
                 "icon-48.png","icon-96.png","icon-128.png"):
        shutil.copyfile(BASE/"assets"/name, dest/"assets"/name)
    for page in ("index","privacy","help","terms"):
        for en in (False,True):
            name=page+("-en" if en else "")+".html"
            (dest/name).write_text(render(page,en)+"\n",encoding="utf-8")
    (dest/"words.js").write_bytes(b"\n".join((ROOT/"spike/stufe-0/src"/(f+".js")).read_bytes() for f in JS))
    (dest/"notices.txt").write_bytes((ROOT/"LICENSE").read_bytes()+b"\n"+(ROOT/"THIRD_PARTY_NOTICES.md").read_bytes())


if __name__=="__main__":
    build(Path(sys.argv[1]))
