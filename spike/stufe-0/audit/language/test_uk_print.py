"""Synthetische Fälle für die unabhängige Auswertung, ohne Fremddaten."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import uk_print as uk
import uk_modern as modern
from unittest.mock import patch


class BritishPrintTests(unittest.TestCase):
    def setUp(self):
        self.body = "Testing a longer sen-\ntence, now."
        self.boxes = """<html xmlns="urn:example"><page width="380"><block>
          <line xMin="20" xMax="340" yMin="120" yMax="130">
          <word>longer</word><word>sen-</word></line>
          <line xMin="26" xMax="240" yMin="133" yMax="143">
          <word>tence,</word><word>now.</word></line></block></page></html>"""

    def test_confirm_on_same_page(self):
        self.assertEqual(uk.extract(self.body, self.boxes), {1: {("sen", "tence")}})
        for body in (self.body.replace("sen", "cen"), self.body.replace("\n", ""),
                     self.body.replace("sen-", "sen- "), self.body.replace("\n", "\n\n")):
            self.assertFalse(uk.extract(body, self.boxes)[1])
        with self.assertRaisesRegex(ValueError, "Seitenzahl"):
            uk.extract("\f" + self.body, self.boxes)

    def test_modern_filters_and_disjoint_input(self):
        raw = self.body + " Another sentence appears here."
        def fake_pdf(data, mode):
            return raw if mode == "-raw" else self.boxes.replace("<block>", "<block>\b")
        with patch.object(modern,"poppler",side_effect=fake_pdf):
            args = ([("1", b"pdf")], {"sentence"})
            pages, rows = modern.select(*args, set())
            self.assertEqual(pages, 1)
            self.assertEqual([r[:2] for r in rows], [["sentence", 3]])
            self.assertEqual(modern.select(*args, {"sentence"}), (1, []))
            self.assertEqual(modern.select(args[0], set(), set()), (1, []))

    def test_columns_and_unreliable_geometry(self):
        for boxes in (self.boxes.replace('xMin="26"', 'xMin="260"'),
                      self.boxes.replace('xMax="340"', 'xMax="60"'),
                      self.boxes.replace('yMin="133"', 'yMin="121"'),
                      self.boxes.replace('yMin="133"', 'yMin="154"'),
                      self.boxes.replace('</line>', '</line></block><block>', 1),
                      self.boxes.replace('sen-', 'Sen-')):
            self.assertFalse(uk.extract(self.body, boxes)[1])

    def test_filter_before_scoring(self):
        keys = [("sentence", 3), ("missing", 3), ("rightful", 5), ("covered", 3), ("unknown", 2)]
        seen = {key: {("b", 2), ("a", 1)} for key in keys}
        whole = set(uk.FULL.findall("sentence rightful covered unknown full-time"))
        fixed = {a+b for a, b in uk.FIXED.findall("right-ful")}
        self.assertEqual(uk.filter_pairs(seen, whole, fixed, {"sentence","missing","rightful","covered"},
                                         {"covered"}), {("sentence", 3): [("a", 1), ("b", 2)]})

    def test_each_position_once_and_repetition_in_distinct_documents(self):
        pairs = {("sentence", 3): [("a", 1), ("a", 2)], ("sentence", 4): [("a", 1), ("b", 1)],
                 ("example", 2): [("c", 1)], ("example", 4): [("d", 3)], ("example", 5): [("d", 2)]}
        gb, us = {"sentence": [3, 4], "example": []}, {"sentence": [3], "example": [2]}
        moby = uk.moby_index(b"sen\xa5tence\nex\xa5ample\nexam\xa5ple\n")
        self.assertEqual(moby, {"sentence": (3,)})
        report = uk.score(pairs, gb, us, moby)
        self.assertEqual(report["all"]["pairs"], 5)
        self.assertEqual(report["eligible"], {"pairs": 4, "words": 2, "gbOffered": 2, "usOffered": 2,
                                             "both": 1, "gbOnly": 1, "usOnly": 1, "neither": 1})
        self.assertEqual(report["multipleDocuments"]["pairs"], 1)
        self.assertEqual(report["positionMissingInMoby"]["gbOnly"], 1)
        self.assertEqual(report["unambiguousMoby"]["pairs"], 2)

    def test_modified_input_stops_before_pdf_parsing(self):
        with TemporaryDirectory() as root:
            data = Path(root) / "example.pdf"
            data.write_bytes(b"synthetic mutation")
            with self.assertRaisesRegex(ValueError, "Prüfsumme"):
                uk.collect(data.parent, [{"url": data.name, "sha256": "0"*64}])


if __name__ == "__main__":
    unittest.main()
