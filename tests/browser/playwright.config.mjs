import { defineConfig } from "@playwright/test";
const engine = process.env.SIMDLAB_TEST_BROWSER || "chrome";
if (!["chrome", "msedge", "firefox"].includes(engine)) throw new Error("Choose chrome, msedge or firefox.");
export default defineConfig({
  testDir: ".", testMatch: "runner.spec.mjs", workers: 1, retries: 0,
  timeout: 240000, expect: { timeout: 30000 },
  reporter: [["list"], ["json", { outputFile: "../../artifacts/browser-qualification/test-results.json" }]],
  outputDir: "../../artifacts/browser-qualification/traces",
  use: {
    baseURL: "http://127.0.0.1:8827/site/", browserName: engine === "firefox" ? "firefox" : "chromium",
    channel: engine === "firefox" ? undefined : engine,
    launchOptions: engine === "firefox" ? { firefoxUserPrefs: { "layout.testing.top-level-always-active": false, "focusmanager.testmode": false } } : {},
    // Real foreground/background tabs under Xvfb exercise visibility cancellation.
    headless: !process.env.CI, viewport: { width: 1280, height: 900 },
    screenshot: "only-on-failure", trace: "retain-on-failure", acceptDownloads: true,
  },
  webServer: { command: "python -m http.server 8827 --bind 127.0.0.1 --directory ../../dist", url: "http://127.0.0.1:8827/site/browser/", reuseExistingServer: false },
});
