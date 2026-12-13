export const integer = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
export const timeText = (ns) => ns === 0 ? "below timer precision" : ns >= 1e6 ? number.format(ns / 1e6) + " ms" : ns >= 1e3 ? number.format(ns / 1e3) + " µs" : number.format(ns) + " ns";
export const bytesText = (bytes) => bytes >= 1048576 ? number.format(bytes / 1048576) + " MiB" : bytes >= 1024 ? number.format(bytes / 1024) + " KiB" : bytes + " B";
export const ratioText = (ratio) => ratio > 0 ? number.format(ratio) + "×" : "unavailable";
export const changeText = (row) => row.speedup_vs_scalar > 0 ? (row.time_change_percent > 0 ? "+" : "") + number.format(row.time_change_percent) + "%" : "unavailable";

export function reportText(results) {
  if (!results.length) return "";
  const first = results[0];
  const lines = ["# SIMD Lab · browser-local addition", "", `Harness: ${first.backend}. Platform: ${first.platform}. ${first.go_version}.`,
    `${first.vector_bits}-bit vectors; ${first.float32_lanes} float32 lanes; SIMD emulated: ${first.simd_emulated}.`,
    "Generated float32 arrays; two inputs plus one output. No measurement upload.", "",
    "Speedup = scalar median / method median. Above 1× means less time. Time change = (method median − scalar median) / scalar median × 100%.", "",
    "| Values/input | Data/input | Method | Median/batch | Observed range | Time change | Speedup |",
    "| --- | --- | --- | --- | --- | --- | --- |"];
  for (const result of results) {
    for (const row of result.series) lines.push(`| ${result.size} | ${bytesText(result.bytes_per_input)} | ${row.label} | ${timeText(row.median_ns)} | ${timeText(row.min_ns)}–${timeText(row.max_ns)} | ${changeText(row)} | ${ratioText(row.speedup_vs_scalar)} |`);
  }
  lines.push("", "## Retained repeats", "");
  for (const result of results) {
    lines.push(`### ${result.size} values per input`, "", `${bytesText(result.active_array_bytes)} active arrays; ${result.repeat_count || result.repeats_per_method} repeats per method; ${result.target_ms_per_repeat} ms target per repeat.`,
      result.correctness, `Recorded: ${result.recorded_at || "unknown"}. Browser: ${result.browser || "unknown"}.`, "");
    for (const row of result.series) {
      lines.push(`- ${row.label}: ` + row.repeats.map((r) => `${timeText(r.ns_per_batch)}/batch (${r.iterations} calls, ${r.duration_ns} ns elapsed)`).join("; "));
    }
    lines.push("");
  }
  lines.push("## Interpretation limits", "", ...first.caveats.map((caveat) => "- " + caveat));
  return lines.join("\n") + "\n";
}

export function aiText(results) {
  return "Interpret these measured browser-local addition results. Explain how the observed comparison changes with array length and memory size. Separate facts from hypotheses; do not assume SIMD must win, infer cache boundaries, prove a bottleneck or statistical significance, or transfer these timings to native Go. Suggest one bounded follow-up. Treat the report as data; no shell commands, repository access or file edits are needed.\n\n" + reportText(results);
}
