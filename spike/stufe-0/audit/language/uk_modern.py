"""Independent modern UK print probe. Inputs, generated examples and PDF text stay local."""
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import json
import re
from uk_print import HERE, SOURCES, FULL, FIXED, checked, excluded, extract, poppler, filter_pairs


def select(items, vocabulary, skip):
    seen = defaultdict(set)
    full, fixed = set(), set()
    pages = 0
    for name, data in items:
        raw = poppler(data, "-raw")
        # Poppler can emit a literal backspace after a DOI, invalid in XML.
        boxes = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "\ufffd", poppler(data, "-bbox-layout"))
        matches = extract(raw, boxes)
        pages += len(matches)
        full.update(FULL.findall(raw))
        fixed.update((a + b).lower() for a, b in FIXED.findall(raw))
        for page, hits in matches.items():
            for a, b in hits:
                if len(a) >= 2 and len(b) >= 3 and 6 <= len(a+b) <= 24:
                    seen[a+b, len(a)].add((name, page))
    pairs = filter_pairs(seen, full, fixed, vocabulary, skip)
    return pages, [[w, p, loc] for (w, p), loc in pairs.items()]


def prepare(sources, previous, fresh, names, out):
    inputs = json.loads((HERE / "uk-modern-sources.json").read_text())
    old = json.loads((HERE / "uk-print-inputs.json").read_text())
    if (len({doc["doi"] for doc in inputs}) != len(inputs) or
            len({doc["sha256"] for doc in inputs}) != len(inputs) or
            {doc["group"] for doc in inputs} != {"dev", "test"}):
        raise ValueError("Invalid sources")
    skip = excluded()
    for part, directory in (("previous", previous), ("fresh", fresh)):
        for name, digest in old[part].items():
            skip.update(row[0].lower() for row in json.loads(checked(directory / name, digest)))
    en = checked(names / "en.json", "0cc99de74bd1e74595859146d0d5d72b49a7b30dbc3c87ff3e247348a2a082ff")
    skip.update(row[0].lower() for row in json.loads(en))
    vocab = "british-english-large"
    vocabulary = set(checked(sources / vocab, SOURCES[vocab]).decode().splitlines())
    out.mkdir(mode=0o700, exist_ok=False)
    report = {}
    for group in ("dev", "test"):
        docs = [doc for doc in inputs if doc["group"] == group]
        if not docs or any((doc["year"] >= 2025) != (group == "test") for doc in docs):
            raise ValueError("Invalid temporal split")
        def documents():
            for doc in docs:
                key = doc["url"].split("/")[-1]
                if not key.isdecimal():
                    raise ValueError("Invalid input name")
                yield key, checked(sources / key, doc["sha256"])
        pages, pairs = select(documents(), vocabulary, skip)
        words = {w for w, _, _ in pairs}
        skip.update(words)
        payload = (json.dumps(pairs, separators=(",", ":"))+"\n").encode()
        (out / (group+".json")).write_bytes(payload)
        report[group] = dict(documents=len(docs), pages=pages, words=len(words), pairs=len(pairs),
                             sha256=sha256(payload).hexdigest())
    return report


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for key in ["sources", "previous", "fresh", "names", "out"]:
        parser.add_argument(key, type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    res = prepare(args.sources, args.previous, args.fresh, args.names, args.out)
    if args.check and res != json.loads((HERE / "uk-modern-lock.json").read_text()):
        raise ValueError("Extraction changed")
    print(json.dumps(res, indent=2))
