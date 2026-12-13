importScripts("wasm_exec.js");
const go = new Go();
let ready = false;
WebAssembly.instantiateStreaming(fetch("simdlab.wasm"), go.importObject).then(({ instance }) => {
  go.run(instance).catch((error) => { throw error; });
  ready = typeof self.simdlabWasmCompare === "function";
  if (!ready) throw new Error("The Go callback did not initialize.");
  postMessage({ ready: true });
});
onmessage = ({ data }) => {
  if (ready) postMessage(JSON.parse(self.simdlabWasmCompare(data.size)));
};
