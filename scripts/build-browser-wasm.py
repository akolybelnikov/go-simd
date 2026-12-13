"""Build the browser-only addition feasibility experiment into dist/browser-wasm."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=root / "dist/browser-wasm")
output = parser.parse_args().output.resolve()
output.mkdir(parents=True, exist_ok=True)
env = dict(os.environ, GOOS="js", GOARCH="wasm", GOEXPERIMENT="simd", CGO_ENABLED="0")
subprocess.run(["go", "build", "-trimpath", "-o", str(output / "simdlab.wasm"), "./examples/browserwasm"], cwd=root, env=env, check=True)
goroot = Path(subprocess.check_output(["go", "env", "GOROOT"], text=True).strip())
for name in ("index.html", "app.js", "worker.js", "report.mjs", "style.css"):
    shutil.copyfile(root / "examples/browserwasm" / name, output / name)
shutil.copyfile(goroot / "lib/wasm/wasm_exec.js", output / "wasm_exec.js")
shutil.copyfile(goroot / "LICENSE", output / "GO-LICENSE.txt")
print(f"Built browser worker experiment: {output / 'simdlab.wasm'} ({(output / 'simdlab.wasm').stat().st_size} bytes)")
