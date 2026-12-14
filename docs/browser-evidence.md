# Saved browser evidence

Download JSON in the [browser runner](https://akolybelnikov.github.io/go-simd/browser/),
then choose **Reopen a browser experiment** in that same runner to review it
later. Files are read locally, without uploading or executing their contents.
Copy/report downloads remain available after reopening. Starting another run
replaces the displayed evidence; save anything you want to keep first.

## Compatibility decision

The browser runner remains a separate execution and saved-results surface.
`go-simd.browser-experiment/v3` uses `browser-wasm-calibrated/v3` observations.
The native app continues to read `go-simd.measurements/v1` captures. Neither
reader converts or merges the other's timings. Browser/Go dispatch, scheduling,
software paths and calibration differ from native execution; pooling them would
hide those differences. Historical addition-only browser v1/v2 files remain
historical records and are not silently upgraded.

This closes saved-evidence integration through the browser's own reader;
automatic native conversion is deliberately unsupported, not an unfinished
part of the browser runner. Arbitrary user-array uploads remain out of scope.

## Browser v3 contract

The envelope contains:

| Field | Meaning |
| --- | --- |
| `schema` | Exactly `go-simd.browser-experiment/v3` |
| `requested` | One catalog group, unique methods including the reference, 1–50 repeats, and 1–7 unique input sizes between 1 and 4,194,304 |
| `status` | `running`, `complete`, `cancelled` or `failed`; a downloaded running snapshot is historical evidence, not an active job after reopening |
| `error` | Optional retained failure description |
| `source` | Optional `this-tab` or `imported-file` provenance label; it does not authenticate origin |
| `results` | Per-size descriptors, runtime capabilities, typed byte/output counts, actual repeat observations and comparison summaries |
| `results[].engine` | Optional module bytes/SHA-256, startup milliseconds including download/compile, and reserved WebAssembly linear-memory bytes at that observation |

The reader limits files to 8 MiB, nesting to 16, structural nodes to 100,000,
individual arrays to 4,096 entries and text fields to 8,192 characters. It
rejects invalid/non-finite numeric fields, unknown operation/fixture/arithmetic
identities, inconsistent type/lane/byte counts, duplicate or unrequested
sizes/methods, invalid iterations and summary values that disagree with raw
durations. Medians, ranges, ratios and lowest-median identities must agree.
Complete results must contain every requested repeat and final verification
flag. Partial/preflight failures retain their actual state and observations.

Scalar output values are strings with exact bit patterns and fold identities;
array output fingerprints remain SHA-256 strings. This avoids treating uint64
words or non-finite floating values as ordinary JSON numbers.

Structural validation cannot authenticate an imported file or recheck its
computed outputs without running the kernels. The UI states this explicitly.
HTML-like descriptions are rendered as text; imported evidence cannot run code.
Invalid files leave the current display intact. No benchmark or AI request is
started by opening a file.

## Resource and browser qualification

The module must fit a 6 MiB uncompressed build budget and match its build
manifest. Engine startup has a 30-second deadline; an active worker stops after
60 seconds without progress. Reserved WebAssembly memory is observed at startup
and progress boundaries against a 512 MiB budget. These are bounded-runtime
checks, not a hard cap on browser process memory or guarantees for small devices.
The existing input maximum limits active float64 addition arrays to 96 MiB.

Pages deployment requires the numerical WASM suites and isolated Chrome,
Edge and Firefox UI checks. The browser suite records raw observations and
browser versions, tests all 23 operations, the largest typed arrays, repeats,
cancellation/restart, file reopening, failure recovery and report downloads.
Playwright forces active-page semantics: CI injects `document.hidden` plus the
`visibilitychange` input to test cancellation of the real worker and preservation
of actual observations. This is a labeled event-contract test, not a physical
tab-switch certificate. The in-app Chromium environment likewise reports
`document.hidden=false` when its panel is hidden. Physical OS/tab visibility
therefore remains an explicitly documented qualification limit of these tools;
the suite certifies the application's response when the browser delivers the
visibility event, without claiming physical tab-switch coverage.
Artifacts are functional evidence. Their timings do not establish significance,
cache/thermal thresholds or portable performance recommendations. Cross-device
variability remains a limitation of benchmark interpretation, not a hidden
claim of broad device certification.
