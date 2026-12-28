"""Unabhängige Stichprobe. Kein Import von Sprachpaketen oder Planer."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import gzip
import json
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
SOURCES = {
    "de.gz": "509e57bd4a92ae2ff7723634bb38d988d3ca86f7d490495b9ffe241aed27a474",
    "files.zip": "fc7e5ddc173e3150eb3f611f2ad91df63845ac9f2d9d1bc86562e57c1463c6f2",
    "ngerman": "4864ca7300aae638c611114092ed566ba232b35e42280fcfb5509c5d121b307d",
    "american-english-large": "7722e490a1575058326569c778fcb8e93b3cf866452c0f54bfd1c22817ad5a90",
    "british-english-large": "02f04d6521570c597c9a23f9c661d298892b325ae052e9c500eb85bcc35da6b5",
}
SEED = "Hyphenwise-independent-v1"
DE = {"nouns": 650, "verbs": 350, "adjectives": 300, "long": 400, "specialist": 400,
      "names": 200, "negative": 100}
EN = {"regional": 1000, "common": 650, "long": 250, "compound": 200, "names": 200,
      "negative": 100}


def validate(directory):
    for name, digest in SOURCES.items():
        h = sha256()
        with (directory / name).open("rb") as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b""):
                h.update(chunk)
        if h.hexdigest() != digest:
            raise ValueError(f"{name} hat sich geändert. Neue Stichprobe separat versionieren.")


def excluded():
    raw = json.loads((ROOT / "data/quality.json").read_text(encoding="utf-8"))
    seen = {word.replace("-", "").lower() for obj in raw.values() if isinstance(obj, dict)
            for block in obj.values() for word in block.split()}
    for filename in ["english.txt", "control-de.txt"]:
        seen.update(re.findall(r"[^\W\d_]+", (ROOT / "fixtures" / filename).read_text(encoding="utf-8").lower()))
    return seen


def rank(label, key):
    return sha256((SEED + "/" + label + "/" + key.lower()).encode()).digest()


def select(groups, quotas, label):
    sample = []
    for group, n in quotas.items():
        candidates = groups[group]
        if len(candidates) < n:
            raise ValueError(f"{label} {group} hat nur {len(candidates)} Kandidaten")
        # Die Auswahl wird vor der Auswertung fixiert. Der fünfte Teil bleibt
        # für einen getrennten Aufruf mit denselben Regeln zurück.
        ordered = sorted(candidates, key=lambda w: rank(label + "/" + group, w))
        for i, word in enumerate(ordered[:n]):
            parts = candidates[word]
            if "".join(parts) != word:
                raise ValueError("Text passt nicht zur Annotation")
            offsets = [sum(map(len, parts[:p])) for p in range(1, len(parts))]
            sample.append([word, offsets, group, "holdout" if i % 5 == 4 else "main"])
    return sample


def save(directory, locale, rows):
    if len({r[0].lower() for r in rows}) != 2400:
        raise ValueError("Doppelte Wörter")
    rows.sort(key=lambda r: rank(locale + "/order", r[0]))
    dest = directory / (locale + ".json")
    data = json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n"
    dest.write_text(data, encoding="utf-8")
    print(locale, sha256(data.encode()).hexdigest(), Counter(r[2] for r in rows), flush=True)


def german(directory, skip):
    words = set((directory / "ngerman").read_text(encoding="utf-8").splitlines())
    valid = re.compile(r"[A-Za-zÄÖÜäöüß][a-zäöüß]{5,21}")
    groups = defaultdict(dict)
    seen, conflict = {}, set()
    with gzip.open(directory / "de.gz", "rt", encoding="utf-8") as src:
        for line in src:
            if '"hyphenations"' not in line:
                continue
            entry = json.loads(line)
            word = entry["word"]
            if entry.get("lang_code") != "de" or not valid.fullmatch(word) or word.lower() in skip:
                continue
            key = word.lower()
            for variant in entry["hyphenations"]:
                parts = variant.get("parts", [])
                if not all(parts) or "".join(parts) != word or variant.get("tags"):
                    conflict.add(key)
                    continue
                if key in seen and seen[key] != parts:
                    conflict.add(key)
                    continue
                if key in seen:
                    continue
                seen[key] = parts
                pos = entry.get("pos")
                if pos == "name":
                    group = "names"
                elif pos not in ("noun", "verb", "adj") or word not in words:
                    continue
                elif len(parts) == 1:
                    group = "negative"
                elif any(sense.get("topics") for sense in entry.get("senses", [])):
                    group = "specialist"
                elif len(word) >= 14:
                    group = "long"
                else:
                    group = {"noun": "nouns", "verb": "verbs", "adj": "adjectives"}[pos]
                groups[group][word] = parts
    return {g: {w: p for w, p in pool.items() if w.lower() not in conflict}
            for g, pool in groups.items()}


def english(directory, skip):
    lexicons = [set((directory / f"{n}-english-large").read_text(encoding="utf-8").splitlines())
                for n in ("american", "british")]
    with ZipFile(directory / "files.zip") as f:
        raw = f.read("mhyph.txt")
    if sha256(raw).hexdigest() != "eeb30474c86b8af3469035ec1a0913e35905325ca885290db9dfed9881e230ac":
        raise ValueError("Moby hat sich geändert")
    entries = defaultdict(set)
    for line in raw.splitlines():
        parts = tuple(line.decode("latin-1").split("\xa5"))
        word = "".join(parts)
        if re.fullmatch(r"[a-zA-Z][a-z]{5,21}", word) and all(parts) and word.lower() not in skip:
            entries[word.lower()].add(parts)
    groups = defaultdict(dict)
    us, gb = lexicons
    for variants in entries.values():
        if len(variants) != 1:
            continue
        parts, = variants
        word = "".join(parts)
        if word in us and word in gb:
            if word[0].isupper():
                group = "names"
            elif len(parts) == 1:
                group = "negative"
            elif len(parts) == 2 and min(map(len, parts)) >= 3 and all(p in us and p in gb for p in parts):
                group = "compound"
            elif len(word) >= 12:
                group = "long"
            else:
                group = "common"
        elif word.islower() and (word in us or word in gb):
            group = "en-US" if word in us else "en-GB"
        else:
            continue
        groups[group][word] = parts
    return groups


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    validate(args.sources)
    skip = excluded()
    args.output.mkdir(parents=True, exist_ok=True)
    pools = english(args.sources, skip)
    for locale in ("en-US", "en-GB"):
        pools["regional"] = pools[locale]
        save(args.output, locale, select(pools, EN, "en"))
    pools = german(args.sources, skip)
    print("de pools", {k: len(v) for k, v in pools.items()})
    save(args.output, "de-DE", select(pools, DE, "de"))


if __name__ == "__main__":
    main()
