importScripts("wasm_exec.js?v=3");
const go = new Go();
let ready = false;
let activeID;
self.simdlabWasmProgress = (json) => postMessage({ kind: "progress", id: activeID, result: JSON.parse(json) });
(async () => {
  try {
    const response = await fetch("simdlab.wasm?v=3");
    if (!response.ok) throw new Error("WebAssembly download failed.");
    let loaded;
    try { loaded = await WebAssembly.instantiateStreaming(response.clone(), go.importObject); }
    catch { loaded = await WebAssembly.instantiate(await response.arrayBuffer(), go.importObject); }
    go.run(loaded.instance).catch((error) => postMessage({ kind: "error", error: "The Go runtime stopped: " + error.message }));
    if (typeof self.simdlabWasmCatalog !== "function" || typeof self.simdlabWasmRun !== "function") throw new Error("Stale browser engine. Reload the page.");
    const catalog = JSON.parse(self.simdlabWasmCatalog());
    if (catalog.error || catalog.protocol !== 3) throw new Error(catalog.error || "Stale browser protocol. Reload the page.");
    ready = true;
    postMessage({ kind: "ready", catalog });
  } catch (error) { postMessage({ kind: "error", error: "Could not load WebAssembly SIMD. " + error.message }); }
})();
onmessage = ({ data }) => {
  if (!ready) return;
  activeID = data.id;
  try {
    const reply = JSON.parse(self.simdlabWasmRun(JSON.stringify(data.request)));
    postMessage({ kind: reply.error ? "error" : "complete", id: activeID, ...reply });
  } catch (error) { postMessage({ kind: "error", id: activeID, error: "Browser experiment stopped: " + error.message }); }
};
