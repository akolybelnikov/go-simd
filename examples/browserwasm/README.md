# Browser-local operation runner

Open the [WebAssembly lab](https://akolybelnikov.github.io/go-simd/browser/),
choose any of the **23 operations**, select methods, sizes and **1–50 repeats**,
then Run. No installation or AI account is needed. Native Go measurements
require the native app on the target local/cloud machine; see
[where to run](../../docs/where-to-run.md).

## Experiments

- One operation per experiment; all serial methods are selected by default,
  including the required reference. Parallel addition is an explicit opt-in:
  goroutines run within the single browser worker and establish no native
  multicore scaling.
- Default: 1,048,576 values per input and five repeats per method/size. Choose
  any size from 1 to 4,194,304, or the seven-size sweep (16, 64, 1,024, 16,384,
  262,144, 1,048,576, 4,194,304). Each Run starts a new result collection.
- Repeats are timed measurements; the number of kernel calls within each is
  automatically calibrated toward 50 ms. Calibration grows by four and caps at
  4,194,304 calls, so samples can overshoot the target. Method order rotates.
- Input fixtures and parameters use the shared registry defaults, shown in
  the setup and report. This release adds no arbitrary input upload or manual
  iteration-count control. Links such as `?group=copy64` select an operation
  without starting work.
- Stop terminates/restarts the worker. Hiding the tab also stops measurement.
  Completed observations, including repeats within the interrupted size, remain
  available. Reports distinguish partial/failed/cancelled runs from completion.
- Copy results, Copy for AI, Markdown and JSON downloads retain methods,
  requested/completed counts, ranges and evidence. Selectable text is the
  manual clipboard fallback. Copy/export before starting another experiment.
- **Reopen a browser experiment** reads a downloaded browser v3 JSON file
  locally (up to 8 MiB). It checks operation/fixture/type identities, raw repeats,
  derived summaries, output extents and completion counts before replacing the
  displayed results. Invalid files leave the current results intact. Reopened
  timings retain their recorded host/runtime; opening never starts a benchmark
  or authenticates the file's author or numerical claims.

The Go module runs locally in a Web Worker; the server supplies static assets.
Allocation, input/output hashing, warmup, calibration and progress messages are
outside timing. Timed loops include Go dispatch, validation and kernel work.
Browser scheduling, JIT, timers, background activity, array reuse and thermal
state affect results. No repeat count by itself establishes significance,
native performance, a cache boundary or a bandwidth bottleneck. Zero elapsed
time means below timer precision, with no speedup/ranking for a zero median.

## Typed outputs and execution paths

The runner reuses `internal/catalog`, `internal/catalog/kernels` and
`internal/input` for float32, float64, uint8 and uint64 operations. Packed byte
predicates and fixed-block output arrays retain their actual extents. Exact
contracts are checked against the reference before timing. Reduction results
retain actual scalar bits and fold identities: different rounding orders may
legitimately give different results. Other floating outputs retain fingerprints
and reference comparison facts. Outputs are checked for consistency again
after the final timed repeat; this is fixture checking, not a proof over all inputs.
Arithmetic consistency checks allow unspecified NaN payloads while retaining
actual bits/digests. Exact copies and bit-preserving operations keep strict checks.

Reports record actual type-specific lanes, vector width, SDK emulation,
GOMAXPROCS, FMA path, carryless capability/path, parameters and input fingerprint.
Non-finite scalar values use strings plus bit patterns, and uint64 arrays use
digests; JavaScript number conversion does not lose their bits.

Go 1.27.3's WASM `CarrylessMultiplyOdd` uses the wrong second operand. A
WASM-only implementation selects both operands explicitly and uses SDK
even-lane multiplication for each pair. The path is labeled
`wasm-sdk-even-lanes-workaround/v1`. Exhaustive 8-bit, random full-width,
tail and alias tests cover it in WASM. Native carryless code is unchanged.
WASM carryless arithmetic and fused arithmetic can use software even when
other SIMD operations are active; reports preserve that distinction.

## Sizes and memory

Bytes are derived from the selected type and input/output shapes. At the
4,194,304-value maximum, float32 addition uses 48 MiB of active arrays,
float64 addition 96 MiB, uint8 addition 12 MiB, and reductions/packed predicates
have smaller outputs. Runtime, workspace and retained reports add overhead.
These are active/logical sizes, not measured DRAM traffic or cache capacities.

Builds fail above **6 MiB** of uncompressed WASM. The worker verifies the module
size and SHA-256 against `build.json` before starting. The page records startup
time (download, integrity check and compilation) separately from kernel timings,
and records WebAssembly linear memory reserved at each progress boundary.
The **512 MiB** reserved-memory budget is checked at startup/progress boundaries;
an exceedance stops the worker and keeps completed observations. This is not a
hard cap on total browser-process memory or a claim that every device can run
the largest input. Start smaller on a constrained device.

Startup has a **30-second** deadline; **60 seconds without progress** stops an
experiment. Reload the engine after a failure. Stop and hidden-tab cancellation
retain partial results. Wall-clock deadlines and memory observations are outside
kernel timing. A failed/interrupted experiment is never relabeled complete.

## Build and validate

Contributors can rebuild with the repository's Go toolchain:

```text
python scripts/build-browser-wasm.py
python scripts/test-browser-wasm.py
node --test examples/browserwasm/*.test.mjs
python -m http.server 8081 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8081/browser-wasm/>. Building with
`--output dist/site/browser` integrates the runner with the full Pages export
and its relative navigation links. The approximately 5.5 MB module is served
with the matching Go JavaScript runtime, build manifest and license. Asset revision
4 retains the v3 protocol/evidence identity; stale/mismatched engines produce a
reload error. Resource metadata is an additive optional field in v3 exports.
Serve over HTTPS or localhost so the browser's Web Crypto integrity check is
available.

`browser-wasm-calibrated/v3` and `go-simd.browser-experiment/v3` are separate
from native captures and historical addition-only v1/v2 harnesses. The native
capture importer does not accept browser exports. The supported saved-browser
workflow is the runner's own reader; browser and native observations are not
converted, pooled or ranked together. See the [evidence contract](../../docs/browser-evidence.md).
Historical
[v2 observations](../../docs/browser-tests/2026-12-13/README.md) remain unchanged;
[v3 validation](../../docs/browser-tests/2026-12-14/README.md) records new coverage.

The Pages workflow now gates deployment on isolated **Chrome, Edge and Firefox**
functional checks. It retains browser versions, raw v3 evidence, maximum-size
reserved-memory measurements, screenshots and failure traces as CI artifacts.
The suite covers all operations, repeat boundaries, stop/background cancellation,
restart, saved-file roundtrips and exports. This certifies the tested browser/OS
builds, not every mobile device, thermal state, timer resolution or future version.
Timing variability is retained as observations/ranges, without a significance or
hardware-bottleneck claim. Broader workload controls remain outside this runner.
Browser measurements and optional analytics retain the site's existing
privacy/consent behavior.

CI's background check injects a hidden-state event because Playwright forces
pages active. It verifies real-worker cancellation/retention, not physical tab
activation. The in-app browser also forces visible-page semantics, so physical
OS/tab activation is not certified. The
[qualification contract](../../docs/browser-evidence.md) states that limit.
