import { integer, timeText, bytesText, ratioText, changeText, reportText, aiText } from "./report.mjs";

const byID = (id) => document.getElementById(id);
const sizes = [16, 64, 1024, 16384, 262144, 1048576, 4194304];
let worker;
let epoch = 0;
let ready = false;
let busy = false;
let queue = [];
let total = 0;
let results = [];

function status(text, error = false) { byID("status").textContent = text; byID("status").dataset.error = String(error); }
function controls() {
  byID("run").disabled = byID("sweep").disabled = !ready || busy;
  byID("size").disabled = busy;
  byID("cancel").hidden = !busy;
  document.querySelectorAll("[data-size]").forEach((button) => { button.disabled = busy; });
  for (const id of ["copy", "copy-ai", "markdown", "json"]) byID(id).disabled = !results.length;
}
function boot(readyMessage = "Ready. Run a small-to-large sweep or one chosen size.") {
  worker?.terminate();
  const version = ++epoch;
  ready = false;
  byID("restart").hidden = true;
  controls();
  worker = new Worker("worker.js");
  worker.onmessage = ({ data }) => {
    if (version !== epoch) return;
    if (data.kind === "ready") {
      ready = true;
      if (!busy) status(readyMessage);
      controls();
      return;
    }
    if (data.error) {
      busy = ready = false; queue = []; worker.terminate();
      status(data.error, true); byID("restart").hidden = false; controls(); return;
    }
    if (!busy) return;
    data.recorded_at = new Date().toISOString();
    data.browser = navigator.userAgent;
    results = [...results.filter((result) => result.size !== data.size), data].sort((a, b) => a.size - b.size);
    render();
    if (queue.length) next();
    else {
      busy = false;
      status(`Finished ${total} size${total === 1 ? "" : "s"}. Results include every measured method, whether faster or slower.`);
      controls();
    }
  };
  worker.onerror = () => {
    if (version !== epoch) return;
    worker.terminate(); ready = busy = false; queue = [];
    status("The WebAssembly worker stopped. Reload the engine, or try a SIMD-capable browser.", true);
    byID("restart").hidden = false; controls();
  };
}
function next() {
  const size = queue.shift();
  status(`Measuring ${integer.format(size)} values/input · ${bytesText(size * 4)} per input · ${total - queue.length} of ${total} sizes…`);
  worker.postMessage({ size });
}
function start(sweep) {
  if (!ready || busy) return;
  const size = Number(byID("size").value);
  if (!sweep && (!Number.isInteger(size) || size < 1 || size > 4194304)) {
    status("Choose a whole number from 1 to 4,194,304 values per input.", true); return;
  }
  if (sweep) { results = []; render(); }
  queue = sweep ? [...sizes] : [size]; total = queue.length; busy = true;
  controls(); next();
}
function stop(message = "Stopped. Completed sizes remain available to copy or download.") {
  busy = false; queue = []; worker?.terminate(); boot(message + " Engine ready again."); status(message);
}
function sizeHint() {
  const n = Number(byID("size").value);
  byID("size-hint").textContent = Number.isInteger(n) && n > 0 && n <= 4194304 ?
    `${integer.format(n)} float32 values = ${bytesText(n * 4)} per input; ${bytesText(n * 12)} across two inputs and the output.` : "Choose 1 to 4,194,304 whole values per input.";
}
function render() {
  byID("copy-status").textContent = "";
  byID("rows").replaceChildren();
  for (const result of results) for (const row of result.series) {
    const tr = document.createElement("tr");
    for (const value of [integer.format(result.size), bytesText(result.bytes_per_input), row.label, timeText(row.median_ns), `${timeText(row.min_ns)}–${timeText(row.max_ns)}`, changeText(row), ratioText(row.speedup_vs_scalar)]) {
      const td = document.createElement("td"); td.textContent = value; tr.append(td);
    }
    tr.lastChild.className = row.time_change_percent < 0 ? "faster" : row.time_change_percent > 0 ? "slower" : "";
    byID("rows").append(tr);
  }
  byID("result-count").textContent = results.length ? `${results.length} tested size${results.length === 1 ? "" : "s"} · 3 methods each` : "No measurements yet";
  byID("copy-text").value = reportText(results);
  byID("raw").value = results.length ? JSON.stringify({ schema: "go-simd.browser-experiment/v2", results }, null, 2) : "";
  if (results.length) {
    const latest = results[results.length - 1];
    byID("summary").textContent = "Recorded medians at each tested size. Compare both vector strategies with the ordinary loop; every outcome is retained.";
    byID("engine").textContent = `${latest.go_version} · ${latest.platform} · ${latest.vector_bits}-bit vectors (${latest.float32_lanes} float32 values) · ${latest.simd_emulated ? "SIMD emulated" : "WASM SIMD active"}.`;
  } else {
    byID("summary").textContent = "Run a sweep to see where each SIMD strategy saves time or adds overhead. No winner is preselected.";
  }
  drawPlot(); controls();
}
function drawPlot() {
  const node = byID("plot");
  node.hidden = byID("plot-caption").hidden = results.length < 2;
  if (results.length < 2) { node.replaceChildren(); return; }
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 900 300");
  svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Median speedup by input array length; exact values are in the table.");
  const add = (name, attrs, text) => { const el = document.createElementNS(ns, name); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); if (text) el.textContent = text; svg.append(el); };
  const lowX = Math.log2(results[0].size), highX = Math.log2(results[results.length - 1].size);
  const logs = results.flatMap((r) => r.series.filter((s) => s.speedup_vs_scalar > 0).map((s) => Math.log2(s.speedup_vs_scalar)));
  const lowY = Math.min(-1, ...logs), highY = Math.max(1, ...logs);
  const x = (n) => 70 + (Math.log2(n) - lowX) / (highX - lowX || 1) * 780;
  const y = (speedup) => 225 - (Math.log2(speedup) - lowY) / (highY - lowY) * 175;
  add("line", { x1: 70, x2: 850, y1: y(1), y2: y(1), stroke: "#78909e", "stroke-dasharray": "5 4" });
  for (const tick of [lowY, 0, highY]) add("text", { x: 8, y: 5 + y(2 ** tick), fill: "#4b626f", "font-size": 12 }, ratioText(2 ** tick));
  for (const [index, method] of ["SIMDPartial", "SIMDTail"].entries()) {
    const color = ["#197d70", "#1a64a1"][index];
    const points = results.map((r) => ({ size: r.size, row: r.series.find((s) => s.method === method) })).filter((p) => p.row.speedup_vs_scalar > 0);
    add("polyline", { points: points.map((p) => `${x(p.size)},${y(p.row.speedup_vs_scalar)}`).join(" "), stroke: color, "stroke-width": 2.5, fill: "none" });
    for (const p of points) add("circle", { cx: x(p.size), cy: y(p.row.speedup_vs_scalar), r: 4, fill: color });
    add("text", { x: 70 + index * 340, y: 20, fill: color, "font-size": 13 }, method === "SIMDPartial" ? "SIMD · partial vectors" : "SIMD · full vectors + tail");
  }
  for (const result of results) add("text", { x: x(result.size), y: 249, "text-anchor": "middle", fill: "#4b626f", "font-size": 11 }, integer.format(result.size));
  add("text", { x: 460, y: 280, "text-anchor": "middle", fill: "#4b626f", "font-size": 12 }, "Values per input array · logarithmic spacing");
  node.replaceChildren(svg);
}
async function copy(forAI) {
  const text = forAI ? aiText(results) : reportText(results);
  byID("copy-text").value = text;
  try { await navigator.clipboard.writeText(text); byID("copy-status").textContent = "Copied. Paste into your document or assistant."; }
  catch { byID("copy-review").open = true; byID("copy-text").focus(); byID("copy-text").select(); byID("copy-status").textContent = "Clipboard unavailable. The report is selected; press Ctrl+C or Command+C."; }
}
function download(json) {
  const text = json ? byID("raw").value : reportText(results);
  const url = URL.createObjectURL(new Blob([text], { type: json ? "application/json" : "text/markdown;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "simdlab-browser-results." + (json ? "json" : "md"); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byID("run").onclick = () => start(false);
byID("sweep").onclick = () => start(true);
byID("cancel").onclick = () => stop();
byID("restart").onclick = () => boot();
byID("copy").onclick = () => copy(false);
byID("copy-ai").onclick = () => copy(true);
byID("markdown").onclick = () => download(false);
byID("json").onclick = () => download(true);
byID("size").oninput = sizeHint;
document.querySelectorAll("[data-size]").forEach((button) => { button.onclick = () => { byID("size").value = button.dataset.size; sizeHint(); }; });
document.addEventListener("visibilitychange", () => { if (document.hidden && busy) stop("Stopped because this tab became hidden. Keep it visible to reduce background throttling."); });
sizeHint(); boot();
