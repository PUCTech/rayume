import { defineConfig, devices } from "@playwright/test";
import { site, stack } from "./e2e/stack";

export default defineConfig({
  testDir: "e2e",
  testMatch: "look.ts",
  fullyParallel: true,
  timeout: 120_000,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: site,
    reducedMotion: "reduce",
    launchOptions: { executablePath: process.env.E2E_CHROMIUM },
  },
  webServer: stack("."),
});
