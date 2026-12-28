"""Reproducible, narrow lines for the private Docs name check."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
from fontTools.ttLib import TTFont
from targets import FONT

def lines(rows, lang, font):
    cmap = font.getBestCmap()

    def width(s):
        return 11 * sum(font["hmtx"][cmap[ord(c)]][0] for c in s) / font["head"].unitsPerEm

    items = []
    for group, n, cue in (("surname", 90, ""), ("surname", 90, "A. "), ("given", 30, ""),
                          ("place", 90, ""), ("control", 100, "der " if lang == "de" else "and ")):
        words = [w for w, kind in rows if kind == group][:n]
        if len(words) != n:
            raise ValueError(group)
        for word in words:
            label = f"{len(items)+1:04d}"
            at = len(word) - 3
            while at > 2 and width(label + ". " + cue + word[:at] + "-") > 165.3:
                at -= 1
            for fill in ["_", "."]:
                while width(label + fill + ". " + cue + word[:at] + "-") <= 165.3:
                    label += fill
            prefix = label + ". " + cue
            if width(prefix + word[:at] + "-") > 165.3 or width(prefix + word) <= 166:
                raise ValueError("width")
            items.append([word, "initial" if cue == "A. " else group, at, prefix])
    return items

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--font", type=Path, default="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")
    args = parser.parse_args()
    if sha256(args.font.read_bytes()).hexdigest() != FONT:
        raise ValueError("font")
    with TTFont(args.font) as font:
        for lang in ["de", "en"]:
            selected = json.loads((args.sample / (lang + ".json")).read_text(encoding="utf-8"))
            data = (json.dumps(lines(selected, lang, font), ensure_ascii=False, separators=(",", ":"))+"\n").encode()
            with (args.output / (lang + "-rows.json")).open("xb") as f:
                f.write(data)
            print(lang, sha256(data).hexdigest())
