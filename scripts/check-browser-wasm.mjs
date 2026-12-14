import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInThisContext } from "node:vm";
import { parseExperiment, schema } from "../examples/browserwasm/evidence.mjs";

const root = resolve(process.argv[2] || "dist/browser-wasm");
runInThisContext(readFileSync(resolve(root,"wasm_exec.js"),"utf8"));
const go = new globalThis.Go();
const loaded = await WebAssembly.instantiate(readFileSync(resolve(root,"simdlab.wasm")),go.importObject);
go.run(loaded.instance).catch((error) => { throw error; });
const catalog = JSON.parse(globalThis.simdlabWasmCatalog());
assert.equal(catalog.protocol,3);
assert.equal(catalog.operations.length,23);
assert.equal(catalog.operations.reduce((n,op) => n+op.methods.length,0),58);
let progress=[];
globalThis.simdlabWasmProgress = (json) => progress.push(JSON.parse(json));
for (const request of ['{"group":"addition","size":1.5,"repeats":1}', '{"group":"addition","size":1,"repeats":1,"unknown":true}', '{} {}']) {
  assert(JSON.parse(globalThis.simdlabWasmRun(request)).error);
}
for (const op of catalog.operations) {
  const group = op.group;
  progress=[];
  const reply=JSON.parse(globalThis.simdlabWasmRun(JSON.stringify({group,size:17,repeats:1})));
  assert.equal(reply.error,undefined);
  assert.equal(reply.result.status,"complete");
  assert.equal(reply.result.completed_measurements,reply.result.expected_measurements);
  assert(progress.some((r) => r.completed_measurements===1));
  assert(reply.result.series.every((s) => s.repeats.length===1));
  const result = {...reply.result, browser:"Node WASM API test (not browser qualification)",recorded_at:new Date().toISOString()};
  const requested={group,sizes:[17],repeats:1,methods:result.series.map(s=>s.method)};
  const envelope={schema,status:"complete",requested,results:[result]};
  assert.deepEqual(parseExperiment(JSON.stringify(envelope),catalog),envelope);
}
console.log("Built WASM API verified: 23 operations, 58 methods, strict requests, retained progress and v3 import roundtrips for every operation.");
process.exit(0);
