importScripts("wasm_exec.js");
const go = new Go();
let ready = false;
(async () => {
  try {
    const response = await fetch("simdlab.wasm");
    if (!response.ok) throw new Error("WebAssembly download failed.");
    let loaded;
    try { loaded = await WebAssembly.instantiateStreaming(response.clone(), go.importObject); }
    catch { loaded = await WebAssembly.instantiate(await response.arrayBuffer(), go.importObject); }
    go.run(loaded.instance).catch((error) => { postMessage({ error: "The Go runtime stopped: " + error.message }); });
    ready = typeof self.simdlabWasmCompare === "function";
    if (!ready) throw new Error("The Go callback did not initialize.");
    postMessage({ kind: "ready" });
  } catch (error) { postMessage({ error: "Could not load WebAssembly SIMD. " + error.message }); }
})();
onmessage = ({ data }) => {
  if (ready) {
    try { postMessage(JSON.parse(self.simdlabWasmCompare(data.size))); }
    catch (error) { postMessage({ error: "The browser comparison stopped: " + error.message }); }
  }
};
