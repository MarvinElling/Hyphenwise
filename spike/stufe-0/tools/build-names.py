"""Versionierter, lokaler Namensindex. Keine Kontakte, Personenprofile oder Dokumenttexte."""
import argparse
import csv
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

BASE = Path(__file__).resolve().parents[1]
SOURCES = {
    "cities500.zip": "3c01dff23e1c27a25f31c4ce42d70b82bfbee810d393a019c135532c6a47b57a",
    "cities.zip": "1fc54d0179faf83f29f344ff4ec863e2285c899ea65e7ff4525a84faaeccd070",
    "familynames.gz": "1a7ddf68084cc7ff161ea67c806f9bb018e2a888c779547a3e0df4c57c10d860",
    "givennames.gz": "4cfd6ba8b9aa0149a6729a1c8230fb2f84958133eab775543f0693442acce108",
}
VALID = re.compile("[A-ZÄÖÜ][a-zäöüß]{5,23}")
REGION = {"DE", "AT", "LI", "CH", "LU"}
EN_REGION = {"GB", "IE", "US", "CA", "AU", "NZ"}
# Only use fragments of well-defined place names. Never split arbitrary names on spaces.
TOWN = re.compile(r"(?:(?:Bad|Markt|Ostseebad|Nordseebad|Kurort|Luftkurort) )?"
                  r"([A-ZÄÖÜ][a-zäöüß]{5,23})(?: (?:am|an|im|in|bei|ob|unter|vor|auf) .+| \(.+\))?")
PLACE_END = re.compile(r"(?:bridge|brook|burg|burgh|bury|chester|dale|field|ford|haven|hurst|ington|"
                       r"mouth|borough|shire|sville|town|ville|wick|wood|worth)$")
FAMILY_END = re.compile(
    r"(?:mann|berger|meier|mayer|schmidt|meyer|witz|insky|ski|zky|cki|schke|czyk|"
    r"owicz|stein|steiner|hofer|huber|bauer|bacher|dorfer|dörfer|thaler|heimer|hauser|häuser|"
    r"böck|acker|hardt|brecht|schmitt|schmid|schneider|müller|mueller|hauer|knecht|egger|hagen|"
    r"sohn|sen|son|kins|ovich|evic|escu|opoulos)$")


def town_spellings(row):
    country = row[8]
    if country in REGION:
        for spelling in row[1:3]:
            m = TOWN.fullmatch(spelling)
            if m:
                yield m[1]
        # Local variants such as Meissen / Meißen must agree with the
        # official spelling after transliteration. Avoid unrelated aliases.
        fold = str.maketrans({"ß": "ss", "ä": "ae", "ö": "oe", "ü": "ue"})
        key = row[1].lower().translate(fold)
        for variant in row[3].split(","):
            if VALID.fullmatch(variant) and variant.lower().translate(fold) == key:
                yield variant
    elif country in EN_REGION:
        for spelling in row[1:3]:
            if VALID.fullmatch(spelling) and PLACE_END.search(spelling):
                yield spelling


def build(directory):
    for name, digest in SOURCES.items():
        if sha256((directory/name).read_bytes()).hexdigest() != digest:
            raise ValueError(f"{name} hat sich geändert. Neue Ausgabe getrennt prüfen.")
    with ZipFile(directory/"cities.zip") as z, z.open("cities15000.txt") as f:
        cities = {w for r in csv.reader(io.TextIOWrapper(f, encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE)
                  for w in r[1:3] if VALID.fullmatch(w)}

    with ZipFile(directory/"cities500.zip") as z, z.open("cities500.txt") as f:
        cities.update(w for r in csv.reader(io.TextIOWrapper(f, encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE)
                      for w in town_spellings(r))

    def terms(name):
        with gzip.open(directory/name, "rt", encoding="utf-8") as f:
            return {w for w, _ in csv.reader(f) if VALID.fullmatch(w)}
    family, given = terms("familynames.gz"), terms("givennames.gz")
    # Ein Familienname allein wäre ein schlechtes Signal für deutsche Substantive.
    people = given.copy()
    people.update(w for w in family if FAMILY_END.search(w))
    names = sorted(people | cities)
    output = """// Generated selection of city names from GeoNames (https://www.geonames.org/),
// modified by Hyphenwise under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
// Includes names from Wikidata via https://names.toolforge.org/ (CC0). See THIRD_PARTY_NOTICES.md.
(function(root) {
  "use strict";
  const terms = Object.freeze({given:"%s", other:"%s"});
  if (typeof module === "object" && module.exports) module.exports = terms;
  else root.HyphenwiseNames = terms;
})(typeof globalThis !== "undefined" ? globalThis : this);
""" % (" ".join(sorted(given)), " ".join(w for w in names if w not in given))
    data = output.encode()
    (BASE/"src/names.js").write_bytes(data)
    review = ("\n".join(sorted(family))+"\n").encode()
    (BASE/"data/surnames.txt").write_bytes(review)
    meta = {"inputs": SOURCES, "sha256": sha256(data).hexdigest(),
            "review": {"forms": len(family), "bytes": len(review), "sha256": sha256(review).hexdigest()},
            "places": len(cities), "people": len(people), "given": len(given), "total": len(names)}
    (BASE/"data/names.lock.json").write_text(json.dumps(meta, indent=2)+"\n", encoding="utf-8")
    print(meta["places"], meta["people"], meta["total"], len(data))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path)
    build(parser.parse_args().sources)
