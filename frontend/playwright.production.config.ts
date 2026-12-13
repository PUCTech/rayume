import { defineConfig, devices } from "@playwright/test";

// The live site's smoke checks (e2e/*.smoke.ts), run by the Production health workflow. No local servers.
export default defineConfig({
  testDir: "e2e",
  testMatch: /\.smoke\.ts$/,
  retries: 1,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { ...devices["Desktop Chrome"], baseURL: process.env.SMOKE_SITE ?? "https://rayume.com", trace: "retain-on-failure" },
});
