import { defineConfig } from "@playwright/test";

// No global setup, credentials or database. Real browser components only.
export default defineConfig({
  testDir: "./e2e", testMatch: "theory-content.spec.ts", workers: 1, timeout: 60_000,
  use: { baseURL: "http://127.0.0.1:4187", channel: process.platform === "win32" ? "msedge" : undefined, screenshot: "only-on-failure" },
  webServer: { command: "node e2e/content-preview.mjs", url: "http://127.0.0.1:4187", reuseExistingServer: false, timeout: 120_000 },
});
