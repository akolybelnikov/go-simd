// Check the public export's data, isolation, and project-subpath URLs.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { Script } from "node:vm";
import { createHash } from "node:crypto";

const root = resolve(process.argv[2] || "dist/site");
const read = (file) => readFileSync(resolve(root, file), "utf8");
const catalog = JSON.parse(read("catalog.json"));
const result = JSON.parse(read("sample.json"));
const capture = JSON.parse(read("sample.measurements.json"));
assert.equal(catalog.operations.length, 23);
assert.equal(catalog.operations.reduce((total, operation) => total + operation.strategies.length, 0), 58);
assert.deepEqual(Object.keys(catalog).sort(), ["default_repeats", "max_repeats", "operations"]);
assert(catalog.operations.every((operation) => operation.guide_url.startsWith("https://github.com/akolybelnikov/go-simd/wiki/")));
assert.equal(result.group, "sum");
assert.match(result.timing, /40% lower median/);
assert.equal(result.series.length, 2);
for (const series of result.series) {
  assert.equal(series.size, 64);
  assert.equal(series.repeats.length, 2);
}
assert.equal(result.series.flatMap((series) => series.repeats).length, capture.run.Observations.length);
assert.deepEqual(
  result.series.flatMap((series) => series.repeats.map((repeat) => [series.size, repeat.number, repeat.ns])).sort(),
  capture.run.Observations.map((observation) =>
    [observation.Key.Case.Elements, observation.Repetition, observation.NanosecondsPerOp]).sort(),
);
assert(result.caveats.some((caveat) => caveat.includes("rounded result")));
assert.match(result.report, /Individual repeat timings/);
for (const key of ["chat_ref", "evidence", "report_path"]) assert(!(key in result));
assert(existsSync(resolve(root, ".nojekyll")));
const measurementID = process.env.SIMDLAB_GA_MEASUREMENT_ID?.trim() || "";
const publicPages = ["index.html", "download.html", "browser/index.html", "privacy.html"];
for (const file of publicPages) {
  const page = read(file);
  assert.match(page, /<meta name="description"/, file);
  assert.match(page, /property="og:title"/, file);
  assert.match(page, /property="og:description"/, file);
  assert.match(page, /property="og:image" content="https:\/\/akolybelnikov\.github\.io\/go-simd\/assets\/social-card\.png"/, file);
  assert.match(page, /rel="canonical"/, file);
  assert.match(page, /favicon\.svg/, file);
  assert.match(page, /Privacy/, file);
  if (measurementID) {
    assert.match(page, new RegExp(`data-ga-id="${measurementID}"`), file);
    assert.match(page, /analytics\.css/, file);
  } else {
    assert.doesNotMatch(page, /data-ga-id|googletagmanager\.com/, file);
  }
}
assert(existsSync(resolve(root, "assets/favicon.svg")));
assert(existsSync(resolve(root, "assets/favicon-32.png")));
assert(existsSync(resolve(root, "assets/apple-touch-icon.png")));
assert(existsSync(resolve(root, "assets/favicon.ico")));
const socialCard = readFileSync(resolve(root, "assets/social-card.png"));
assert.deepEqual([...socialCard.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
assert.equal(socialCard.readUInt32BE(16), 1200);
assert.equal(socialCard.readUInt32BE(20), 630);
assert.match(read("robots.txt"), /Sitemap: https:\/\/akolybelnikov\.github\.io\/go-simd\/sitemap\.xml/);
assert.match(read("sitemap.xml"), /https:\/\/akolybelnikov\.github\.io\/go-simd\/browser\//);
assert.match(read("sitemap.xml"), /https:\/\/akolybelnikov\.github\.io\/go-simd\/privacy\.html/);
if (measurementID) {
  const policy = read("index.html").match(/Content-Security-Policy[^>]+content="([^"]+)"/)?.[1] || "";
  assert.match(policy, /www\.googletagmanager\.com/);
  assert.match(policy, /www\.google-analytics\.com/);
  assert(existsSync(resolve(root, "assets/analytics.js")));
  assert(existsSync(resolve(root, "assets/analytics.css")));
  new Script(read("assets/analytics.js"));
} else {
  assert(!existsSync(resolve(root, "assets/analytics.js")));
}
const html = read("index.html");
assert.match(html, /data-mode="public"/);
assert.match(html, /Public UI preview/);
assert.match(html, /Content-Security-Policy/);
assert.match(html, /not this browser's machine/);
for (const file of [...publicPages]) {
  for (const [, target] of read(file).matchAll(/(?:href|src)="([^"]+)"/g)) {
    assert(!target.startsWith("/"), `${file}: root-relative link breaks project hosting: ${target}`);
    const url = new URL(target, `https://example.test/go-simd/${file}`);
    if (url.origin !== "https://example.test" || target.startsWith("#")) continue;
    assert(url.pathname.startsWith("/go-simd/"));
    assert(existsSync(resolve(root, dirname(file), target.split(/[?#]/)[0])), `${file}: missing ${target}`);
  }
}
new Script(read("app.js"));
new Script(read("browser/worker.js"));
for (const asset of ["app.js", "report.mjs", "evidence.mjs", "build.json", "style.css", "wasm_exec.js", "GO-LICENSE.txt"]) assert(existsSync(resolve(root, "browser", asset)));
assert.deepEqual([...readFileSync(resolve(root, "browser/simdlab.wasm")).subarray(0, 4)], [0, 97, 115, 109]);
const moduleBytes = readFileSync(resolve(root, "browser/simdlab.wasm"));
const build = JSON.parse(read("browser/build.json"));
assert.equal(build.schema, "go-simd.browser-build/v1");
assert.equal(build.module_bytes, moduleBytes.length);
assert(moduleBytes.length <= 6 * 1024 * 1024);
assert.equal(build.module_sha256, createHash("sha256").update(moduleBytes).digest("hex"));
console.log("Public export verified: 23 operations, 58 methods, sample evidence, relative links and JavaScript syntax.");
