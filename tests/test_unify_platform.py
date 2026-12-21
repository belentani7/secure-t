"""Regression tests for the final Pages artifact, not a mock of the router."""
import importlib.util
import tempfile
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "unify_platform", Path(__file__).resolve().parents[1] / "scripts/unify_platform.py"
)
platform = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(platform)


class PublicationRoutes(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        platform.write(self.root / "index.html",
                       '<!doctype html><div id="root"></div><script src="/secure-t/assets/main.js"></script><script src="./terminal.js"></script>')
        platform.write(self.root / "assets/main.js", "void 0;")
        platform.write(self.root / "terminal.js", "void 0;")
        platform.write(self.root / "campus/full/index.html", '<a href="../../campus/">Campus</a>')

    def tearDown(self):
        self.tmp.cleanup()

    def test_every_route_has_real_entry_and_existing_campus_is_preserved(self):
        before = (self.root / "campus/full/index.html").read_bytes()
        self.assertEqual(platform.materialize_routes(self.root), len(platform.ROUTES))
        self.assertEqual(platform.materialize_routes(self.root), len(platform.ROUTES))
        self.assertEqual((self.root / "campus/full/index.html").read_bytes(), before)
        for route in platform.ROUTES:
            entry = (self.root / route / "index.html").read_text()
            self.assertIn('src="../terminal.js"', entry)
            self.assertIn('src="/secure-t/assets/main.js"', entry)
        self.assertGreater(platform.verify(self.root, platform.SITE), 0)

    def test_missing_route_is_not_silently_accepted(self):
        platform.materialize_routes(self.root)
        (self.root / "campus/index.html").unlink()
        with self.assertRaisesRegex(RuntimeError, "broken links"):
            platform.verify(self.root, platform.SITE)

    def test_conflict_does_not_overwrite_authored_page(self):
        authored = self.root / "campus/index.html"
        platform.write(authored, "authored content")
        with self.assertRaisesRegex(ValueError, "conflicts"):
            platform.materialize_routes(self.root)
        self.assertEqual(authored.read_text(), "authored content")

    def test_local_prefix_and_query(self):
        context = platform.SITE + "/explorar/index.html"
        self.assertEqual(platform.local_path("../campus/?q=a#b", context, platform.SITE), "campus/")
        self.assertEqual(platform.local_path("../", context, platform.SITE), "")
        with self.assertRaises(ValueError):
            platform.local_path("../../outside", context, platform.SITE)


if __name__ == "__main__":
    unittest.main()
