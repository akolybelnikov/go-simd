import assert from "node:assert/strict";
import test from "node:test";
import { maxEvidenceBytes, parseExperiment, schema } from "./evidence.mjs";

const op = { id: "add-f64", group: "addition64", type: "float64", arithmetic_id: "add-f64/v1", reference: "scalar", generator: "generated-f64", parameters: "", title: "Float64 addition", expression: "a+b", numerical_policy: "binary64", inputs: [{name:"a",type:"float64",shape:"array",element_bytes:8},{name:"b",type:"float64",shape:"array",element_bytes:8}], output: {name:"out",type:"float64",shape:"array",element_bytes:8}, methods: [{id:"scalar",worker_policy:"serial"},{id:"simd-partial",worker_policy:"serial"}] };
const catalog = { operations: [op] };
function fixture() {
  const series = (method, ns) => ({method,label:method,worker_policy:"serial",repeats:[{iterations:10,duration_ns:10*ns,ns_per_batch:ns}], measured:true,median_ns:ns,min_ns:ns,max_ns:ns,speedup_vs_scalar:100/ns,time_change_percent:ns-100,output:{elements:17,sha256:"a".repeat(64),final_verified:true},output_check:"fixture checked"});
  return {schema,status:"complete",requested:{group:op.group,sizes:[17],repeats:1,methods:op.methods.map((m)=>m.id)},results:[{descriptor:structuredClone(op),size:17,backend:"browser-wasm-calibrated/v3",platform:"js/wasm",operation:op.group,status:"complete",phase:"complete",go_version:"go-test",browser:"recorded-browser",recorded_at:"2026-12-14T00:00:00Z",fma_path:"software",carryless_path:"software",simd_emulated:false,carryless_hardware:false,vector_bits:128,lanes:2,gomaxprocs:1,bytes_per_input:136,active_array_bytes:408,logical_work_bytes_per_call:408,input_fingerprint:"b".repeat(64),repeats_per_method:1,expected_measurements:2,completed_measurements:2,target_ms_per_repeat:50,series:[series("scalar",100),series("simd-partial",50)],lowest_median_method:"simd-partial",caveats:["Browser timings are separate."],correctness:"fixture checks"}]};
}
const parse = (d) => parseExperiment(JSON.stringify(d), catalog);
test("v3 roundtrip preserves runtime provenance, output bits and partial observations", () => {
  const original=fixture();
  assert.deepEqual(parse(original),original);
  original.status="cancelled"; const r=original.results[0]; r.status="cancelled";
  r.series[1].repeats=[]; Object.assign(r.series[1],{measured:false,median_ns:0,min_ns:0,max_ns:0,speedup_vs_scalar:0,time_change_percent:0}); r.series[1].output.final_verified=false;
  r.completed_measurements=1; r.lowest_median_method="unavailable";
  assert.deepEqual(parse(original),original);
  original.status="running"; r.status="running";
  assert.equal(parse(original).status,"running");
});
test("reordered JSON keys and HTML-like text remain data", () => {
  const doc=fixture(); doc.results[0].descriptor.title="<img src=x onerror=alert(1)>";
  doc.results[0].descriptor.output={element_bytes:8,shape:"array",type:"float64",name:"out"};
  assert.equal(parse(doc).results[0].descriptor.title,doc.results[0].descriptor.title);
});
test("invalid timing summaries, identities, shapes and completion claims are rejected", () => {
  const mutations=[
    d=>d.schema="go-simd.measurements/v1",d=>d.schema="go-simd.browser-experiment/v99",
    d=>d.requested.repeats=51,d=>d.requested.methods.push("scalar"),d=>d.requested.sizes=[0],
    d=>d.results[0].platform="linux/amd64",d=>d.results[0].descriptor.arithmetic_id="other",
    d=>d.results[0].descriptor.output.shape="scalar",d=>d.results[0].lanes=4,
    d=>d.results[0].bytes_per_input=17,d=>d.results[0].series[0].repeats[0].iterations=0,
    d=>d.results[0].series[0].repeats[0].duration_ns=999,
    d=>d.results[0].series[0].median_ns=12,d=>d.results[0].series[1].speedup_vs_scalar=10,
    d=>d.results[0].completed_measurements=1,d=>d.results[0].series[1].output.final_verified=false,
    d=>d.results[0].series[1].output.elements=16,d=>d.results[0].series[1].method="scalar",
    d=>d.results.push(structuredClone(d.results[0])),d=>d.results[0].lowest_median_method="scalar",
    d=>d.results[0].recorded_at="unknown",d=>d.results[0].backend="native",
    d=>d.error="failed",d=>d.results[0].series[0].output.sha256="missing",
  ];
  for (const mutate of mutations) {const doc=fixture();mutate(doc);assert.throws(()=>parse(doc));}
});
test("bounded parser rejects oversized, deeply nested and non-finite numeric data", () => {
  assert.throws(()=>parseExperiment(" ".repeat(maxEvidenceBytes+1),catalog),/8 MiB/);
  assert.throws(()=>parseExperiment('{"x":1e999}',catalog),/non-finite/);
  assert.throws(()=>parseExperiment('{"__proto__":{}}',catalog),/key/);
  assert.throws(()=>parseExperiment("[".repeat(18)+"0"+"]".repeat(18),catalog),/structure/);
  assert.throws(()=>parseExperiment("{} {}",catalog),/valid JSON/);
});
