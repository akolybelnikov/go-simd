# Browser addition v2 observations — 13 December 2026

Local development build, Go 1.27.3 with GOEXPERIMENT=simd, executed through the
Codex in-app Chromium browser. Runtime reported js/wasm, 128-bit vectors, four
float32 lanes, SIMD emulation false. The module was 4,683,988 bytes before HTTP
compression. This is one environment, not Chrome/Edge/Firefox qualification.
The initial exploratory sweep overlapped the agent's native Go test run, so
concurrent CPU load is a material limitation of these particular observations.

[Raw downloaded JSON](sweep.json) and [downloaded Markdown](sweep.md) retain
all seven sizes, three methods and 105 timed observations. Harness:
`browser-wasm-calibrated/v2`. Five repeats per method after output checks,
warmup and per-method calibration toward 50 ms; method order rotates.
These records supersede no historical native or v1 measurements.

| Values/input | Data/input | Partial-vector speedup | Full-vector + tail speedup |
| --- | --- | --- | --- |
| 16 | 64 B | 0.937× | 0.719× |
| 64 | 256 B | 1.104× | 1.020× |
| 1,024 | 4 KiB | 0.872× | 0.839× |
| 16,384 | 64 KiB | 1.461× | 1.504× |
| 262,144 | 1 MiB | 1.273× | 1.294× |
| 1,048,576 | 4 MiB | 1.443× | 1.449× |
| 4,194,304 | 16 MiB | 1.169× | 1.206× |

Speedup is scalar median divided by method median. Scalar won at 16 and
1,024 values; SIMD had lower medians at several larger sizes. The pattern is
not monotonic. Scalar ranges were wide in several cases, including 0.833–1.586
ms at 1,048,576 values. These observations establish no significance,
unmeasured crossover, cache boundary, bandwidth bottleneck or native Go gain.
Do not select a single favorable size as the general conclusion.

The browser also completed 1,048,577 values with exact fixture-output checks
and five repeats for each method, exercising a remainder. Stop terminated an
active measurement and returned a usable engine while retaining completed
sizes. The copy action reported success and populated the AI report; clipboard
contents outside the browser were not independently verified. Both download
controls produced files, retained here, whose medians and repeats can be
recomputed from their durations and call counts.

Remaining validation includes other browsers/devices and longer repeated
sessions. The [runner guide](../../../examples/browserwasm/README.md) describes
execution, memory sizes and separate evidence contracts.

## Repeat after native tests completed

The seven-size sweep was repeated once after the agent's Go tests finished,
using the final 4,684,287-byte module. No agent-started native benchmarks or
tests ran concurrently with this repeat; other system activity was not controlled.
[Repeat JSON](sweep-after-tests.json) and [repeat Markdown](sweep-after-tests.md)
retain another 105 observations. Both sweeps are kept, regardless of outcome.

| Values/input | Partial-vector speedup | Full-vector + tail speedup |
| --- | --- | --- |
| 16 | 0.846× | 0.645× |
| 64 | 1.034× | 0.976× |
| 1,024 | 1.412× | 1.426× |
| 16,384 | 1.518× | 1.557× |
| 262,144 | 1.216× | 1.226× |
| 1,048,576 | 1.614× | 1.658× |
| 4,194,304 | 1.034× | 1.102× |

Full-vector SIMD had about 1.66× speedup at 1,048,576 values and 1.10× at
4,194,304; it was slower at 16 values. At 1,024 values the median ranking
changed between sweeps, demonstrating sensitivity to run conditions. Some
ranges still overlap. Neither run proves a general win, a crossover threshold
or the cause of the timing differences.

A source native UI comparison also completed at its new 1,048,576 preset,
showing SIMDTail and scalar, three 100 ms-target repeats, and the normal
result/report workflow. Public sample Results exposed direct Copy results,
a populated selectable 2,047-character report and clipboard success feedback.
