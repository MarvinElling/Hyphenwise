"""Vorgemerkte, vom Sprachkern unabhängige Stichprobe für Namen und Wortfugen."""
import argparse
from collections import defaultdict
import csv
import gzip
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile
from fontTools.ttLib import TTFont
from sample import excluded, validate
from targets import LADEC, FONT


def rank(tag, word):
    return sha256(("HW-fugen-1/" + tag + "/" + word.lower()).encode()).digest()


def facts(directory):
    with gzip.open(directory / "de.gz", "rt", encoding="utf-8") as src:
        for line in src:
            if '"hyphenations"' not in line:
                continue
            r = json.loads(line)
            if r.get("lang_code") != "de" or r.get("pos") not in {"noun", "adj", "verb", "name"}:
                continue
            w = r["word"]
            if not re.fullmatch("[A-Za-zÄÖÜäöüß][a-zäöüß]{5,21}", w):
                continue
            notes = " ".join(r.get("etymology_texts", []))
            gloss = " ".join(g for s in r["senses"] for g in s.get("glosses", [])) if r["pos"] == "name" else ""
            yield w, r["pos"], r["hyphenations"], notes if "kompositum" in notes.lower() else "", gloss[:150]


def groups(directory, skip, source):
    de = set((directory / "ngerman").read_text(encoding="utf-8").splitlines())
    lists = [set((directory / name).read_text(encoding="utf-8").splitlines())
             for name in ["american-english-large", "british-english-large"]]
    en = lists[0] & lists[1]
    with ZipFile(directory / "files.zip") as f:
        moby = defaultdict(set)
        for line in f.read("mhyph.txt").splitlines():
            parts = tuple(line.decode("latin1").split("\xa5"))
            moby["".join(parts)].add(parts)

    def valid(w):
        return 6 <= len(w) <= 14 and w.lower() not in skip

    pools = defaultdict(dict)
    for w, pos, variants, notes, gloss in source:
        if not valid(w):
            continue
        if pos == "name" and w.istitle():
            kind = "person" if re.search("Vorname|Familienname|Nachname", gloss) else (
                "place" if re.search(r"\b(?:Stadt|Dorf|Ort|Gemeinde)\b", gloss) else None)
            if kind:
                pools["de-"+kind][w] = None
                if w.isascii() and w in moby:
                    pools["en-"+kind][w] = None
            continue
        if w not in de or len(variants) != 1 or variants[0].get("tags"):
            continue
        parts = variants[0].get("parts", [])
        if "".join(parts) != w or not all(parts):
            continue
        labels = [len("".join(parts[:k])) for k in range(1,len(parts))]
        if notes and pos == "noun":
            # Wortbildungsanalyse und explizite Trennangabe müssen übereinstimmen.
            tokens = {x.lower() for x in re.findall("[A-Za-zÄÖÜäöüß]+", notes)}
            boundaries = [k for k in labels if min(k, len(w)-k) >= 3 and w[k:].lower() in tokens
                          and any(w[:k].lower() == t + link for t in tokens if len(t) >= 3
                                  for link in ("", "s", "es", "n", "en", "e", "er"))]
            if len(boundaries) == 1:
                pools["de-compound"][w] = boundaries[0]
        if not notes and pos in ("noun", "adj", "verb") and any(3 <= p <= len(w)-3 for p in labels):
            pools["de-control"][w] = labels

    data = (directory / "LADECv1-2019.csv").read_bytes()
    if sha256(data).hexdigest() != LADEC:
        raise ValueError("LADEC")
    compounds = set()
    for r in csv.DictReader(data.decode().splitlines()):
        w, a, b = r["stim"], r["c1"], r["c2"]
        compounds.add(w)
        if (not valid(w) or not re.fullmatch("[a-z]+",w) or w != a+b or min(len(a),len(b)) < 3
                or r["nparses"] != "1" or r["correctParse"] != "yes"
                or float(r["ratingcmp"] or 0) < 40 or r["profanity_stim"] != "False"):
            continue
        for lang, flag in [("en-GB","inBLP"), ("en-US","inELP")]:
            if r[flag] == "1":
                pools[lang+"-compound"][w] = len(a)
    for w, variants in moby.items():
        if (not valid(w) or len(variants) != 1 or w not in en or w in compounds or w.title() in moby
                or not re.fullmatch("[a-z]+", w)):
            continue
        parts, = variants
        labels = [len("".join(parts[:k])) for k in range(1, len(parts))]
        if all(parts) and any(3 <= p <= len(w)-3 for p in labels):
            pools["en-control"][w] = labels
    return pools


def select(pools, locale, font):
    lang = locale[:2]
    selected, used = [], set()
    cmap = font.getBestCmap()

    def width(s):
        return 11 * sum(font["hmtx"][cmap[ord(c)]][0] for c in s) / font["head"].unitsPerEm

    for group, n in [("person",200), ("place",200), ("compound",400), ("control",400)]:
        key = (locale if lang=="en" and group=="compound" else lang) + "-" + group
        pool = pools[key]
        options = [w for w in pool if w.lower() not in used]
        if len(options) < n:
            raise ValueError((key, len(options)))
        for j,w in enumerate(sorted(options, key=lambda x: rank(key,x))[:n]):
            used.add(w.lower())
            cue, target = "", len(w)-3
            if group == "compound":
                target = pool[w]
            if j % 2:
                if group == "person":
                    cue = "Dr. "
                if group == "place":
                    cue = "Stadt " if lang == "de" else "city of "
                if group == "control" and lang == "en":
                    w = w.title()
            selected.append([w, group, target, cue, pool[w.lower()] if group == "control" and lang == "en" else pool[w]])
    selected.sort(key=lambda row: rank(locale, row[0]))
    rows = []
    for i, (w, group, at, cue, labels) in enumerate(selected):
        label = f"{i+1:04d}"
        for fill in ["_","."]:
            while width(label + fill + ". " + cue + w[:at] + "-") <= 165.3:
                label += fill
        prefix = label + ". " + cue
        if width(prefix+w[:at]+"-") > 165.3 or width(prefix+w) <= 166:
            raise ValueError("Breite")
        rows.append([w,group,at,prefix,labels])
    if len(used) != 1200:
        raise ValueError("Doppelte Einträge")
    return rows


def generate(directory, previous, dest, fontpath, source):
    validate(directory)
    if sha256(fontpath.read_bytes()).hexdigest() != FONT:
        raise ValueError("Schrift")
    skip = excluded()
    for locale in ("de-DE","en-US","en-GB"):
        for suffix in ("","-targets"):
            skip.update(row[0].lower() for row in json.loads((previous/(locale+suffix+".json")).read_text()))
    pools = groups(directory, skip, source)
    print({k:len(v) for k,v in pools.items()})
    dest.mkdir(exist_ok=True, mode=0o700)
    with TTFont(fontpath) as font:
        for locale in ("de-DE","en-US","en-GB"):
            rows = select(pools,locale,font)
            data = (json.dumps(rows,ensure_ascii=False,separators=(",",":"))+"\n").encode()
            (dest/(locale+".json")).write_bytes(data)
            print(locale,sha256(data).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ["sources","previous","dest"]:
        parser.add_argument(key, type=Path)
    parser.add_argument("--font", type=Path, default="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")
    args = parser.parse_args()
    generate(args.sources,args.previous,args.dest,args.font,facts(args.sources))
