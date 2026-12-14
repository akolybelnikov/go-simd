"""Add generated social metadata, public analytics consent, and crawler files."""

import argparse
import html
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://akolybelnikov.github.io/go-simd/"
GA_ID_PATTERN = re.compile(r"G-[A-Z0-9]+\Z")
PAGES = {
    "index.html": (
        "SIMD Lab · Go SIMD exploration",
        "Explore Go SIMD operations, inspect saved benchmark results, and try the browser WebAssembly demo.",
    ),
    "download.html": (
        "SIMD Lab · Native Go benchmarks",
        "Download SIMD Lab to measure native Go operations on your own computer or target cloud machine.",
    ),
    "browser/index.html": (
        "SIMD Lab · Browser WebAssembly demo",
        "Compare 23 Go operations in your browser with configurable methods, array sizes and repeats using WebAssembly.",
    ),
    "privacy.html": (
        "Privacy · SIMD Lab",
        "Learn how SIMD Lab handles browser measurements and optional Google Analytics.",
    ),
}


def page_url(path: str) -> str:
    return BASE_URL + path.removesuffix("index.html")


def metadata(title: str, description: str, url: str, asset_prefix: str, ga_id: str) -> str:
    image = BASE_URL + "assets/social-card.png"
    tags = [
        f'<meta name="description" content="{html.escape(description, quote=True)}">',
        '<meta name="robots" content="index,follow">',
        f'<link rel="canonical" href="{html.escape(url, quote=True)}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="SIMD Lab">',
        f'<meta property="og:title" content="{html.escape(title, quote=True)}">',
        f'<meta property="og:description" content="{html.escape(description, quote=True)}">',
        f'<meta property="og:url" content="{html.escape(url, quote=True)}">',
        f'<meta property="og:image" content="{image}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="SIMD Lab, a Go performance exploration tool">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{html.escape(title, quote=True)}">',
        f'<meta name="twitter:description" content="{html.escape(description, quote=True)}">',
        f'<meta name="twitter:image" content="{image}">',
        f'<link rel="icon" href="{asset_prefix}favicon.svg" type="image/svg+xml">',
        f'<link rel="icon" href="{asset_prefix}favicon-32.png" type="image/png" sizes="32x32">',
        f'<link rel="shortcut icon" href="{asset_prefix}favicon.ico">',
        f'<link rel="apple-touch-icon" href="{asset_prefix}apple-touch-icon.png">',
    ]
    if ga_id:
        tags.extend([
            f'<link rel="stylesheet" href="{asset_prefix}analytics.css">',
            f'<script src="{asset_prefix}analytics.js" data-ga-id="{ga_id}" defer></script>',
        ])
    block = "\n  ".join(tags)
    return f"\n  <!-- SIMD Lab generated metadata:start -->\n  {block}\n  <!-- SIMD Lab generated metadata:end -->"


def update_csp(document: str) -> str:
    match = re.search(
        r'<meta\s+http-equiv=["\']Content-Security-Policy["\']\s+content="([^"]*)"\s*/?>',
        document,
        re.IGNORECASE,
    )
    if not match:
        raise ValueError("the exported homepage is missing its Content-Security-Policy meta tag")
    policy = match.group(1)
    policy = policy.replace(
        "script-src 'self'",
        "script-src 'self' https://www.googletagmanager.com",
    )
    policy = policy.replace(
        "connect-src 'self'",
        "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com",
    )
    policy = policy.replace(
        "base-uri 'none'",
        "img-src 'self' https://www.google-analytics.com; base-uri 'none'",
    )
    return document[:match.start(1)] + policy + document[match.end(1):]


def finalize_page(output: Path, relative_path: str, title: str, description: str, ga_id: str) -> None:
    path = output / relative_path
    document = path.read_text(encoding="utf-8")
    document = re.sub(
        r"\s*<!-- SIMD Lab generated metadata:start -->.*?<!-- SIMD Lab generated metadata:end -->",
        "",
        document,
        flags=re.DOTALL,
    )
    document = re.sub(r"<title>.*?</title>", f"<title>{html.escape(title)}</title>", document, count=1, flags=re.DOTALL)
    document = re.sub(
        r'<meta\b[^>]*(?:name|property)=["\'](?:description|robots|og:[^"\']+|twitter:[^"\']+)["\'][^>]*>',
        "",
        document,
        flags=re.IGNORECASE,
    )
    document = re.sub(
        r'<link\b[^>]*rel=["\'](?:canonical|icon|shortcut icon|apple-touch-icon)["\'][^>]*>',
        "",
        document,
        flags=re.IGNORECASE,
    )
    if ga_id and relative_path == "index.html":
        document = update_csp(document)
    if relative_path == "browser/index.html":
        asset_prefix = "../assets/"
        privacy_link = "../privacy.html"
    else:
        asset_prefix = "assets/"
        privacy_link = "privacy.html"
    block = metadata(title, description, page_url(relative_path), asset_prefix, ga_id)
    if "</head>" not in document:
        raise ValueError(f"{relative_path} has no closing head tag")
    document = document.replace("</head>", block + "\n</head>", 1)
    if relative_path != "privacy.html" and "</footer>" in document:
        document = document.replace(
            "</footer>",
            f'<a class="site-privacy-link" href="{privacy_link}">Privacy</a></footer>',
            1,
        )
    path.write_text(document, encoding="utf-8")


def finalize(output: Path, ga_id: str):
    if ga_id and not GA_ID_PATTERN.fullmatch(ga_id):
        raise ValueError("SIMDLAB_GA_MEASUREMENT_ID must be a public GA4 ID like G-ABC123")
    subprocess.run(
        [sys.executable, str(ROOT / "scripts/generate-site-assets.py"), "--output", str(output / "assets")],
        cwd=ROOT,
        check=True,
    )
    if ga_id:
        shutil.copyfile(ROOT / "site/analytics.js", output / "assets/analytics.js")
        shutil.copyfile(ROOT / "site/analytics.css", output / "assets/analytics.css")
    for relative_path, (title, description) in PAGES.items():
        finalize_page(output, relative_path, title, description, ga_id)

    (output / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nSitemap: {BASE_URL}sitemap.xml\n",
        encoding="utf-8",
    )
    sitemap_urls = "\n".join(f"  <url><loc>{page_url(path)}</loc></url>" for path in PAGES)
    (output / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{sitemap_urls}\n"
        "</urlset>\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("dist/site"))
    args = parser.parse_args()
    try:
        finalize(args.output.resolve(), os.environ.get("SIMDLAB_GA_MEASUREMENT_ID", "").strip())
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
