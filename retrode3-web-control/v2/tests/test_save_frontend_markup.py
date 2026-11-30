"""The packaged Lighttpd page and legacy PHP page must expose save controls."""
from html.parser import HTMLParser
from pathlib import Path
import unittest


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.setdefault(attrs["id"], []).append((tag, attrs))


class SaveFrontendMarkupTest(unittest.TestCase):
    def test_save_controls_in_both_entrypoints(self):
        web = Path(__file__).resolve().parents[1] / "web"
        for filename in ("index.html", "index.php"):
            with self.subTest(entrypoint=filename):
                markup = Markup()
                markup.feed((web / filename).read_text(encoding="utf-8"))
                for key in ("save-controls", "read-save", "save-hint",
                            "slot-save-result"):
                    self.assertEqual(len(markup.ids.get(key, [])), 1, key)
                tag, attrs = markup.ids["read-save"][0]
                self.assertEqual(tag, "button")
                self.assertIn("disabled", attrs)
                self.assertEqual(attrs.get("data-i18n"), "start_read_save")
                for key in ("save-controls", "slot-save-result"):
                    self.assertIn("hidden", markup.ids[key][0][1])


if __name__ == "__main__":
    unittest.main()
