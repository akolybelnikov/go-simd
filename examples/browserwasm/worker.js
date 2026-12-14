importScripts("wasm_exec.js?v=5");
const go = new Go();
let ready = false;
let activeID;
let instance, setup;
const memoryLimit = 512 * 1024 * 1024;
function engine() { return { ...setup, linear_memory_bytes: instance.exports.mem.buffer.byteLength }; }
function publish(kind, result, error) {
  if (!ready) return;
  result.engine = engine();
  if (result.engine.linear_memory_bytes > memoryLimit) {
    ready = false;
    postMessage({ kind: "error", id: activeID, result, error: "The worker exceeded the 512 MiB WebAssembly memory budget. Completed observations are retained. Try a smaller input." });
    return;
  }
  postMessage({ kind, id: activeID, result, error });
}
self.simdlabWasmProgress = (json) => publish("progress", JSON.parse(json));
(async () => {
  const started = performance.now();
  try {
    const manifestResponse = await fetch("build.json?v=5");
    if (!manifestResponse.ok) throw new Error("Browser build metadata is unavailable. Reload the page.");
    const manifest = await manifestResponse.json();
    if (manifest.schema !== "go-simd.browser-build/v1" || !Number.isSafeInteger(manifest.module_bytes) || manifest.module_bytes <= 0 || manifest.module_bytes > 6 * 1024 * 1024) throw new Error("Browser module exceeds the 6 MiB download budget or has invalid build metadata.");
    const response = await fetch("simdlab.wasm?v=5");
    if (!response.ok) throw new Error("WebAssembly download failed.");
    // ArrayBuffer instantiation also supports static hosts with the wrong MIME type.
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== manifest.module_bytes) throw new Error("The downloaded engine size does not match this build. Reload the page.");
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((n) => n.toString(16).padStart(2, "0")).join("");
    if (hash !== manifest.module_sha256) throw new Error("The downloaded engine does not match this build. Reload the page.");
    const loaded = await WebAssembly.instantiate(bytes, go.importObject);
    instance = loaded.instance;
    go.run(loaded.instance).catch((error) => postMessage({ kind: "error", error: "The Go runtime stopped: " + error.message }));
    if (typeof self.simdlabWasmCatalog !== "function" || typeof self.simdlabWasmRun !== "function") throw new Error("Stale browser engine. Reload the page.");
    const catalog = JSON.parse(self.simdlabWasmCatalog());
    if (catalog.error || catalog.protocol !== 3) throw new Error(catalog.error || "Stale browser protocol. Reload the page.");
    ready = true;
    setup = { module_bytes: bytes.byteLength, module_sha256: hash, startup_ms: performance.now() - started };
    if (engine().linear_memory_bytes > memoryLimit) throw new Error("The engine exceeded the 512 MiB WebAssembly memory budget.");
    postMessage({ kind: "ready", catalog, engine: engine() });
  } catch (error) { postMessage({ kind: "error", error: "Could not load WebAssembly SIMD. " + error.message }); }
})();
onmessage = ({ data }) => {
  if (!ready) return;
  activeID = data.id;
  try {
    const reply = JSON.parse(self.simdlabWasmRun(JSON.stringify(data.request)));
    if (reply.result?.descriptor) publish(reply.error ? "error" : "complete", reply.result, reply.error);
    else if (reply.error) postMessage({kind: "error", id: activeID, error: reply.error});
  } catch (error) { postMessage({ kind: "error", id: activeID, error: "Browser experiment stopped: " + error.message }); }
};
