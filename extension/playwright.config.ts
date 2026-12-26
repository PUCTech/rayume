import { defineConfig } from "@playwright/test";
import { stack } from "../frontend/e2e/stack";

// The built extension (npm run build:e2e) against the same API, site and fakes as the site's end-to-end tests
// (frontend/e2e/README.md). Each test launches its own Chromium with dist/ loaded (e2e/fixtures.ts).
const ci = !!process.env.CI;

export default defineConfig({
  testDir: "e2e",
  testMatch: /\.e2e\.ts$/,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // CI's runner also holds the site, the API and Postgres: a second browser starves them. More speed is more shards
  workers: ci ? 1 : undefined,
  // the helpers wait up to 30 s for one step, which the default 30 s for a whole test never left room for
  timeout: 60_000,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: { trace: "retain-on-failure" },
  webServer: stack("../frontend"),
});
