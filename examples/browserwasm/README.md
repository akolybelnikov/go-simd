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

## Build and validate

Contributors can rebuild with the repository's Go toolchain:

```text
python scripts/build-browser-wasm.py
python scripts/test-browser-wasm.py
node --test examples/browserwasm/report.test.mjs
python -m http.server 8081 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8081/browser-wasm/>. Building with
`--output dist/site/browser` integrates the runner with the full Pages export
and its relative navigation links. The approximately 5.5 MB module is served
with the matching Go JavaScript runtime and license. Protocol v3 assets use
versioned URLs; stale/mismatched workers produce a reload error.

`browser-wasm-calibrated/v3` and `go-simd.browser-experiment/v3` are separate
from native captures and historical addition-only v1/v2 harnesses. The native
capture importer does not accept browser exports. Historical
[v2 observations](../../docs/browser-tests/2026-12-13/README.md) remain unchanged;
[v3 validation](../../docs/browser-tests/2026-12-14/README.md) records new coverage.

Chrome/Edge/Firefox/device qualification, stable native import compatibility
and broader workload configuration remain separate work. Browser measurements
and optional analytics retain the site's existing privacy/consent behavior.
