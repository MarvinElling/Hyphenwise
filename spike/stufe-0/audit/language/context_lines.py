"""Reproducible narrow lines. Select modern evidence before looking at engine output."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
from fontTools.ttLib import TTFont
from targets import FONT
from uk_print import checked, HERE


def order(value):
    return sha256(("HW-context-1/" + value).encode()).digest()


def lines(rows, lang, modern, font):
    cmap = font.getBestCmap()

    def width(s):
        return 11 * sum(font["hmtx"][cmap[ord(c)]][0] for c in s) / font["head"].unitsPerEm

    items = []

    def add(word, group, cue="", at=None):
        label = f"{len(items)+1:04d}"
        if at is None:
            at = len(word) - 3
            while at > 3 and width(label + ". " + cue + word[:at] + "-") > 165.3:
                at -= 1
        for fill in ["_", "."]:
            while width(label + fill + ". " + cue + word[:at] + "-") <= 165.3:
                label += fill
        prefix = label + ". " + cue
        if width(prefix + word[:at] + "-") > 165.3 or width(prefix + word) <= 166:
            raise ValueError("width")
        items.append([word, group, at, prefix])

    # Synthetic forms with no dependency on either engine's answers.
    starts = "Lumera Marivo Valoni Zoleri Nivora Eloni Veranu Corilin Daluni Malora Taroni Elavin Salori Neriva Toluri Falori".split()
    tails = "falden linden nori buren moren dali nevin neris sollen laris talen garten lenza lundin meran voten neron vierin".split()
    words = sorted((a + b for a in starts for b in tails), key=order)
    de = lang == "de"
    n = 120 if de else 40
    cues = (["Autor: ", "Name: ", "Text von ", "Nachname: ", "Liebe ", "Dr. med. "] if de else
            ["Editor: ", "Surname: ", "Dear ", "Photo by ", "Senator ", "Checked by "])
    for after in [False, True]:
        for i, word in enumerate(words[:n]):
            marked = (i % 2 == 0) == after
            add(word, "anchor" if marked else ("later" if after else "earlier"), "Dr. " if marked else "")
        if not after:
            for i, word in enumerate(words[n:n+60]):
                add(word, "credit", cues[i % len(cues)])
            for word in words[n+60:n+100]:
                add(word, "alone")
            for word in [w for w, kind in rows if kind == "control"][100:160]:
                add(word, "control", "der " if de else "and ")
    if not de:
        found = set()
        for word, at, _ in sorted(modern, key=lambda x: order(x[0]+str(x[1]))):
            if word not in found and 3 <= at <= 12 and len(word) <= 16:
                add(word, "modern", at=at)
                found.add(word)
                if len(found) == 100:
                    break
        probes = ("trans-form achieve-ment loud-ness neces-sary excel-lent imper-fect pris-tine "
                  "infor-mation envi-ronment effec-tive effec-tiveness perspec-tive produc-tivity "
                  "prospec-tive inacces-sible respon-sibility con-sultation consul-tations "
                  "attrac-tive respec-tive").split()
        for item in probes * 3:
            add(item.replace("-", ""), "focus", at=item.index("-"))
    # Extra matched lines after the independent review. Same cue in each
    # pair, never reuse the name from an earlier row.
    challenges = ([("Liebe ", "Kolleginnen"), ("Guten Tag ", "Teilnehmerinnen"),
                   ("Korrektur durch ", "Fachpersonal"), ("Studie von ", "Fachverbänden"),
                   ("Übersetzung von ", "Mitarbeitenden"), ("Bericht von ", "Fachgruppen")] if de else
                  [("Dear ", "Applicants"), ("General ", "Requirements"), ("Principal ", "Components"),
                   ("Report by ", "Region"), ("Advice from ", "Experts"), ("Detective ", "Stories")])
    for i, (prefix, common) in enumerate(challenges):
        add(words[n+100+i], "pairedName", prefix)
        add(common, "pairedControl", prefix)
    if len(items) != 412:
        raise ValueError("size")
    return items


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for key in ["sample", "modern", "output"]:
        parser.add_argument(key, type=Path)
    parser.add_argument("--font", type=Path, default="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")
    args = parser.parse_args()
    modern = json.loads(checked(args.modern / "test.json", json.loads(
        (HERE / "uk-modern-lock.json").read_text())["test"]["sha256"]))
    hashes = {"de": "486bf70455fdbe22fb99e777dc8f1ba894f037c9617094a7c06ed83c8e7917d7",
              "en": "0cc99de74bd1e74595859146d0d5d72b49a7b30dbc3c87ff3e247348a2a082ff"}
    with TTFont(args.font) as font:
        if sha256(args.font.read_bytes()).hexdigest() != FONT:
            raise ValueError("font")
        for lang, digest in hashes.items():
            selected = json.loads(checked(args.sample / (lang + ".json"), digest))
            data = (json.dumps(lines(selected, lang, modern, font), ensure_ascii=False, separators=(",", ":"))+"\n").encode()
            with (args.output / (lang + "-rows.json")).open("xb") as f:
                f.write(data)
            print(lang, sha256(data).hexdigest())
