# Browser catalog v3 validation — 14 December 2026

This delivery expands the addition prototype to all 23 registered operations,
with 58 available methods, serial defaults, optional parallel addition and
1–50 repeats per method/size. Browser evidence has the distinct
`browser-wasm-calibrated/v3` harness and `go-simd.browser-experiment/v3` envelope.
The original native/static sum sample and historical v2 records are unchanged.

## Numerical and protocol checks

The pure addition, computation, reduction, pattern, movement, integer, typed
binding and browser-harness test packages compile and execute as WASM in Node.
The integer and browser-harness suites also pass with `GODEBUG=simd=0`.
The built module API checks catalog coverage (23 operations /58 methods),
strict JSON/typed request validation, output retention and progress snapshots.
Native Go tests and vet also pass. These checks are in the Pages workflow via
`scripts/test-browser-wasm.py`.

Go 1.27.3's WASM SDK odd-lane carryless multiply copies x's odd operand into
y, producing incorrect products when those operands differ. The newly expanded
fixture checks detected this. The WASM-only kernel uses SDK even products for
both operand pairs, labeled `wasm-sdk-even-lanes-workaround/v1`. Exhaustive
8-bit, random 64-bit, length/tail and alias tests pass. Native kernel code is
unchanged. Fused operations use the existing capability-gated software path
when the SDK does not implement the required rounding contract.

## Actual browser checks

The in-app Chromium browser completed every operation at 17 values/input and
one repeat, producing 57 observations across all default serial methods.
[Retained smoke evidence](catalog-smoke.json) includes raw elapsed durations,
iterations, medians/ranges, typed output evidence, fixture/arithmetic identities
and actual lane counts. All final output consistency checks passed. The record
is a compact projection of the UI's v3 exports, using a separate validation schema.

| Check | Observed outcome |
| --- | --- |
| Runtime | Go 1.27.3 with SIMD, js/wasm, 128-bit vectors, SDK emulation false, GOMAXPROCS 1 |
| Typed lanes | float32: 4; float64: 2; uint8: 16; uint64: 2 |
| Repeat setting 50 | Uint8 saturation completed 50 repeats for each method: 100 retained observations |
| Invalid repeat setting | 51 rejected before measurement with a 1–50 validation message |
| Cancellation/restart | An addition run requested 150 observations; Stop retained two and marked the export cancelled; subsequent runs succeeded |
| Parallel opt-in | Addition completed all four methods with the optional goroutine method selected; runtime remained GOMAXPROCS 1 |
| Large non-aligned float64 | Addition completed 1,048,577 values/input, five repeats per method, 25,165,848 active bytes |
| Maximum float64 size | Addition completed 4,194,304 values/input, 100,663,296 active bytes (96 MiB), one repeat per method |
| Uint8 sweep | All seven sizes completed through 4,194,304, with 12,582,912 active bytes at the maximum |
| Generic plot | Float64 copy completed seven sizes with Scalar/GoCopy/SIMDPartial and two comparison curves |
| Catalog navigation | Choosing Float64 copy in the public catalog opened `browser/?group=copy64`, correctly selected, without auto-running |
| Handoff | Copy-for-AI success feedback, Markdown download and JSON download worked; downloaded JSON matched the displayed evidence |

Additional full UI exports remain in the local ignored `artifacts/browser-v3`
directory. Clipboard content outside the browser was not independently checked.
The development WASM module was approximately 5.5 MB before HTTP compression.

These are functional smoke checks, not a controlled performance study. Some
runs overlapped builds/tests, and other system activity was uncontrolled. No
speedup recommendation, significance, cache threshold or native-performance
claim is inferred. This initial record covered in-app Chromium; the completion
checks below extend browser coverage. Universal device qualification is not
claimed. The [runner guide](../../../examples/browserwasm/README.md) explains
configuration, memory, execution paths and interpretation limits.

## Browser-runner completion qualification

Signed source `84f158c0c1593f0989538471ca553e71a073404c` passed
[Windows/Linux CI](https://github.com/akolybelnikov/go-simd/actions/runs/49291280532)
and the [Pages build, three-browser qualification and deployment](https://github.com/akolybelnikov/go-simd/actions/runs/49291280367).
Each browser passed four UI tests covering all 23 operations, maximum float64
size, repeat bounds, stop/restart, validated saved-file reopening (including a
cancelled run), JSON/Markdown/AI handoff, generic seven-size plots, parallel
opt-in, mobile layout and stale-engine recovery. The 26 fixed-size experiments
retained 162 observations per browser; sweeps/parallel/partial runs are separate
objects in the evidence files.

After deployment, the hosted runner completed `copy64` at 17 values/input and
two repeats per method. Its JSON was downloaded, the page reloaded, and the file
reopened with all six observations and final output flags intact. The UI labeled
it imported evidence, restored the requested settings without starting a run,
and retained the qualified module's size and SHA-256.

| Browser in Ubuntu CI | Startup including download/compile | Maximum observed WASM reserve | Observed minimum positive timer step | Raw qualification evidence |
| --- | --- | --- | --- | --- |
| Chrome 159.0.8154.58 | 143.1 ms | 102 MiB | approximately 0.1 ms | [Chrome](qualified-chrome.json) |
| Edge 159.0.4402.55 | 167.1 ms | 102 MiB | approximately 0.1 ms | [Edge](qualified-msedge.json) |
| Firefox 162.0 (Playwright build) | 166 ms | 102 MiB | 1 ms | [Firefox](qualified-firefox.json) |

These are individual functional CI observations, not startup guarantees or
cross-browser performance rankings. The 5,511,096-byte module is under the
6 MiB build budget; its SHA-256 is
`061f64c3c6d59f23cd45e9a338d71a2cd082a29e45a6062a18772034384a2fb1`.
The largest active float64 arrays were 96 MiB; runtime/workspace raised observed
reserved linear memory to 106,954,752 bytes. Reserved WASM memory is not total
browser-process memory. The files are exact copies of the successful jobs'
`evidence.json` artifacts, with actual repeat durations/iterations, outputs,
recorded browser/runtime provenance and resource facts.

**Visibility verification limit:** Playwright and the in-app browser force
visible-page semantics. CI therefore injects the hidden-state/visibility event
and verifies that the real worker stops, partial results remain available and a
new run succeeds. The record labels this explicitly. Physical OS/tab switching
is not certified by these tools. Earlier failed qualification attempts exposed
this harness limitation; they were not reported as passing native-visibility
checks. See the [evidence and qualification contract](../../browser-evidence.md).

Saved v3 integration is complete through the browser's own reader; native v1
conversion is deliberately unsupported. Module integrity, startup/progress
deadlines and observed-memory budgets are implemented. The runner remains
experimental with the Go SIMD toolchain and does not claim universal device,
thermal, timing-significance or native-performance qualification.
