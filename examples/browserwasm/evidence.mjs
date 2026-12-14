// Browser v3 is a distinct, bounded evidence format. Reading never executes it.
export const schema = "go-simd.browser-experiment/v3";
export const maxEvidenceBytes = 8 * 1024 * 1024;
const states = new Set(["running", "complete", "cancelled", "failed"]);
const require = (condition, message) => { if (!condition) throw new Error(message); };
const whole = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high;
const close = (a, b) => Number.isFinite(a) && Math.abs(a - b) <= Math.max(1e-8, Math.abs(b) * 1e-10);
const extent = (v, n) => v.shape === "scalar" ? 1 : ["packed-bits", "blocks-of-8"].includes(v.shape) ? Math.ceil(n / 8) : n;
const text = (value) => typeof value === "string" && value.length <= 8192;
const digest = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const sameValue = (a, b) => a && ["name", "type", "shape", "element_bytes"].every((key) => a[key] === b[key]);

function bounded(value, depth = 0, budget = { nodes: 0 }) {
  require(++budget.nodes <= 100000 && depth <= 16, "Evidence structure exceeds the browser limits.");
  if (typeof value === "string") require(text(value), "Evidence text is too long.");
  else if (typeof value === "number") require(Number.isFinite(value), "Evidence contains a non-finite numeric field.");
  else if (Array.isArray(value)) {
    require(value.length <= 4096, "Evidence array is too large.");
    for (const item of value) bounded(item, depth + 1, budget);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      require(!["__proto__", "constructor", "prototype"].includes(key), "Unsupported evidence key.");
      bounded(item, depth + 1, budget);
    }
  }
}

