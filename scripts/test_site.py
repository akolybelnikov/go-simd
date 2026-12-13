import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
FINALIZER = ROOT / "scripts/finalize-site.py"


def make_export(root: Path):
    pages = {
        "index.html": (
            '<!doctype html><html><head><title>Public preview</title>'
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; '
            'script-src \'self\'; style-src \'self\'; connect-src \'self\'; '
            'base-uri \'none\'; form-action \'none\'"></head><body><footer>Lab</footer></body></html>'
        ),
        "download.html": "<html><head><title>Download</title></head><body><footer>Download</footer></body></html>",
        "browser/index.html": "<html><head><title>Browser</title></head><body><footer>Browser</footer></body></html>",
        "privacy.html": "<html><head><title>Privacy</title></head><body><footer>Privacy</footer></body></html>",
    }
    for name, content in pages.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")


def finalize(root: Path, measurement_id: str | None):
    env = os.environ.copy()
    if measurement_id is None:
        env.pop("SIMDLAB_GA_MEASUREMENT_ID", None)
    else:
        env["SIMDLAB_GA_MEASUREMENT_ID"] = measurement_id
    subprocess.run(
        [sys.executable, str(FINALIZER), "--output", str(root)],
        cwd=ROOT,
        env=env,
        check=True,
        capture_output=True,
        text=True,
    )


class SiteBuildTests(unittest.TestCase):
    def test_assets_and_metadata_are_generated_without_analytics_by_default(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            make_export(output)
            finalize(output, None)

            for name in ("index.html", "download.html", "browser/index.html", "privacy.html"):
                page = (output / name).read_text(encoding="utf-8")
                self.assertIn('property="og:image"', page, name)
                self.assertIn('name="description"', page, name)
                self.assertIn("social-card.png", page, name)
                self.assertNotIn("data-ga-id", page, name)

            card = (output / "assets/social-card.png").read_bytes()
            self.assertEqual(card[:8], b"\x89PNG\r\n\x1a\n")
            self.assertEqual(struct.unpack(">II", card[16:24]), (1200, 630))
            self.assertTrue((output / "assets/favicon.svg").is_file())
            self.assertTrue((output / "assets/favicon-32.png").is_file())
            self.assertTrue((output / "assets/apple-touch-icon.png").is_file())
            self.assertTrue((output / "assets/favicon.ico").is_file())
            self.assertFalse((output / "assets/analytics.js").exists())
            self.assertIn("Sitemap:", (output / "robots.txt").read_text(encoding="utf-8"))
            sitemap = (output / "sitemap.xml").read_text(encoding="utf-8")
            self.assertIn("https://akolybelnikov.github.io/go-simd/browser/", sitemap)
            self.assertIn("https://akolybelnikov.github.io/go-simd/privacy.html", sitemap)

    def test_google_analytics_is_opt_in_and_only_in_static_export(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            make_export(output)
            finalize(output, "G-TEST123")

            for name in ("index.html", "download.html", "browser/index.html", "privacy.html"):
                page = (output / name).read_text(encoding="utf-8")
                self.assertIn('data-ga-id="G-TEST123"', page, name)
                self.assertIn("analytics.css", page, name)
            home = (output / "index.html").read_text(encoding="utf-8")
            self.assertIn("https://www.googletagmanager.com", home)
            self.assertIn("https://www.google-analytics.com", home)
            self.assertTrue((output / "assets/analytics.js").is_file())
            self.assertTrue((output / "assets/analytics.css").is_file())
            analytics = (output / "assets/analytics.js").read_text(encoding="utf-8")
            self.assertIn("Allow analytics", analytics)
            self.assertIn("simdlab-ga-consent", analytics)

    def test_invalid_google_analytics_id_fails_build(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            make_export(output)
            with self.assertRaises(subprocess.CalledProcessError):
                finalize(output, "not-a-ga-id")


if __name__ == "__main__":
    unittest.main()
