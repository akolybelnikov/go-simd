"""Export the embedded UI and deterministic sample for static GitHub Pages hosting.

Usage: python scripts/build-site.py --binary bin/simdlab.exe --output dist/site
The temporary local app only reads the catalog and the committed sample capture.
It never starts a benchmark or contacts a model provider.
"""

import argparse
import json
import os
from pathlib import Path
import queue
import subprocess
import tempfile
import threading
import urllib.parse
import urllib.request


WIKI = "https://github.com/akolybelnikov/go-simd/wiki/"


def build(binary: Path, output: Path) -> None:
    root = Path(__file__).resolve().parents[1]
    sample = root / "cmd/simdlab/testdata/sum-cancellation.measurements.json"
    env = {key: value for key, value in os.environ.items()
           if key.upper() != "OPENAI_API_KEY"}
    with tempfile.TemporaryDirectory(prefix="simdlab-site-") as temporary:
        with subprocess.Popen(
            [str(binary), "ui", "-no-open"], cwd=temporary, env=env,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8",
        ) as process:
            addresses = queue.Queue()

            def read_address():
                for line in process.stdout:
                    if line.startswith("http://127.0.0.1:"):
                        addresses.put(line.strip())
                        return
                addresses.put(None)

            threading.Thread(target=read_address, daemon=True).start()
            try:
                address = addresses.get(timeout=20)
                if not address:
                    raise RuntimeError("The local app did not start. Build a native simdlab binary first.")
                parsed = urllib.parse.urlsplit(address)
                origin = f"{parsed.scheme}://{parsed.netloc}"
                opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

                def get(path):
                    with opener.open(origin + path, timeout=15) as response:
                        return response.read().decode("utf-8")

                def post(path, body=b""):
                    request = urllib.request.Request(
                        origin + path, data=body, method="POST",
                        headers={"Origin": origin, "X-Simdlab-Session": parsed.fragment,
                                 "Content-Type": "application/json"},
                    )
                    with opener.open(request, timeout=15) as response:
                        return json.load(response)

                catalog = post("/api/catalog")
                # Export only public catalog facts, never provider configuration or host state.
                catalog = {key: catalog[key] for key in
                           ("operations", "default_repeats", "max_repeats")}
                for operation in catalog["operations"]:
                    operation["guide_url"] = operation["guide_url"].replace("/wiki/", WIKI, 1)
                result = post("/api/open", sample.read_bytes())
                for key in ("chat_ref", "evidence", "report_path"):
                    result.pop(key, None)
                html = get("/").replace("<body>", '<body data-mode="public">')
                html = html.replace("SIMD Lab · Local comparisons", "SIMD Lab · Public preview")
                html = html.replace("SIMD on your machine", "When does SIMD help?")
                html = html.replace(
                    "Explore the available operations, compare two methods, and inspect the individual timings.",
                    "Try the WebAssembly demo without installation, or install SIMD Lab locally or on a cloud VM for native Go measurements.",
                )
                # This guide is tracked in source; the separate GitHub Wiki is not auto-synced.
                html = html.replace('href="/wiki/35-Interpret-results-with-your-assistant"',
                                    'href="https://github.com/akolybelnikov/go-simd/blob/main/docs/wiki/35-Interpret-results-with-your-assistant.md"')
                html = html.replace('href="/wiki/', f'href="{WIKI}')
                html = html.replace("Measurements describe the machine that ran the benchmark.",
                                    "Sample measurements describe the recorded host, not this browser's machine.")
                html = html.replace("<head>", "<head>\n  <meta http-equiv=\"Content-Security-Policy\" "
                                    "content=\"default-src 'none'; script-src 'self'; style-src 'self'; "
                                    "connect-src 'self'; base-uri 'none'; form-action 'none'\">")
                assets = {"index.html": html, "app.js": get("/app.js"), "style.css": get("/style.css"),
                          "catalog.json": json.dumps(catalog, ensure_ascii=False, indent=2),
                          "sample.json": json.dumps(result, ensure_ascii=False, indent=2),
                          "sample.measurements.json": sample.read_text(encoding="utf-8"),
                          ".nojekyll": ""}
                landing = (root / "site/index.html").read_text(encoding="utf-8")
                assets["download.html"] = landing.replace('href="style.css"', 'href="download.css"')
                assets["download.css"] = (root / "site/style.css").read_text(encoding="utf-8")
                assets["privacy.html"] = (root / "site/privacy.html").read_text(encoding="utf-8")
                # Fail closed if a launch credential ever leaks through an exported payload.
                if any(parsed.fragment in text for text in assets.values()):
                    raise RuntimeError("A private session reference was found in the export.")
                output.mkdir(parents=True, exist_ok=True)
                for name, text in assets.items():
                    (output / name).write_text(text, encoding="utf-8")
            finally:
                if process.poll() is None:
                    process.terminate()
                    try:
                        process.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait()
    print(f"Exported public UI, {len(catalog['operations'])} operations and saved sample to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("dist/site"))
    args = parser.parse_args()
    build(args.binary.resolve(strict=True), args.output.resolve())
