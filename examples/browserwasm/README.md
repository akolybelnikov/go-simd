# Browser-local WASM feasibility experiment

Build with the repository's Go 1.27.3 toolchain:

```text
python scripts/build-browser-wasm.py
python -m http.server 8081 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8081/browser-wasm/> in a SIMD-capable browser.
The binary and matching `wasm_exec.js` are served as static files. Measurement
runs locally inside a Web Worker; a hosted server would only serve assets.
The app stays responsive while the worker runs. No provider credentials or
measurement uploads are involved.

This is an addition-only feasibility experiment. It reuses the actual Scalar
and SIMDPartial kernels, checks exact output bits for its generated fixture,
and records three fixed-iteration repeats per method plus the runtime's vector
width/emulation state. It has a distinct
`browser-wasm-fixed-iterations/v1` identity and does not produce native evidence
captures. The harness includes function calls and an observation sink.

Browser scheduling, timing resolution, JIT warmup and fixed iteration duration
affect these measurements. They do not establish native Go performance or
parallel CPU-core scaling. The native CLI's loopback server, filesystem and
child-worker process cannot simply be transplanted into browser WASM.

Next gates before integrating with the public lab: cancellation by terminating
the worker, bounded calibration and thermal/background-tab handling, a browser
environment/evidence schema, report/import compatibility, operation coverage,
download/startup budgeting, and Chrome/Edge/Firefox validation. Browser-local
WebAssembly is not advertised as part of released `simdlab v0.1.0`.

Go 1.27 documents wasm SIMD support in the experimental package:
[release notes](https://go.dev/doc/go1.27),
[browser build/runtime setup](https://go.dev/wiki/WebAssembly).
