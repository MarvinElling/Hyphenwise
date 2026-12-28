"""Abdeckung historischer britischer Zeilenumbrüche. Nur lokale, geprüfte Eingaben."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile
import json
import re
import subprocess

from sample import excluded, SOURCES, ROOT

HERE = Path(__file__).resolve().parent
DASHES = r"\-‐­"
FULL = re.compile(rf"(?<![\w{DASHES}’'])[a-z]{{6,}}(?![\w{DASHES}’'])")
FIXED = re.compile(rf"\b([a-z]+)[{DASHES}]([a-z]+)\b", re.IGNORECASE | re.ASCII)
WRAP = re.compile(rf"(?<![\w{DASHES}’'])([a-z]{{2,}})[{DASHES}]\n([a-z]{{2,}})(?![\w{DASHES}’'])")
PREFIX = re.compile(rf"([a-z]{{2,}})[{DASHES}]")
SUFFIX = re.compile(r"([a-z]{2,})[.,;:!?)]*")


def checked(path, expected):
    data = path.read_bytes()
    if sha256(data).hexdigest() != expected:
        raise ValueError(f"{path.name} stimmt nicht mit der Prüfsumme überein")
    return data


def lines(page):
    """Zwei benachbarte Zeilen innerhalb desselben Textblocks und derselben Seite."""
    width = float(page.get("width"))
    for block in page.iterfind(".//{*}block"):
        text = block.findall("{*}line")
        for a, b in zip(text, text[1:]):
            left, right = a.findall("{*}word"), b.findall("{*}word")
            if len(left) < 2 or not right:
                continue
            start = PREFIX.fullmatch(left[-1].text or "")
            end = SUFFIX.fullmatch(right[0].text or "")
            if not (start and end):
                continue
            x, y = float(a.get("xMin")), float(a.get("yMin"))
            height = float(a.get("yMax")) - y
            step = float(b.get("yMin")) - y
            if (height > 0 and 0.55 * height <= step <= 2 * height
                    and abs(float(b.get("xMin")) - x) <= 0.12 * width
                    and float(a.get("xMax")) - x >= 0.35 * width):
                yield start.group(1), end.group(1)


def extract(raw, boxes):
    text = raw.split("\f")
    if text[-1] == "":
        text.pop()
    pages = ElementTree.fromstring(boxes).findall(".//{*}page")
    if not pages or len(text) != len(pages):
        raise ValueError("Seitenzahl")
    matches = {}
    for number, (body, page) in enumerate(zip(text, pages), 1):
        # Nur identische Umbrüche mit zwei Ausleseverfahren auf derselben Seite.
        matches[number] = set(WRAP.findall(body)) & set(lines(page))
    return matches


def poppler(data, mode):
    run = subprocess.run(["pdftotext", mode, "-enc", "UTF-8", "-", "-"],
                         input=data, capture_output=True, timeout=90, check=True)
    return run.stdout.decode("utf-8").replace("\r\n", "\n")


def collect(directory, sources):
    full, fixed = set(), set()
    seen = defaultdict(set)
    pages = 0
    for doc in sources:
        name = doc["url"].split("/")[-1]
        data = checked(directory / name, doc["sha256"])
        raw = poppler(data, "-raw")
        full.update(FULL.findall(raw))
        fixed.update((a + b).lower() for a, b in FIXED.findall(raw))
        page_hits = extract(raw, poppler(data, "-bbox-layout"))
        pages += len(page_hits)
        for page, hits in page_hits.items():
            for a, b in hits:
                seen[a + b, len(a)].add((name, page))
    return pages, full, fixed, seen


def filter_pairs(seen, full, fixed, vocabulary, skip):
    return {key: sorted(locations) for key, locations in sorted(seen.items())
            if key[0] in full and key[0] in vocabulary and key[0] not in fixed and key[0] not in skip}


def sample(args):
    inputs = json.loads((HERE / "uk-print-inputs.json").read_text(encoding="utf-8"))
    skip = excluded()
    for part in ("previous", "fresh"):
        for name, digest in inputs[part].items():
            skip.update(row[0].lower() for row in json.loads(checked(getattr(args, part) / name, digest)))
    vocab = "british-english-large"
    vocabulary = set(checked(args.sources / vocab, SOURCES[vocab]).decode("utf-8").splitlines())
    pages, full, fixed, seen = collect(args.pdf, inputs["pdfs"])
    pairs = filter_pairs(seen, full, fixed, vocabulary, skip)
    result = {"documents": len(inputs["pdfs"]), "pages": pages, "observed": len(seen),
              "pairs": len(pairs), "words": len({w for w, _ in pairs}),
              "sha256": sha256(json.dumps(list(pairs.items())).encode()).hexdigest()}
    return result, pairs


def moby_index(raw):
    choices = defaultdict(set)
    for line in raw.splitlines():
        pieces = line.decode("latin1").split("\xa5")
        if all(re.fullmatch("[a-z]+", part) for part in pieces):
            choices["".join(pieces)].add(tuple(sum(map(len, pieces[:i])) for i in range(1, len(pieces))))
    return {word: positions.pop() for word, positions in choices.items() if len(positions) == 1}


def proposals(words):
    # Derselbe öffentliche Einstieg wie bei der lokalen Wortprobe.
    run = subprocess.run(["node", "-e", """
