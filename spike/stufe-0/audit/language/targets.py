"""Gezielter Zeilenendtest. Alle Positionen werden vor dem Aufruf des Add-ons bestimmt."""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
from fontTools.ttLib import TTFont
from sample import excluded, rank, SOURCES

LADEC = "9cf9d0dfe8cd38f4173b1db10d1209b9670e54a90ad492650cc7fad2f19c0339"
FONT = "4659bc0c58c5028dd488ec928d41d9265db43d9b669fc14ca8b0832daca7b144"


def compounds(directory, seen):
    lexicons = {}
    for locale, name in (("en-US", "american-english-large"), ("en-GB", "british-english-large")):
        data = (directory / name).read_bytes()
        if sha256(data).hexdigest() != SOURCES[name]:
            raise ValueError(name)
        lexicons[locale] = set(data.decode().splitlines())
    data = (directory / "LADECv1-2019.csv").read_bytes()
    if sha256(data).hexdigest() != LADEC:
        raise ValueError("Unerwartete Version von LADEC")
    groups = {"en-US": {}, "en-GB": {}}
    for r in csv.DictReader(data.decode().splitlines()):
        word, first, second = r["stim"], r["c1"], r["c2"]
        if (word in seen or not re.fullmatch("[a-z]+", word) or word != first + second
                or min(len(first), len(second)) < 3 or r["nparses"] != "1" or r["correctParse"] != "yes"
                or not r["ratingcmp"] or float(r["ratingcmp"]) < 50 or r["profanity_stim"] != "False"):
            continue
        for locale, flag in (("en-GB", "inBLP"), ("en-US", "inELP")):
            if word in lexicons[locale] and r[flag] == "1":
                groups[locale][word] = len(first)
    return groups


def positions(directory, source):
    def cases(locale):
        return json.loads((directory / (locale + ".json")).read_text(encoding="utf-8"))

    seen = excluded() | {r[0].lower() for lang in ["en-US", "en-GB"] for r in cases(lang)}
    groups = compounds(source, seen)
    groups["de-DE"] = {}
    for word, offsets, _, _ in cases("de-DE"):
        valid = [i for i in offsets if 3 <= i <= len(word)-3]
        if valid:
            groups["de-DE"][word] = min(valid, key=lambda p: abs(2*p-len(word)))
    return groups


def target_rows(group, font):
    def width(s):
        return 11 * sum(font["hmtx"][cmap[ord(c)]][0] for c in s) / font["head"].unitsPerEm

    cmap = font.getBestCmap()
    rows = []
    for i, word in enumerate(sorted(group, key=lambda w: rank("target", w))[:1200]):
        at = group[word]
        label = f"{i+1:04d}"
        left = word[:at]
        # Füllzeichen haben keine eigenen Trennstellen. Bei 166 pt Satzbreite
        # soll der gewünschte Strich gerade passen, Restreserve 0,7 bis 3,8 pt.
        for fill in ["_", "."]:
            while width(label + fill + " " + left + "-") <= 165.3:
                label += fill
        if width(label + " " + word) <= 166 or width(label + " " + left + "-") > 165.3:
            raise ValueError("Breite nicht darstellbar")
        rows.append([word, at, label])
    if len(rows) != 1200:
        raise ValueError("Zu wenige Referenzen")
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path)
    parser.add_argument("sample", type=Path)
    parser.add_argument("--font", type=Path, default="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")
    args = parser.parse_args()
    if sha256(args.font.read_bytes()).hexdigest() != FONT:
        raise ValueError("Abweichende Schriftmetrik")
    with TTFont(args.font) as font:
        for locale, items in positions(args.sample, args.sources).items():
            rows = target_rows(items, font)
            data = json.dumps(rows, separators=(",", ":"), ensure_ascii=False) + "\n"
            (args.sample / (locale + "-targets.json")).write_text(data, encoding="utf-8")
            print(locale, len(items), sha256(data.encode()).hexdigest())
