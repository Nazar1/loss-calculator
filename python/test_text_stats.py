import contextlib
import io
import os
import tempfile
import unittest

import text_stats as ts


class TestAnalyze(unittest.TestCase):
    def test_simple(self):
        s = ts.analyze("Hello world\nHello Python")
        self.assertEqual((s["lines"], s["words"], s["chars"]), (2, 4, 24))
        self.assertEqual(s["top_words"][0], ("hello", 2))

    def test_empty(self):
        s = ts.analyze("")
        self.assertEqual((s["lines"], s["words"], s["chars"]), (0, 0, 0))
        self.assertEqual(s["top_words"], [])

    def test_blank_lines(self):
        s = ts.analyze("a\n\nb\n")
        self.assertEqual((s["lines"], s["non_empty_lines"]), (3, 2))

    def test_no_spaces(self):
        self.assertEqual(ts.analyze("a b  c")["chars_no_spaces"], 3)

    def test_ukrainian_and_case(self):
        s = ts.analyze("Мова мова МОВА дім")
        self.assertEqual(s["top_words"][0], ("мова", 3))

    def test_apostrophe(self):
        self.assertEqual(ts.analyze("п'ять м’яч")["words"], 2)

    def test_punctuation(self):
        self.assertEqual(ts.analyze("Так, ні! Може... так?")["words"], 4)


class TestFiles(unittest.TestCase):
    def test_missing_file(self):
        with contextlib.redirect_stdout(io.StringIO()):
            code = ts.main(["no_such_file.txt"])
        self.assertEqual(code, 1)

    def test_cp1251(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "a.txt")
            with open(p, "w", encoding="cp1251") as f:
                f.write("Привіт світ")
            self.assertEqual(ts.read_file(p), "Привіт світ")

    def test_report_saved(self):
        with tempfile.TemporaryDirectory() as d:
            src, out = os.path.join(d, "a.txt"), os.path.join(d, "r.txt")
            with open(src, "w", encoding="utf-8") as f:
                f.write("один два три")
            with contextlib.redirect_stdout(io.StringIO()):
                code = ts.main([src, "-o", out])
            self.assertEqual(code, 0)
            with open(out, encoding="utf-8") as f:
                self.assertIn("Кількість слів:              3", f.read())


if __name__ == "__main__":
    unittest.main(verbosity=2)