const {analyseWord} = require("./src/analysis.js");
const words = JSON.parse(require("node:fs").readFileSync(0,"utf8"));
const offers = locale => Object.fromEntries(words.map(w=>[w,analyseWord(w,locale).breaks]));
process.stdout.write(JSON.stringify([offers("en-GB"),offers("en-US")]));
"""], input=json.dumps(words), text=True, capture_output=True, check=True, timeout=60, cwd=ROOT)
    return json.loads(run.stdout)


def compare(pairs, gb, us):
    counts = Counter()
    for word, pos in pairs:
        a, b = pos in gb[word], pos in us[word]
        counts["both" if a and b else "gbOnly" if a else "usOnly" if b else "neither"] += 1
    words = {w for w, _ in pairs}
    return {"pairs": len(pairs), "words": len(words),
            "gbOffered": sum(len(gb[w]) for w in words), "usOffered": sum(len(us[w]) for w in words),
            **{key: counts[key] for key in ("both", "gbOnly", "usOnly", "neither")}}


def score(pairs, gb, us, moby):
    eligible = {k: v for k, v in pairs.items() if k[1] >= 2 and len(k[0]) - k[1] >= 3}
    repeated = [k for k, hits in eligible.items() if len({src for src, _ in hits}) >= 2]
    known = [(w, p) for w, p in eligible if w in moby]
    absent = [(w, p) for w, p in known if p not in moby[w]]
    return {"all": compare(pairs, gb, us), "eligible": compare(eligible, gb, us),
            "multipleDocuments": compare(repeated, gb, us), "unambiguousMoby": compare(known, gb, us),
            "positionMissingInMoby": compare(absent, gb, us)}


def main():
    parser = ArgumentParser(description=__doc__)
    for key in ("pdf", "sources", "previous", "fresh"):
        parser.add_argument(key, type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    res, pairs = sample(args)
    if res["sha256"] != "a2ddff76286a1345848d8f67c1dc83c464c9fd2b43af918536271b2424c5286a":
        raise ValueError("Abweichende Trennstellen oder Fundorte")
    with ZipFile(BytesIO(checked(args.sources / "files.zip", SOURCES["files.zip"]))) as archive:
        moby = moby_index(archive.read("mhyph.txt"))
    gb, us = proposals(sorted({w for w, _ in pairs}))
    res["results"] = score(pairs, gb, us, moby)
    if args.check and res != json.loads((HERE / "uk-print-results.json").read_text(encoding="utf-8")):
        raise ValueError("Abweichende Auswertung")
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
