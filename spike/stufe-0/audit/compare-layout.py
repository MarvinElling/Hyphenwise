"""Lokaler PDF-Vergleich. Keine Netzwerkaufrufe, keine Dokumenttexte in der Ausgabe."""
import argparse
import hashlib
import json
import math
import re
import statistics
from collections import defaultdict
from pathlib import Path

import pymupdf

WORD_SHA = "e624ace1db0b64a19660781a3733e728c82969d40d5331ad7ff3fb1b54fee545"
BLOCKS = [(0, 6), (0, 7), (1, 4), (1, 5)]
FLAGS = pymupdf.TEXTFLAGS_RAWDICT & ~pymupdf.TEXT_PRESERVE_LIGATURES & ~pymupdf.TEXT_PRESERVE_IMAGES


def reference(file):
    if hashlib.sha256(file.read_bytes()).hexdigest() != WORD_SHA:
        raise ValueError("Für diese Word-Referenz sind keine Absätze festgelegt")
    paragraphs = []
    with pymupdf.open(file) as pdf:
        for page, index in BLOCKS:
            block = pdf[page].get_text("rawdict", flags=FLAGS)["blocks"][index]
            rows = ["".join(c["c"] for s in line["spans"] for c in s["chars"]).rstrip()
                    for line in block["lines"]]
            # In den vier festgelegten Absätzen sind alle 30 Striche am
            # Zeilenende Trennungen. Feste Striche im Text bleiben erhalten.
            paragraphs.append("".join(row[:-1] if row.endswith("-") else row + " "
                                      for row in rows).rstrip())
    if list(map(len, paragraphs)) != [894, 1696, 1830, 1628]:
        raise ValueError("Abweichende Textextraktion der Referenz")
    return dict(width=439.25, size=11.2, locale="de-DE", text=paragraphs)


def rows_of(pdf, size):
    # MuPDF zerlegt Zeilen mit großen Lücken gelegentlich in mehrere Blöcke.
    # Pro Seite die Zeichen auf derselben Grundlinie wieder zusammenführen.
    for index, page in enumerate(pdf):
        rows = defaultdict(list)
        for block in page.get_text("rawdict", flags=FLAGS)["blocks"]:
            for line in block.get("lines", []):
                for span in line["spans"]:
                    if abs(span["size"] - size) > 0.01:
                        continue
                    for c in span["chars"]:
                        if not c["c"].isspace():
                            rows[round(c["origin"][1], 1)].append(c)
        for _, chars in sorted(rows.items()):
            chars.sort(key=lambda c: c["origin"][0])
            visible = "".join(c["c"] for c in chars).replace("\xad", "-").replace("\u2010", "-")
            yield index, visible, chars


def measure(file, spec):
    size = spec["size"]
    gaps, widths, lengths = [], [], []
    longest = marks = short = page_ends = 0
    with pymupdf.open(file) as pdf:
        rows = iter(rows_of(pdf, size))
        producer = pdf.metadata["producer"]
        for number, text in enumerate(spec["text"]):
            # Die Wortgrenzen kommen aus dem Ausgangstext, nicht aus den
            # Abständen, die der PDF-Leser als Leerzeichen interpretiert.
            indices = [i for i, c in enumerate(text) if not c.isspace()]
            source = "".join(text[i] for i in indices)
            pos = run = count = 0
            prev_page = None
            for page, visible, chars in rows:
                if not pos and not source.startswith(visible.removesuffix("-")):
                    continue
                new = not source.startswith(visible, pos) and visible.endswith("-")
                token = visible[:-1] if new else visible
                if not token or not source.startswith(token, pos):
                    raise ValueError(f"{file.name}, Absatz {number+1}, Zeile {count+1} weicht ab")
                if run and prev_page != page:
                    page_ends += 1
                prev_page = page
                end = pos + len(token)
                count += 1
                if end == len(source):
                    if new:
                        raise ValueError("Trennstrich am Absatzende")
                    lengths.append(count)
                    break
                widths.append(chars[-1]["bbox"][2] - chars[0]["origin"][0])
                for i in range(1, len(token)):
                    if indices[pos+i] > indices[pos+i-1] + 1:
                        # Vorschub zwischen zwei Wortkörpern. Die Referenzbreite
                        # für ein Leerzeichen in Arial beträgt 0,278 Geviert.
                        gap = chars[i]["origin"][0] - chars[i-1]["bbox"][2]
                        gaps.append(gap / (size * 0.278))
                if new:
                    at = indices[end]
                    left = re.search(r"[^\W\d_]+$", text[:at])
                    right = re.match(r"[^\W\d_]+", text[at:])
                    if not left or not right:
                        raise ValueError("Unerwartete Trennposition")
                    short += min(len(left[0]), len(right[0])) < 3
                    marks += 1
                    run += 1
                    longest = max(longest, run)
                else:
                    if indices[end] == indices[end-1] + 1 and not token.endswith("-"):
                        raise ValueError("Unmarkierter Umbruch mitten im Wort")
                    run = 0
                pos = end
            else:
                raise ValueError(f"{file.name}, Absatz {number+1} fehlt oder ist unvollständig")
    gaps.sort()
    if not gaps or gaps[0] <= 0:
        raise ValueError("Fehlende oder ungültige Wortabstände")
    return dict(producer=producer, lines=sum(lengths), paragraphs=lengths, hyphens=marks,
                longest=longest, short=short, pageEnds=page_ends, width=round(statistics.median(widths), 2),
                spaces=len(gaps), underThreeQuarters=sum(g < 0.75 for g in gaps),
                overDouble=sum(g > 2 for g in gaps),
                median=round(statistics.median(gaps), 2), p95=round(gaps[math.ceil(0.95*len(gaps))-1], 2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--word", type=Path, help="Festgelegtes Referenz-PDF des BMG")
    source.add_argument("--english", choices=["en-US", "en-GB"])
    source.add_argument("--spec", type=Path, help="Eigener ungetrennter Vergleichstext als JSON")
    parser.add_argument("--save-spec", type=Path, help="Lokale Eingabe für den Writer-Test anlegen")
    parser.add_argument("exports", type=Path, nargs="*")
    args = parser.parse_args()
    if args.word:
        spec = reference(args.word)
        args.exports.insert(0, args.word)
    elif args.english:
        english = Path(__file__).resolve().parents[1] / "fixtures" / "english.txt"
        spec = dict(width=451.27559, size=11, locale=args.english, text=english.read_text().splitlines())
    else:
        spec = json.loads(args.spec.read_text())
    if args.save_spec:
        with args.save_spec.open("x", encoding="utf-8") as out:
            json.dump(spec, out, ensure_ascii=False)
    for file in args.exports:
        print(file.name, json.dumps(measure(file, spec), ensure_ascii=False))


if __name__ == "__main__":
    main()
