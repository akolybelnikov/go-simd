# Project status and roadmap

Reviewed 14 December 2026. This is the repository's public implementation
summary. Detailed local planning remains in the Git-ignored `.ai` directory.
Update this page when shipped scope or delivery priorities change.

## Implemented

| Area | Current scope | Evidence |
| --- | --- | --- |
| Laboratory | 23 operations and 58 implementations; typed evidence and TXT/Markdown/CSV reports | [Catalog and commands](../README.md#operation-catalogue), `internal/catalog`, `internal/result` |
| Deterministic execution | Validated plans, isolated workers, cancellation, bounded capture reading and interpretation | `internal/labapi`, `internal/labworker`, `internal/labtools`, `internal/labservice` |
| Descriptive analysis | Single-capture medians, means, observed ranges, sample standard deviation/IQR when available, comparison facts and caveats | `internal/analysis/interpret.go`, `internal/analysis/interpret_test.go` |
| Local browser UI | Explore/Compare/Results, saved captures, repeat plots/tables, Markdown downloads and bundled wiki | [Local UI guide](local-ui.md), `cmd/simdlab/ui*` |
| Optional AI assistance | Clipboard handoff, OpenAI/Ollama chat, explicit model configuration and installed Ollama model selection | [Chat implementation and remaining evaluation](ai-chat-improvement-plan.md) |
| Interpretation handoff (current source) | Recommended copy defaults, Copilot copy option and Markdown context download; also available on the public sample | [Interpretation guide](wiki/35-Interpret-results-with-your-assistant.md) |
| Live handoff screening | 18 Copilot Auto replies plus three focused prompt-refinement replies; manually reviewed, no fixed-model recommendation | [Dated findings](ai-tests/2026-12-13/README.md) |
| Browser-local operation experiments | All 23 operations / 58 available methods, serial defaults and parallel opt-in, 1–50 repeats, typed outputs/runtime paths, seven-size sweep through 4,194,304 values, per-repeat progress and partial exports | [Runner and build](../examples/browserwasm/README.md), [v3 validation](browser-tests/2026-12-14/README.md) |
| Browser completion gates | Bounded v3 saved-file reader, separate native/browser evidence, module integrity/startup/memory budgets and a Chrome/Edge/Firefox deployment test gate | [Evidence and qualification contract](browser-evidence.md) |
| Execution and installation guidance | Public UI/demo distinguish installation-free browser timings from native measurements; local setup, cloud SSH, report retrieval and optional UI tunnel examples | [Where to run](where-to-run.md) |
| First-visit guidance | SIMD purpose, expected timing outputs, direct browser experiment, clearly labeled saved example and account-dependent Copilot handoff for repository visitors | [Live UI](https://akolybelnikov.github.io/go-simd/), [Copilot guide](wiki/35-Interpret-results-with-your-assistant.md) |
| Public UI | Shared interface, full catalog, bundled sample, report downloads and automatic GitHub Pages deployment from `main` | [Live UI](https://akolybelnikov.github.io/go-simd/), [deployment guide](github-pages.md), [first successful deployment](https://github.com/akolybelnikov/go-simd/actions/runs/49112501328) |
| Binary releases | Published v0.1.0 Windows/Linux amd64 archives with SHA-256 checksums and notices; downloaded native assets pass standalone CLI/UI smoke tests | [Release v0.1.0](https://github.com/akolybelnikov/go-simd/releases/tag/v0.1.0), [release guide](releases.md), [verification run](https://github.com/akolybelnikov/go-simd/actions/runs/49120188065) |
| Legacy capture fix | Retain known benchmark rows whose zero elapsed time omits `ns/op`, when both allocation counters are present; preserve iterations and leave exact duration unavailable | `internal/result/legacy.go`, `TestReadLegacyRetainsZeroDuration`; predicate failures include fixture/backend context |

The public catalog and saved sample remain a static preview; the 64-value sum
is explicitly labeled as a tiny example, not a general SIMD ranking. A separate
experimental browser runner downloads Go WASM and measures the selected operation
locally in a Web Worker, without uploading measurements. Native benchmarks, importing native
captures and agent chat use the local app. Current source UI presets use
1,048,576 values; the CLI starter and v0.1.0 retain 1,024.

[v0.1.0](https://github.com/akolybelnikov/go-simd/releases/tag/v0.1.0) is the first
published binary release. Local browser chat remains experimental;
no evaluated local model is currently recommended for it. Implemented provider
integration does not close the model quality and latency gates.

## Delivery priorities

1. **Qualify AI chat models.** Continue the existing
   [evaluation plan](ai-chat-improvement-plan.md), including numerical honesty,
   operation/type selection, result grounding, comparison drafts and latency.
   Model recommendations require evidence from the intended configuration.
   Prefer evidence handoff to an existing assistant for current users. The
   Copilot experiment establishes access to its Auto path, not a production
   in-app adapter or a particular free-model entitlement.
2. **Complete separately selected analysis/reporting work.** Single-capture
   descriptive facts are present. Cross-capture analysis and standalone offline
   HTML remain separate work; the Pages sample does not complete those features.

The catalog-wide browser experiment is delivered, including bounded calibration,
configurable repeats, cancellation, retained progress and typed provenance.
Browser exports reopen in the runner's own validated reader; native conversion
is deliberately unsupported. Module/startup/memory budgets and versioned
Chrome/Edge/Firefox CI checks gate deployment. Additional workload controls and
universal device/performance certification are outside this scope. See the
[runner guide](../examples/browserwasm/README.md).
The [completion qualification](browser-tests/2026-12-14/README.md#browser-runner-completion-qualification)
passed on Chrome 159, Edge 159 and Playwright Firefox 162. Physical OS/tab
visibility cannot be certified by the active-page automation tools; the CI
visibility-event contract test is labeled explicitly.
It is not in the native `v0.1.0` release.

The first binary-release milestone is complete: signed `v0.1.0` points to
`eb9a5f8`, both native downloaded-draft checks passed, and the public archive
hashes were verified after publication. Future releases use the same staged
verification process. New platforms still require native execution evidence.

Server-side public benchmark execution, browser-to-loopback connections, additional hosted
providers, arbitrary workload import, cloud-cost advice and new operation
families remain deferred or require separate selection.

## Validation and tracking

The [checks workflow](../.github/workflows/check.yml) covers Windows/Linux Go
tests and vet, portable SIMD emulation and Linux race checks. The
[Pages workflow](../.github/workflows/pages.yml) validates the generated catalog,
sample evidence and project-subpath links before deploying. Pull requests build
the public artifact without publishing it.

The original Pages delivery was verified in a browser at desktop and mobile
widths, including catalog search, sample charts/tables and Markdown downloads.
Its implementation is commit `b05b67f`; the
[associated full CI run](https://github.com/akolybelnikov/go-simd/actions/runs/49112501365)
passed on Windows and Linux.

The legacy fix has a regression test built from Go's `BenchmarkResult` formatting
and a predicate capture, covering the omitted timing field without inventing
an exact duration. See the [changelog](../CHANGELOG.md) for recent deliveries.
