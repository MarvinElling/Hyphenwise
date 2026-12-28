"""Separate name and ordinary-word probes. Only the local reference inputs are read."""
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import gzip
import json
import re
from sample import excluded, validate

BASE = Path(__file__).parent
QUOTA = {"de": {"surname": 600, "given": 300, "place": 600, "control": 1500},
         "en": {"surname": 90, "given": 110, "place": 500, "control": 800}}


def previous_words(previous, fresh):
    locks = json.loads((BASE / "uk-print-inputs.json").read_text(encoding="utf-8"))
    seen = excluded()
    for part, folder in (("previous", previous), ("fresh", fresh)):
        for name, digest in locks[part].items():
            data = (folder / name).read_bytes()
            if sha256(data).hexdigest() != digest:
                raise ValueError(name)
            seen.update(row[0].lower() for row in json.loads(data))
    return seen


def records(directory, seen):
    with gzip.open(directory / "de.gz", "rt", encoding="utf-8") as src:
        for line in src:
            if '"lang_code": "de"' not in line or '"hyphenations"' not in line:
                continue
            r = json.loads(line)
            word = r.get("word", "")
            if (r.get("lang_code") != "de" or not re.fullmatch("[A-ZÄÖÜ][a-zäöüß]{5,19}", word)
                    or word.lower() in seen):
                continue
            if r.get("pos") == "noun":
                yield word, "noun"
            elif r.get("pos") == "name":
                gloss = " ".join(s for v in r.get("senses", []) for s in v.get("glosses", []))
                kind = ("surname" if re.search("Familienname|Nachname", gloss) else
                        "given" if "Vorname" in gloss else
                        "place" if re.search("Stadt|Dorf|Ort|Gemeinde", gloss) else "other")
                yield word, kind


def select(directory, seen, facts):
    pool = defaultdict(set)
    for word, kind in facts:
        pool[word].add(kind)
    with ZipFile(directory / "files.zip") as f:
        moby = {line.decode("latin1").replace("\xa5", "") for line in f.read("mhyph.txt").splitlines()}
    def words(name):
        return set((directory / name).read_text(encoding="utf-8").splitlines())
    common = words("american-english-large") & words("british-english-large")
    ordinary = {w.capitalize() for w in common & moby if re.fullmatch("[a-z]{6,20}", w)
                and w not in seen and w.capitalize() not in moby}
    for lang, quotas in QUOTA.items():
        rows = []
        groups = defaultdict(list)
        for word, kinds in pool.items():
            if len(kinds) != 1:
                continue
            kind, = kinds
            if kind == "noun":
                if lang == "de":
                    groups["control"].append(word)
            elif kind in quotas and (lang == "de" or (word in moby and word.isascii())):
                groups[kind].append(word)
        if lang == "en":
            groups["control"] = ordinary
        for kind, n in quotas.items():
            def rank(word):
                return sha256(("HW-proper-v1/" + lang + "/" + kind + "/" + word).encode()).digest()
            if len(groups[kind]) < n:
                raise ValueError(f"{lang}/{kind} only {len(groups[kind])}")
            rows.extend([w, kind] for w in sorted(groups[kind], key=rank)[:n])
        if len(set(w.lower() for w, kind in rows)) != len(rows):
            raise ValueError("Duplicate word")
        yield lang, rows


def save(out, selection):
    contents = dict(selection)
    out.mkdir(mode=0o700, exist_ok=False)
    for lang, rows in contents.items():
        data = (json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        (out / (lang + ".json")).write_bytes(data)
        print(lang, len(rows), sha256(data).hexdigest())


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for key in ["sources", "previous", "fresh", "output"]:
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    validate(args.sources)
    skip = previous_words(args.previous, args.fresh)
    save(args.output, select(args.sources, skip, records(args.sources, skip)))
