"""Run typed kernel/harness tests in WASM and verify the built worker API."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=root / "dist/browser-wasm")
output = parser.parse_args().output.resolve()
env = dict(os.environ, GOOS="js", GOARCH="wasm", GOEXPERIMENT="simd", CGO_ENABLED="0")
goroot = Path(subprocess.check_output(["go", "env", "GOROOT"], text=True).strip())
runtime = goroot / "lib/wasm/wasm_exec_node.js"
with tempfile.TemporaryDirectory(prefix="simdlab-wasm-tests-") as temporary:
    for package in ("addition", "computation", "reduction", "patterns", "movement", "integer", "catalog/kernels", "browserbench"):
        binary = Path(temporary) / (package.replace("/", "-") + ".test.wasm")
        subprocess.run(["go", "test", "-c", "-o", str(binary), "./internal/" + package], cwd=root, env=env, check=True)
        subprocess.run(["node", str(runtime), str(binary), "-test.timeout=120s"], cwd=root, env=env, check=True)
        if package in ("integer", "browserbench"):
            subprocess.run(["node", str(runtime), str(binary), "-test.timeout=120s"], cwd=root, env=dict(env, GODEBUG="simd=0"), check=True)
subprocess.run(["node", str(root / "scripts/check-browser-wasm.mjs"), str(output)], cwd=root, check=True)
print("WASM kernel, harness, software-path and worker API checks passed.")
