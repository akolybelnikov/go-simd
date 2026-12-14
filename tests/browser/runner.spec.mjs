import { test, expect } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const destination = new URL("../../artifacts/browser-qualification/", import.meta.url);
const evidence = { schema: "go-simd.browser-qualification/v1", environment: "Isolated CI functional checks; timings are not performance recommendations.", runs: [] };
test.afterAll(async ({ browser }) => {
  await mkdir(destination, { recursive: true });
  await writeFile(new URL("evidence.json", destination), JSON.stringify({ ...evidence, browser: process.env.SIMDLAB_TEST_BROWSER || "chrome", version: browser.version() }, null, 2));
  console.log("QUALIFICATION_SUMMARY " + JSON.stringify({browser:process.env.SIMDLAB_TEST_BROWSER||"chrome",version:browser.version(),operations:new Set(evidence.runs.map(e=>e.requested.group)).size,runs:evidence.runs.length,measurements:evidence.runs.flatMap(e=>e.results.flatMap(r=>r.series.flatMap(s=>s.repeats))).length,max_wasm_bytes:Math.max(0,...evidence.runs.flatMap(e=>e.results.map(r=>r.engine?.linear_memory_bytes||0))),startup_ms:evidence.runs[0]?.results[0]?.engine?.startup_ms,module_bytes:evidence.runs[0]?.results[0]?.engine?.module_bytes,diagnostics:evidence.diagnostics,sweep_sizes:evidence.sweep?.results.length,parallel_methods:evidence.parallel?.results[0]?.series.length}));
});
async function open(page) {
  await page.goto("browser/?group=addition");
  await expect(page.locator("#run")).toBeEnabled();
}
async function raw(page) { return JSON.parse(await page.locator("#raw").inputValue()); }
async function measure(page, group, size = 17, repeats = 1) {
  await page.locator("#operation").selectOption(group);
  await page.locator("#size").fill(String(size));
  await page.locator("#repeats").fill(String(repeats));
  await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("Finished.", { timeout: 150000 });
  const saved = await raw(page), r = saved.results[0];
  expect(saved.status).toBe("complete"); expect(r.completed_measurements).toBe(r.expected_measurements);
  expect(r.series.every(s => s.repeats.length === repeats && s.output.final_verified)).toBe(true);
  expect(r.descriptor.arithmetic_id).toBeTruthy(); expect(r.engine.linear_memory_bytes).toBeLessThanOrEqual(512 * 1024 * 1024);
  evidence.runs.push(saved); return saved;
}
test("all operations, typed evidence, JSON reopening, exports and maximum memory", async ({ page }) => {
  await open(page);
  evidence.diagnostics = await page.evaluate(() => {
    let previous = performance.now(), minimum = Infinity;
    for (let i=0;i<10000;i++) {const now=performance.now(); if(now>previous) minimum=Math.min(minimum,now-previous);previous=now;}
    return {user_agent:navigator.userAgent,visibility:document.visibilityState,timer_min_positive_ms:Number.isFinite(minimum)?minimum:null,hardware_concurrency:navigator.hardwareConcurrency,device_memory_gib:navigator.deviceMemory};
  });
  const groups = await page.locator("#operation option").evaluateAll(nodes => nodes.map(n => n.value).filter(Boolean));
  expect(groups).toHaveLength(23);
  let first;
  for (const group of groups) { const result = await measure(page, group); if (group === "addition") first = result; }
  expect(evidence.runs.flatMap(r => r.results[0].series).length).toBe(57);
  const max = await measure(page, "addition64", 4194304);
  expect(max.results[0].active_array_bytes).toBe(96 * 1024 * 1024);
  const downloadEvent = page.waitForEvent("download"); await page.locator("#json").click();
  const download = await downloadEvent;
  const disk = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(disk).toEqual(max);
  // Reload proves evidence survives independently of the original worker/tab.
  await page.reload(); await expect(page.locator("#run")).toBeEnabled();
  await page.locator("#open").setInputFiles(await download.path());
  await expect(page.locator("#open-status")).toContainText("no benchmark started");
  expect((await raw(page)).results).toEqual(max.results);
  await expect(page.locator("#provenance")).toContainText("not this device");
  const before = await page.locator("#raw").inputValue();
  const corrupt = structuredClone(first); corrupt.results[0].series[0].median_ns += 100;
  await page.locator("#open").setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(corrupt)) });
  await expect(page.locator("#open-status")).toContainText("Could not open");
  expect(await page.locator("#raw").inputValue()).toBe(before);
  await page.locator("#open").setInputFiles({ name: "native.json", mimeType: "application/json", buffer: Buffer.from('{"schema":"go-simd.measurements/v1"}') });
  await expect(page.locator("#open-status")).toContainText("Native captures");
  const literal = structuredClone(first); literal.results[0].descriptor.title = "<img src=x onerror=alert(1)>";
  await page.locator("#open").setInputFiles({ name: "literal.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(literal)) });
  await expect(page.locator("#summary")).toContainText(literal.results[0].descriptor.title);
  await expect(page.locator("#summary img")).toHaveCount(0);
  await page.locator("#copy-ai").click();
  await expect(page.locator("#copy-status")).toHaveText(/Copied|Clipboard unavailable/);
  expect(await page.locator("#copy-text").inputValue()).toContain("do not assume SIMD must win");
  const mdEvent = page.waitForEvent("download"); await page.locator("#markdown").click();
  expect(await readFile(await (await mdEvent).path(), "utf8")).toMatch(/retained/i);
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({path:fileURLToPath(new URL("runner.png",destination)),fullPage:true});
});
test("repeat boundary, cancellation, visibility-event handling and restarting", async ({ page }) => {
  await open(page);
  const repeated = await measure(page, "saturatingadd8", 17, 50);
  expect(repeated.results[0].completed_measurements).toBe(100);
  await page.locator("#repeats").fill("51"); await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("1 to 50");
  await page.locator("#operation").selectOption("addition");
  await page.locator("#size").fill("1048576"); await page.locator("#repeats").fill("50");
  await page.locator("#run").click();
  await expect.poll(async () => { try {return (await raw(page)).results[0]?.completed_measurements || 0;} catch {return 0;} }).toBeGreaterThan(0);
  await page.locator("#cancel").click(); await expect(page.locator("#run")).toBeEnabled();
  const stopped = await raw(page); expect(stopped.status).toBe("cancelled");
  expect(stopped.results[0].completed_measurements).toBeGreaterThan(0);
  expect(stopped.results[0].completed_measurements).toBeLessThan(150); evidence.cancelled = stopped;
  await page.locator("#open").setInputFiles({name:"cancelled.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(stopped))});
  await expect(page.locator("#open-status")).toContainText("Recorded status: cancelled");
  expect((await raw(page)).results).toEqual(stopped.results);
  await page.locator("#run").click();
  await expect.poll(async () => { try {return (await raw(page)).results[0]?.completed_measurements || 0;} catch {return 0;} }).toBeGreaterThan(0);
  // Playwright forces pages active; tab activation cannot certify native
  // document visibility here. Inject the environment event, then verify the
  // real worker is terminated and actual observations survive. The evidence
  // explicitly distinguishes this contract check from manual tab switching.
  evidence.visibility_check="Injected hidden-state event in Playwright; this does not certify physical tab switching.";
  await page.evaluate(() => {
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await expect(page.locator("#status")).toContainText("tab became hidden");
  expect((await raw(page)).status).toBe("cancelled");
  await expect(page.locator("#run")).toBeEnabled();
  await measure(page,"copy64",17,1);
});
test("size sweeps retain generic curves and parallel methods remain opt-in", async ({ page }) => {
  await open(page);
  await page.locator("#operation").selectOption("copy64"); await page.locator("#repeats").fill("1");
  await page.locator("#sweep").click(); await expect(page.locator("#status")).toContainText("Finished.", {timeout:150000});
  const sweep = await raw(page); expect(sweep.results).toHaveLength(7);
  expect(sweep.results.flatMap(r=>r.series).length).toBe(21);
  expect(sweep.results.every(r=>r.status==="complete" && r.series.every(s=>s.output.final_verified))).toBe(true);
  await expect(page.locator("#plot polyline")).toHaveCount(2); evidence.sweep=sweep;
  await page.locator("#operation").selectOption("addition");
  const parallel=page.locator('#methods input[value="simd-parallel-scalar-tail"]');
  await expect(parallel).not.toBeChecked(); await parallel.check();
  await page.locator("#size").fill("17"); await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("Finished.");
  const run=await raw(page); expect(run.results[0].series).toHaveLength(4);
  expect(run.results[0].gomaxprocs).toBe(1); evidence.parallel=run;
});
test("stale engines fail clearly and remain restartable", async ({ page }) => {
  await page.route("**/simdlab.wasm?*", route => route.fulfill({status:200,body:"bad wasm",contentType:"application/wasm"}));
  await page.goto("browser/");
  await expect(page.locator("#status")).toContainText("does not match this build");
  await expect(page.locator("#run")).toBeDisabled(); await expect(page.locator("#restart")).toBeVisible();
  await page.unroute("**/simdlab.wasm?*"); await page.locator("#restart").click();
  await expect(page.locator("#run")).toBeEnabled();
});
test("five compute-heavy repeats produce ten visible measurements in two summaries", async ({ page }) => {
  await open(page);
  await measure(page,"computation",1048576,5);
  await expect(page.locator("#rows tr")).toHaveCount(2);
  await expect(page.locator("#rows tr").nth(0)).toContainText("5/5");
  await expect(page.locator("#rows tr").nth(1)).toContainText("5/5");
  await expect(page.locator("#status")).toContainText("10 measurements retained across 2 methods");
  await expect(page.locator("#repeat-explanation")).toContainText("2 summary rows represent 10 individual measurements");
  await page.locator("#repeat-details summary").click();
  await expect(page.locator("#repeat-rows tr")).toHaveCount(10);
  await expect(page.locator("#repeat-rows tr").nth(4)).toContainText("5/5");
  await expect(page.locator("#repeat-rows tr").nth(9)).toContainText("5/5");
});
