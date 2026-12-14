import assert from "node:assert/strict";
import test from "node:test";
import { reportText, aiText, timeText, ratioText } from "./report.mjs";

test("handoff preserves small-array regressions, large-array gains, and raw repeats", () => {
  const result = (size, speedup) => ({
    backend: "browser-wasm-calibrated/v3", platform: "js/wasm", go_version: "test runtime",
    descriptor: {title:"Float64 addition",group:"addition64",id:"add-f64",type:"float64",expression:"a+b",reference:"scalar",generator:"test fixture",parameters:"none",numerical_policy:"binary64 addition"},
    vector_bits: 128, lanes: 2, simd_emulated: false, size,
    bytes_per_input: size * 8, active_array_bytes: size * 24,
    repeats_per_method: 5, target_ms_per_repeat: 50, correctness: "fixture checked",
    browser: "test browser", recorded_at: "test date", caveats: ["Not native timing."],
    status:"cancelled",completed_measurements:1,expected_measurements:5,input_fingerprint:"fixture fingerprint",
    series: [{ method:"simd-partial",label: "SIMD test",measured:true,worker_policy:"serial",output:{scalar_bits:"0x7fc12345",scalar_value:"NaN"},output_check:"actual output retained", median_ns: 100 / speedup, min_ns: 40, max_ns: 250,
      time_change_percent: (1 / speedup - 1) * 100, speedup_vs_scalar: speedup,
      repeats: [{ ns_per_batch: 100 / speedup, iterations: 123, duration_ns: 56789 }] }],
  });
  const evidence = [result(16, 0.5), result(1048576, 2)];
  const report = reportText(evidence,undefined,"cancelled");
  assert.match(report, /16 \| 128 B \| SIMD test.*\+100% \| 0.5×/);
  assert.match(report, /1048576 \| 8 MiB \| SIMD test.*-50% \| 2×/);
  assert.equal(report.split("123 calls, 56789 ns elapsed").length - 1, 2);
  assert.match(report, /24 MiB active inputs\/output/);
  assert.match(report, /Status: cancelled/);
  assert.match(report, /1\/5 measurements/);
  assert.match(report, /0x7fc12345/);
  assert.match(report, /test browser/);
  assert(aiText(evidence,undefined,"cancelled").endsWith(report));
  assert.match(aiText(evidence), /do not assume SIMD must win/);
  assert.equal(reportText([]), "");
  assert.equal(timeText(0), "below timer precision");
  assert.equal(ratioText(0), "unavailable");
  assert.match(reportText(evidence,undefined,"failed","worker stopped"),/## Failure\n\nworker stopped/);
  assert.match(report,/preflight; final repeat not verified/);
});
