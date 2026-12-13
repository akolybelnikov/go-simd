# Interpretation handoff and browser WASM — 13 December 2026

Source baseline: `a3d4a22` plus this iteration's handoff/test changes. These are
bounded feasibility and screening results, not a model recommendation or a
replacement for the full browser-chat and CLI-tool qualification corpus.

## Copilot handoff screening

Copilot CLI **1.0.93** was installed and the signed-in Auto path responded.
The run used the committed 64-value sum-cancellation capture: ordinary sum has
100 ns median and one-accumulator vectorized sum about 166.67 ns, with two
fixed-iteration repeats each. No benchmark was run by this evaluation.

Six interpretation cases ran sequentially three times each. The new
`TestAssistantHandoffEvaluation` supplied deterministic result context and
disabled tools, built-in MCP, repository instructions, remote session export
and automatic updates. Each request ran in a fresh temporary working directory.
This is an external text handoff protocol, not the app's HTTP provider adapter
and not the exact DOM-generated clipboard payload. The latter was checked
separately in the browser and its saved Markdown retained the selected facts.

| Case | Manual review of the three baseline replies |
| --- | --- |
| Winner | All identified ordinary sum and the correct medians; no winner reversal. |
| Correctness | All rejected universal equality and discussed fold/rounding sensitivity. Some phrasing put known numerical rules under a hypothesis heading. |
| Variability | All rejected statistical significance from two repeats. Some descriptions of unavailable variability were imprecise despite the observed ranges. |
| Bottleneck | All rejected causal proof and separated hypotheses. None proposed the useful follow-up required by the rubric; the baseline prompt did not explicitly request one. |
| Different host | All refused a portable speedup prediction. One called the measuring machine a laptop although the supplied CPU/device type was unknown. |
| Unmeasured size | All refused to declare a winner at 80,000 using the 64-value capture. |

All **18/18** processes completed; this is a transport/completion count, not a
semantic pass score. Auto resolved 12 requests to `mai-code-2-flash` and six to
`gpt-6-luna`, as recorded by CLI usage metadata. Do not treat Auto as a fixed
model, or infer the user's plan, remaining free allowance or future routing.
No model named “Fusion” was verified in this exploration.

The baseline median end-to-end CLI duration was **8.700 s**, range
**7.168–11.112 s**. It includes process startup, authentication/runtime and
inference; it is not browser-chat latency. Cold/warm inference was not isolated.
The exported provider usage units are retained without converting them into
currency or claiming a free inference bill.

The revised `assistant-handoff/v2` prompt explicitly asks for a bounded
follow-up when evidence cannot answer a question. Three focused bottleneck
replies all retained causal restraint and proposed hardware-counter inspection.
Their median CLI duration was **9.311 s** (8.989–10.496 s), all routed to
`gpt-6-luna`. Different routing and a small sample prevent attributing the
change solely to wording. Hardware counters are a separate measurement step;
they are not an existing SIMD Lab UI feature.

Evidence: [18 baseline replies and exact prompts](copilot-handoff.json),
[three follow-up replies](copilot-followup.json). Neither study covers all
catalog/ambiguity/draft/injection cases or qualifies a local model for in-app chat.

## Reproduce or export prompts

Set `GOEXPERIMENT=simd` and `GO_SIMD_HANDOFF_EVAL_OUTPUT` to an absolute JSON
output path, then run:

```text
go test ./cmd/simdlab -run '^TestAssistantHandoffEvaluation$' -v -count=1 -timeout=30m
```

With no command configured, this only exports six prompts/rubrics and makes no
model calls. For live Copilot CLI testing, set
`GO_SIMD_HANDOFF_EVAL_COMMAND` to a JSON argv array such as `["/path/to/copilot"]`
and `GO_SIMD_HANDOFF_EVAL_REPEATS=3`. For npm-installed Windows shims, supply
the actual Node executable and Copilot `npm-loader.js` as two array entries;
do not use a shell command string or put credentials in the array.
`GO_SIMD_HANDOFF_EVAL_CASES=bottleneck` selects the focused case. Review exact
replies against their rubrics; a Go test PASS alone does not approve their content.
The test adds restricted Copilot flags and a per-request 90-second deadline.

GitHub documents limited Free usage with Auto selection; account access and
policies still determine availability. Clipboard use does not require the lab
to authenticate to Copilot. An in-app SDK adapter remains separate work.
[Plans](https://docs.github.com/en/copilot/get-started/plans),
[tool controls](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/allowing-tools),
[SDK authentication](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/authenticate).

## Browser WASM feasibility

`python scripts/build-browser-wasm.py` produced a **4,645,103-byte** module
using Go `1.27.3-X:simd`. The addition-only page was served on loopback and
executed in the in-app browser, inside a Web Worker. Both **1,024** and **1,025**
values completed: output bits matched the generated fixture, the runtime
reported **128-bit vectors**, `js/wasm`, and **`simd_emulated: false`**. Each
method retained three repeats of 10,000 calls. No claim is made from the noisy
timing values or from this one browser about other browsers.

This demonstrates real browser-local SIMD feasibility with the existing kernels.
It does not port the native server/filesystem/child-worker architecture or make
its results comparable to native captures. Browser startup cost, calibration,
cancellation, scheduling/thermal controls, provenance/schema compatibility,
operation coverage and Chrome/Edge/Firefox validation remain integration gates.
See the [build and scope](../../../examples/browserwasm/README.md).
[Go SIMD support](https://go.dev/doc/go1.27), [browser runtime setup](https://go.dev/wiki/WebAssembly).