export function parseExperiment(source, catalog) {
  require(typeof source === "string" && new TextEncoder().encode(source).length <= maxEvidenceBytes, "Choose a browser JSON export no larger than 8 MiB.");
  let doc;
  try { doc = JSON.parse(source); } catch { throw new Error("This file is not valid JSON."); }
  bounded(doc);
  require(doc?.schema === schema, "Choose a browser v3 export. Native captures and older browser formats use separate readers.");
  require(states.has(doc.status) && (!doc.error || text(doc.error)), "Invalid experiment status.");
  require(doc.status !== "complete" || !doc.error, "A complete experiment cannot contain a failure.");
  const q = doc.requested, op = catalog?.operations.find((item) => item.group === q?.group);
  require(op, "This operation is not in the browser catalog.");
  require(whole(q.repeats, 1, 50), "Invalid requested repeat count.");
  require(Array.isArray(q.sizes) && q.sizes.length >= 1 && q.sizes.length <= 7 && new Set(q.sizes).size === q.sizes.length && q.sizes.every((n) => whole(n, 1, 4194304)), "Invalid requested array sizes.");
  require(Array.isArray(q.methods) && q.methods.length >= 2 && q.methods.length <= op.methods.length && new Set(q.methods).size === q.methods.length && q.methods.includes(op.reference) && q.methods.every((id) => op.methods.some((m) => m.id === id)), "Invalid requested methods.");
  require(Array.isArray(doc.results) && doc.results.length >= 1 && doc.results.length <= q.sizes.length, "Invalid result collection.");
  const seen = new Set();
  for (const r of doc.results) {
    require(q.sizes.includes(r.size) && !seen.has(r.size), "Duplicate or unrequested result size."); seen.add(r.size);
    require(r.backend === "browser-wasm-calibrated/v3" && r.platform === "js/wasm" && r.operation === q.group && states.has(r.status), "Unsupported timing identity or result status.");
    for (const key of ["id", "group", "type", "arithmetic_id", "reference", "generator", "parameters"]) require(r.descriptor?.[key] === op[key], `Incompatible operation ${key}.`);
    for (const key of ["title", "expression", "numerical_policy"]) require(text(r.descriptor[key]), "Invalid operation description.");
    require(Array.isArray(r.descriptor.inputs) && r.descriptor.inputs.length === op.inputs.length && r.descriptor.inputs.every((v, i) => sameValue(v, op.inputs[i])) && sameValue(r.descriptor.output, op.output), "Incompatible typed input/output shapes.");
    require(text(r.go_version) && text(r.browser) && text(r.recorded_at) && Number.isFinite(Date.parse(r.recorded_at)) && text(r.fma_path) && text(r.carryless_path), "Missing runtime provenance.");
    require(typeof r.simd_emulated === "boolean" && typeof r.carryless_hardware === "boolean" && whole(r.vector_bits, 128, 4096) && whole(r.lanes, 1, 512) && r.lanes * op.inputs[0].element_bytes * 8 === r.vector_bits && r.gomaxprocs === 1, "Invalid browser runtime capabilities.");
    const active = [...op.inputs, op.output].reduce((n, v) => n + extent(v, r.size) * v.element_bytes, 0);
    require(r.bytes_per_input === r.size * op.inputs[0].element_bytes && r.active_array_bytes === active && r.logical_work_bytes_per_call === active && digest(r.input_fingerprint), "Invalid typed bytes or input fingerprint.");
    require(r.repeats_per_method === q.repeats && r.expected_measurements === q.repeats * q.methods.length && whole(r.target_ms_per_repeat, 1, 100), "Inconsistent measurement request.");
    if (r.engine) require(digest(r.engine.module_sha256) && whole(r.engine.module_bytes, 1, 6 * 1024 * 1024) && whole(r.engine.linear_memory_bytes, 1, Number.MAX_SAFE_INTEGER) && r.engine.startup_ms >= 0 && Number.isFinite(r.engine.startup_ms), "Invalid engine resource evidence.");
    require(Array.isArray(r.series) && r.series.length >= 1 && r.series.length <= q.methods.length && (r.series.length === q.methods.length || r.status === "failed" && r.completed_measurements === 0) && new Set(r.series.map((s) => s.method)).size === r.series.length && r.series[0]?.method === op.reference, "Incomplete or duplicate method collection.");
    let completed = 0;
    for (const row of r.series) {
      const method = op.methods.find((m) => m.id === row.method);
      require(method && q.methods.includes(row.method) && row.worker_policy === method.worker_policy && text(row.label) && text(row.output_check), "Inconsistent method identity.");
      require(Array.isArray(row.repeats) && row.repeats.length <= q.repeats && row.measured === (row.repeats.length > 0), "Invalid retained repeats.");
      completed += row.repeats.length;
      for (const sample of row.repeats) require(whole(sample.iterations, 1, 4194304) && whole(sample.duration_ns, 0, Number.MAX_SAFE_INTEGER) && close(sample.ns_per_batch, sample.duration_ns / sample.iterations), "Invalid raw duration or iteration count.");
      const values = row.repeats.map((s) => s.ns_per_batch).sort((a, b) => a - b), n = values.length;
      const median = n ? n % 2 ? values[n >> 1] : values[n / 2 - 1] / 2 + values[n / 2] / 2 : 0;
      require(close(row.median_ns, median) && close(row.min_ns, values[0] || 0) && close(row.max_ns, values.at(-1) || 0), "Summary does not match the retained repeats.");
      const baseline = r.series[0].median_ns, available = baseline > 0 && median > 0;
      require(close(row.speedup_vs_scalar, available ? baseline / median : 0) && close(row.time_change_percent, available ? (median - baseline) / baseline * 100 : 0), "Comparison does not match the retained medians.");
      require(row.output?.elements === extent(op.output, r.size) && typeof row.output.final_verified === "boolean", "Invalid output extent or verification state.");
      require(op.output.shape === "scalar" ? /^0x[0-9a-f]{8}$/i.test(row.output.scalar_bits) && text(row.output.scalar_value) && row.output.fold && typeof row.output.fold === "object" : digest(row.output.sha256), "Missing typed output evidence.");
      require(!row.output.final_verified || n === q.repeats, "Final verification requires every requested repeat.");
      if (r.status === "complete") require(n === q.repeats && row.output.final_verified, "A complete result must retain every repeat and final output check.");
    }
    require(r.completed_measurements === completed && (r.status !== "complete" || completed === r.expected_measurements), "Inconsistent completed measurement count.");
    if (completed) {
      const ranked = r.series.every((s) => s.median_ns > 0);
      const winner = ranked ? r.series.reduce((a, b) => b.median_ns < a.median_ns ? b : a).method : "unavailable";
      require(r.lowest_median_method === winner, "Lowest-median identity does not match the evidence.");
    }
    require(Array.isArray(r.caveats) && r.caveats.length <= 32 && r.caveats.every(text) && text(r.correctness), "Invalid interpretation caveats.");
  }
  if (doc.status === "complete") require(doc.results.length === q.sizes.length && doc.results.every((r) => r.status === "complete"), "Incomplete evidence is labeled complete.");
  return doc;
}
