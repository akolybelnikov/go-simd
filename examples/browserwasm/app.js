const worker = new Worker("worker.js");
const run = document.getElementById("run");
worker.onmessage = ({ data }) => {
  run.disabled = false;
  document.getElementById("status").textContent = data.ready ? "Ready. This comparison runs locally in the browser." : "Finished in the browser worker.";
  if (!data.ready) document.getElementById("result").textContent = JSON.stringify(data, null, 2);
};
worker.onerror = () => {
  document.getElementById("status").textContent = "The worker could not start. Use a SIMD-capable browser and serve the built directory over HTTP.";
};
run.onclick = () => {
  const size = Number(document.getElementById("size").value);
  if (!Number.isInteger(size) || size < 1 || size > 65536) return;
  run.disabled = true;
  document.getElementById("status").textContent = "Measuring inside a browser worker…";
  worker.postMessage({ size });
};
