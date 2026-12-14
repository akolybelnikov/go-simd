import { integer, timeText, bytesText, ratioText, changeText, reportText, aiText } from "./report.mjs?v=5";
import { parseExperiment, maxEvidenceBytes } from "./evidence.mjs?v=5";

const byID = (id) => document.getElementById(id);
const sizes = [16, 64, 1024, 16384, 262144, 1048576, 4194304];
let worker, catalog, activeID, activeConfig;
let epoch = 0, sequence = 0, ready = false, busy = false;
let queue = [], results = [], runStatus = "empty", recordedAt, runError = "";
let imported = false, importPending = false, watchdog;
const startupLimit = 30000, progressLimit = 60000;
const operation = () => catalog?.operations.find((op) => op.group === byID("operation").value);
const selectedMethods = () => [...document.querySelectorAll('#methods input:checked')].map((node) => node.value);
const hasSamples = () => results.some((result) => result.completed_measurements > 0);

function status(text, error = false) { byID("status").textContent = text; byID("status").dataset.error = String(error); }
function controls() {
  byID("operation").disabled = byID("size").disabled = byID("repeats").disabled = !ready || busy;
  byID("methods").disabled = !ready || busy;
  byID("run").disabled = byID("sweep").disabled = !ready || busy || importPending || !operation() || selectedMethods().length < 2;
  byID("open").disabled = !catalog || busy || importPending;
  byID("cancel").hidden = !busy;
  document.querySelectorAll("[data-size]").forEach((button) => { button.disabled = !ready || busy; });
  for (const id of ["copy", "copy-ai", "markdown", "json"]) byID(id).disabled = !hasSamples();
}
function watch(ms, message) { clearTimeout(watchdog); watchdog = setTimeout(() => fail(message), ms); }
function boot(readyMessage = "Ready. Choose an operation, size and repeats, then Run.") {
  worker?.terminate();
  const version = ++epoch;
  ready = false; byID("restart").hidden = true; controls();
  worker = new Worker("worker.js?v=5");
  watch(startupLimit, "The browser engine did not start within 30 seconds. Check your connection, then reload the engine.");
  worker.onmessage = ({ data }) => {
    if (version !== epoch) return;
    if (data.kind === "ready") {
      if (data.catalog?.protocol !== 3) { fail("Browser protocol changed. Reload this page."); return; }
      const initial = !catalog;
      clearTimeout(watchdog); catalog = data.catalog; ready = true;
      if (data.engine) byID("resources").textContent = `Engine ready: ${bytesText(data.engine.module_bytes)} download before compression; ${Math.round(data.engine.startup_ms)} ms startup including download/compile; ${bytesText(data.engine.linear_memory_bytes)} WebAssembly memory reserved. This is setup evidence, not kernel timing.`;
      if (!results.length) byID("engine").textContent = "Engine ready. Actual execution paths and type-specific lanes are recorded with each run.";
      if (initial) {
        byID("operation").replaceChildren(new Option("Choose an operation", ""), ...catalog.operations.toSorted((a, b) => a.title.localeCompare(b.title)).map((op) => new Option(`${op.title} · ${op.type}`, op.group)));
        const group = new URLSearchParams(location.search).get("group") || "addition";
        byID("operation").value = catalog.operations.some((op) => op.group === group) ? group : "";
        byID("repeats").max = catalog.max_repeats; byID("repeats").value = catalog.default_repeats;
        chooseOperation();
        if (!operation()) { status(`Unknown operation “${group}”. Choose one from the list.`, true); controls(); return; }
      }
      status(readyMessage); controls(); return;
    }
    if (data.id && data.id !== activeID) return;
    if (data.kind === "error") { if (data.result?.descriptor?.group && data.result.series?.length) storeResult(data.result); fail(data.error); return; }
    if (!busy || !data.result) return;
    storeResult(data.result);
    const r = data.result;
    if (data.kind === "progress") {
      watch(progressLimit, "No progress for 60 seconds. The worker was stopped; completed measurements remain available. Reload the engine to try a smaller input.");
      const completed = results.reduce((sum, item) => sum + item.completed_measurements, 0);
      const expected = activeConfig.sizes.length * activeConfig.methods.length * activeConfig.repeats;
      status(`${r.phase === "calibrating" ? "Calibrating" : "Measuring"} ${r.descriptor.title} · ${integer.format(r.size)} values · ${r.current_method} · ${completed}/${expected} measurements retained…`);
    } else if (data.kind === "complete") {
      if (queue.length) next();
      else { clearTimeout(watchdog); busy = false; runStatus = "complete"; render(); const count = results.reduce((n,r)=>n+r.completed_measurements,0); status(`Finished. ${count} measurements retained across ${activeConfig.methods.length} methods and ${activeConfig.sizes.length} array size(s); ${activeConfig.repeats} repeats per method/size.`); controls(); }
    }
  };
  worker.onerror = () => { if (version === epoch) fail("The browser worker stopped. Reload the engine or refresh the page."); };
}
function markPartial(state) { for (const r of results) if (r.status !== "complete") { r.status = state; r.phase = state; } }
function fail(message) {
  clearTimeout(watchdog);
  worker?.terminate(); busy = ready = false; queue = [];
  const failure = message || "The experiment failed.";
  if (!imported) { runStatus = "failed"; runError = failure; markPartial("failed"); }
  render(); status(failure, true); byID("restart").hidden = false; controls();
}
function storeResult(result) {
  result.recorded_at = recordedAt; result.browser = navigator.userAgent;
  results = [...results.filter((r) => r.size !== result.size), result].sort((a, b) => a.size - b.size);
  if (result.engine) byID("resources").textContent = `WebAssembly memory reserved after this observation: ${bytesText(result.engine.linear_memory_bytes)} (512 MiB budget). Includes runtime/workspace; active array sizes are listed separately. Startup: ${Math.round(result.engine.startup_ms)} ms including download/compile.`;
  render();
}
function chooseOperation() {
  const op = operation();
  byID("methods").replaceChildren();
  if (!op) { byID("operation-info").textContent = "Choose an operation to prepare an experiment."; controls(); return; }
  byID("operation-info").textContent = `${op.expression} · ${op.inputs.length} ${op.type} input array(s) → ${op.output.type} ${op.output.shape} output`;
  byID("numeric-policy").textContent = op.numerical_policy || "Generated inputs using the registered arithmetic operation. Compare output evidence separately from timing.";
  byID("fixture-info").textContent = `Generated fixture: ${op.generator}. Parameters: ${op.parameters || "none"}. These defaults are fixed for this runner.`;
  const legend = document.createElement("legend"); legend.textContent = "Methods to compare"; byID("methods").append(legend);
  for (const m of op.methods) {
    const label = document.createElement("label"), box = document.createElement("input");
    box.type = "checkbox"; box.value = m.id; box.checked = m.default_selected; box.disabled = m.id === op.reference;
    label.append(box, document.createTextNode(m.label + (m.id === op.reference ? " · reference" : m.worker_policy !== "serial" ? " · goroutines, opt-in (browser single-thread scheduling)" : "")));
    box.onchange = controls; byID("methods").append(label);
  }
  sizeHint(); controls(); if (ready && !busy) status("Ready. Run this operation at one size or across the size sweep.");
}
function sizeHint() {
  const op = operation(), n = Number(byID("size").value);
  if (!op || !Number.isInteger(n) || n < 1 || n > (catalog?.max_size || 4194304)) { byID("size-hint").textContent = "Choose 1 to 4,194,304 whole values per input."; return; }
  const extent = (v) => v.shape === "scalar" ? 1 : v.shape === "packed-bits" || v.shape === "blocks-of-8" ? Math.ceil(n / 8) : n;
  const active = [...op.inputs, op.output].reduce((sum, v) => sum + extent(v) * v.element_bytes, 0);
  byID("size-hint").textContent = `${integer.format(n)} ${op.type} values = ${bytesText(n * op.inputs[0].element_bytes)} per input; ${bytesText(active)} across inputs and output, plus runtime/workspace overhead.`;
}
function start(sweep) {
  if (!ready || busy || importPending || !operation()) return;
  const size = Number(byID("size").value), repeats = Number(byID("repeats").value), methods = selectedMethods();
  if (!sweep && (!Number.isInteger(size) || size < 1 || size > catalog.max_size)) { status("Choose 1 to 4,194,304 whole values per input.", true); return; }
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > catalog.max_repeats) { status(`Choose 1 to ${catalog.max_repeats} whole repeats per method.`, true); return; }
  if (methods.length < 2) { status("Select at least one comparison method alongside the reference.", true); return; }
  activeConfig = { group: operation().group, methods, repeats, sizes: sweep ? [...sizes] : [size] };
  results = []; queue = [...activeConfig.sizes]; recordedAt = new Date().toISOString(); runStatus = "running"; runError = ""; imported = false; busy = true;
  byID("open-status").textContent = "";
  render(); controls(); next();
}
function next() {
  const size = queue.shift(); activeID = `${epoch}:${++sequence}`;
  status(`Preparing ${operation().title} · ${integer.format(size)} values…`);
  watch(progressLimit, "No progress for 60 seconds. The worker was stopped; completed measurements remain available. Reload the engine to try a smaller input.");
  worker.postMessage({ id: activeID, request: { group: activeConfig.group, methods: activeConfig.methods, size, repeats: activeConfig.repeats } });
}
function stop(message = "Stopped. Completed measurements remain available to copy or download.") {
  clearTimeout(watchdog);
  busy = false; queue = []; runStatus = "cancelled"; markPartial("cancelled"); render();
  boot(message + " Engine ready again."); status(message);
}
function render() {
  byID("copy-status").textContent = ""; byID("rows").replaceChildren();
  byID("repeat-rows").replaceChildren();
  for (const result of results) for (const row of result.series) row.repeats.forEach((sample,index)=>{
    const tr=document.createElement("tr");
    for (const value of [integer.format(result.size),row.label,`${index+1}/${result.repeats_per_method}`,timeText(sample.ns_per_batch),integer.format(sample.iterations),timeText(sample.duration_ns)]) {const td=document.createElement("td");td.textContent=value;tr.append(td);}
    byID("repeat-rows").append(tr);
  });
  for (const result of results) for (const row of result.series) {
    const tr = document.createElement("tr");
    for (const value of [integer.format(result.size), bytesText(result.bytes_per_input), row.label, `${row.repeats.length}/${result.repeats_per_method}`, row.measured ? timeText(row.median_ns) : "not measured", row.measured ? `${timeText(row.min_ns)}–${timeText(row.max_ns)}` : "—", changeText(row), ratioText(row.speedup_vs_scalar)]) {
      const td = document.createElement("td"); td.textContent = value; tr.append(td);
    }
    tr.lastChild.className = row.time_change_percent < 0 ? "faster" : row.time_change_percent > 0 ? "slower" : "";
    byID("rows").append(tr);
  }
  const first = results[0], completed = results.reduce((sum, r) => sum + r.completed_measurements, 0);
  const summaries=results.reduce((n,r)=>n+r.series.length,0);
  byID("repeat-explanation").textContent=first ? `${summaries} summary rows represent ${completed} individual measurements. Each row summarizes one method at one array size; expand “View individual repeat timings” to see every retained measurement.` : "The summary table has one row per method and array size. Five repeats with two methods produce ten measurements, summarized in two rows.";
  byID("result-count").textContent = first ? `${results.length}/${activeConfig.sizes.length} sizes · ${completed} retained measurements · ${runStatus}` : "No measurements yet";
  byID("summary").textContent = first ? `${first.descriptor.title} · ${first.descriptor.type} · ${first.series.length} methods · ${first.repeats_per_method} requested repeats/method/size. Compare observed medians and ranges; every outcome is retained.` : "Choose an operation and Run. Each new experiment replaces the displayed results; copy or download results you want to keep.";
  byID("provenance").textContent = imported ? "Opened saved evidence. Timings and browser/Go identities belong to the recorded run, not this device. Structural checks passed; the file's authorship and claimed output checks are not authenticated. No benchmark was started. Starting a new run replaces these results." : "Measurements below come from this tab's current experiment. Copy or download before starting another run.";
  byID("copy-text").value = reportText(results, activeConfig, runStatus, runError);
  byID("raw").value = first ? JSON.stringify({ schema: "go-simd.browser-experiment/v3", requested: activeConfig, status: runStatus, error: runError || undefined, source: imported ? "imported-file" : "this-tab", results }, null, 2) : "";
  if (first) {
    const path = ["affinefma", "dotfma", "muladd"].includes(first.operation) ? ` · FMA: ${first.fma_path}` : first.operation === "clmul64" ? ` · carryless hardware: ${first.carryless_hardware} (${first.carryless_path})` : "";
    byID("engine").textContent = `${first.go_version} · ${first.platform} · ${first.vector_bits}-bit vectors (${first.lanes} ${first.descriptor.type} lanes) · SIMD emulated: ${first.simd_emulated} · GOMAXPROCS ${first.gomaxprocs}${path}.`;
  }
  drawPlot(); controls();
}
async function openSaved() {
  const file = byID("open").files[0];
  if (!file || busy || !catalog) return;
  importPending = true; controls();
  try {
    if (file.size > maxEvidenceBytes) throw new Error("Choose a browser JSON export no larger than 8 MiB.");
    const saved = parseExperiment(await file.text(), catalog);
    if (busy) throw new Error("Wait until the current experiment stops before opening evidence.");
    activeConfig = saved.requested; results = saved.results.toSorted((a, b) => a.size - b.size);
    byID("operation").value = activeConfig.group; chooseOperation();
    for (const box of byID("methods").querySelectorAll("input")) box.checked = activeConfig.methods.includes(box.value);
    byID("size").value = activeConfig.sizes[0]; byID("repeats").value = activeConfig.repeats; sizeHint();
    runStatus = saved.status; runError = saved.error || ""; imported = true; render();
    byID("open-status").textContent = `Opened ${file.name}. Recorded status: ${runStatus}; no benchmark started.`;
    byID("results-title").focus();
  } catch (error) { byID("open-status").textContent = "Could not open this evidence. " + error.message; }
  finally { importPending = false; byID("open").value = ""; controls(); }
}
function drawPlot() {
  const node = byID("plot"); node.hidden = byID("plot-caption").hidden = results.length < 2;
  if (results.length < 2) { node.replaceChildren(); return; }
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 900 320"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Median speedup by input array length; exact values are in the table.");
  const add = (name, attrs, text) => { const el = document.createElementNS(ns, name); for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v); if (text) el.textContent = text; svg.append(el); };
  const lowX = Math.log2(results[0].size), highX = Math.log2(results.at(-1).size);
  const logs = results.flatMap((r) => r.series.filter((s) => s.speedup_vs_scalar > 0).map((s) => Math.log2(s.speedup_vs_scalar)));
  const lowY = Math.min(-1,...logs), highY = Math.max(1,...logs);
  const x = (n) => 70 + (Math.log2(n)-lowX)/(highX-lowX || 1)*780;
  const y = (speedup) => 245-(Math.log2(speedup)-lowY)/(highY-lowY)*175;
  add("line", {x1:70,x2:850,y1:y(1),y2:y(1),stroke:"#78909e","stroke-dasharray":"5 4"});
  for (const tick of [lowY,0,highY]) add("text",{x:8,y:5+y(2**tick),fill:"#4b626f","font-size":12},ratioText(2**tick));
  const alternatives = results[0].series.filter((s) => s.method !== results[0].descriptor.reference);
  alternatives.forEach((method,index) => {
    const color = ["#197d70","#1a64a1","#975d20","#8a4091"][index % 4];
    const points = results.map((r) => ({size:r.size,row:r.series.find((s) => s.method===method.method)})).filter((p) => p.row?.speedup_vs_scalar > 0);
    add("polyline",{points:points.map((p) => `${x(p.size)},${y(p.row.speedup_vs_scalar)}`).join(" "),stroke:color,"stroke-width":2.5,fill:"none"});
    for (const p of points) add("circle",{cx:x(p.size),cy:y(p.row.speedup_vs_scalar),r:4,fill:color});
    add("text",{x:70+index%2*370,y:20+Math.floor(index/2)*22,fill:color,"font-size":13},method.label);
  });
  const compact = new Intl.NumberFormat("en",{notation:"compact",maximumFractionDigits:1});
  for (const r of results) add("text",{x:x(r.size),y:269,"text-anchor":"middle",fill:"#4b626f","font-size":11},compact.format(r.size));
  add("text",{x:460,y:302,"text-anchor":"middle",fill:"#4b626f","font-size":12},"Values per input array · logarithmic spacing"); node.replaceChildren(svg);
}
async function copy(forAI) {
  const text = forAI ? aiText(results, activeConfig, runStatus, runError) : reportText(results, activeConfig, runStatus, runError);
  byID("copy-text").value = text;
  try { await navigator.clipboard.writeText(text); byID("copy-status").textContent = "Copied. Paste into your document or assistant."; }
  catch { byID("copy-review").open = true; byID("copy-text").focus(); byID("copy-text").select(); byID("copy-status").textContent = "Clipboard unavailable. The report is selected; press Ctrl+C or Command+C."; }
}
function download(json) {
  const text = json ? byID("raw").value : reportText(results, activeConfig, runStatus, runError);
  const url = URL.createObjectURL(new Blob([text],{type:json ? "application/json" : "text/markdown;charset=utf-8"}));
  const a = document.createElement("a"); a.href = url; a.download = `simdlab-browser-${activeConfig.group}.${json ? "json" : "md"}`; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
}
byID("operation").onchange = chooseOperation; byID("size").oninput = sizeHint;
byID("run").onclick = () => start(false); byID("sweep").onclick = () => start(true);
byID("cancel").onclick = () => stop(); byID("restart").onclick = () => boot();
byID("copy").onclick = () => copy(false); byID("copy-ai").onclick = () => copy(true);
byID("markdown").onclick = () => download(false); byID("json").onclick = () => download(true);
byID("open").onchange = openSaved;
document.querySelectorAll("[data-size]").forEach((button) => { button.onclick = () => { byID("size").value = button.dataset.size; sizeHint(); }; });
document.addEventListener("visibilitychange", () => { if (document.hidden && busy) stop("Stopped because this tab became hidden. Completed measurements are retained; keep the tab visible while measuring."); });
boot();
