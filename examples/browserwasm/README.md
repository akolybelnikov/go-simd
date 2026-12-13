# Browser-local addition runner

An experimental, addition-only runner, served on [GitHub Pages](https://akolybelnikov.github.io/go-simd/browser/).
The full operation catalog remains available in the native app.

**Visitors do not need to build or install anything:** open the hosted demo
and choose Run. It measures the browser runtime on your current device.
To measure native Go, install the native app on your own computer or target
cloud VM. [Choose where to run: links and examples](../../docs/where-to-run.md).
The build commands below are for contributors rebuilding the demo.

Build with the repository's Go toolchain:

```text
python scripts/build-browser-wasm.py
python -m http.server 8081 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8081/browser-wasm/> in a SIMD-capable browser.
`--output dist/site/browser` builds the same runner into the Pages artifact.
The current module is about 4.7 MB before HTTP compression. The builder copies
the matching Go JavaScript runtime and license; no CDN runtime is required.

## Execution and evidence

The server supplies static HTML, JavaScript and a compiled Go `.wasm` file.
A Web Worker instantiates Go, allocates generated float32 arrays in browser
memory, and calls the real Scalar, SIMDPartial and SIMDTail addition kernels.
The worker keeps the page responsive; Stop terminates it and starts a fresh
engine. Hiding the tab stops an active run to reduce background throttling.
Measurements stay on the browser's machine. No provider credentials or result
uploads are involved. SIMD processes multiple values per vector instruction;
these methods are serial and do not demonstrate multiple CPU cores.

`internal/browserbench` owns the bounded harness and statistics. It checks all
output bits against addition for the generated fixture, warms each method,
calibrates each method toward 50 ms, then retains five repeats per method.
Calibration grows by four, so actual samples can overshoot the target; calls
are capped at 4,194,304 per repeat. Method order rotates between repeats.
Array allocation, fixture validation, calibration, observation of the last
output and the JavaScript message round-trip are outside the reported timings.
Timed calls include Go dispatch, kernel validation and array processing.

The `browser-wasm-calibrated/v2` harness and `go-simd.browser-experiment/v2`
JSON envelope are separate from native measurement captures and the historical
fixed-iteration v1 prototype. JSON keeps raw durations, iteration counts,
per-batch observations, medians/ranges, runtime vector width/emulation, browser
user agent and recording time. It is not accepted by the native capture importer.

Choose **Copy results**, **Copy for AI interpretation**, **Download Markdown**
or **Download JSON**. The report and JSON are also selectable text. If browser
clipboard access fails, the copy action opens and selects the report for manual
Ctrl+C/Command+C. The AI handoff retains regressions and interpretation limits.

## Small versus large

The default is 1,048,576 values per input. The sweep tests 16, 64, 1,024,
16,384, 262,144, 1,048,576 and 4,194,304 values. Custom sizes, including
non-multiples of the vector width, are supported from 1 through 4,194,304.

| Values per input | Each float32 input | Two inputs + output |
| --- | --- | --- |
| 16 | 64 B | 192 B |
| 1,024 | 4 KiB | 12 KiB |
| 262,144 | 1 MiB | 3 MiB |
| 1,048,576 | 4 MiB | 12 MiB |
| 4,194,304 | 16 MiB | 48 MiB |

Tiny arrays can spend more time on call/setup, validation and remainder
handling than arithmetic. Larger arrays can amortize those fixed costs and
give vector instructions more work. For very large addition arrays, moving
data may limit gains. These example sizes are not measured cache boundaries,
and the logical two reads/one write per value is not measured DRAM traffic.
Data type, operation, machine and runtime all affect the comparison. More
values do not guarantee SIMD wins.

The plot shows scalar median divided by each method's median: above 1× means
less time, below 1× more time. The table retains every method and its observed
range. Lines connect tested sizes only; they do not prove an unmeasured
crossover. Browser scheduling, JIT, timer precision, thermal state and repeated
array reuse affect results; five repeats do not establish significance or
native Go performance. The page labels the old 64-value sum sample separately.
Zero duration is labeled below timer precision; a zero median has no speedup
or lowest-median ranking. Raw zero observations are retained.

## Remaining scope

The bounded addition experiment has cancellation, calibration, exports and
browser provenance. Full operation coverage, native-report/import compatibility,
stable browser evidence contracts, memory/download budgets across devices and
Chrome/Edge/Firefox validation remain open. This runner and the larger source
UI defaults are newer than released native `simdlab v0.1.0`.

See [dated browser observations](../../docs/browser-tests/2026-12-13/README.md).
Go documents [experimental SIMD](https://go.dev/blog/simd-experiment);
MDN describes [WASM loading](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Using_the_JavaScript_API)
and [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).
