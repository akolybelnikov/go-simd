import assert from "node:assert/strict";
import test from "node:test";
import { reportText, aiText, timeText, ratioText } from "./report.mjs";

test("handoff preserves small-array regressions, large-array gains, and raw repeats", () => {
  const result = (size, speedup) => ({
    backend: "browser-wasm-calibrated/v2", platform: "js/wasm", go_version: "test runtime",
    vector_bits: 128, float32_lanes: 4, simd_emulated: false, size,
    bytes_per_input: size * 4, active_array_bytes: size * 12,
    repeats_per_method: 5, target_ms_per_repeat: 50, correctness: "fixture checked",
    browser: "test browser", recorded_at: "test date", caveats: ["Not native timing."],
    series: [{ label: "SIMD test", median_ns: 100 / speedup, min_ns: 40, max_ns: 250,
      time_change_percent: (1 / speedup - 1) * 100, speedup_vs_scalar: speedup,
      repeats: [{ ns_per_batch: 100 / speedup, iterations: 123, duration_ns: 56789 }] }],
  });
  const evidence = [result(16, 0.5), result(1048576, 2)];
  const report = reportText(evidence);
  assert.match(report, /16 \| 64 B \| SIMD test.*\+100% \| 0.5×/);
  assert.match(report, /1048576 \| 4 MiB \| SIMD test.*-50% \| 2×/);
  assert.equal(report.split("123 calls, 56789 ns elapsed").length - 1, 2);
  assert.match(report, /12 MiB active arrays; 5 repeats/);
  assert.match(report, /test browser/);
  assert(aiText(evidence).endsWith(report));
  assert.match(aiText(evidence), /do not assume SIMD must win/);
  assert.equal(reportText([]), "");
  assert.equal(timeText(0), "below timer precision");
  assert.equal(ratioText(0), "unavailable");
});
