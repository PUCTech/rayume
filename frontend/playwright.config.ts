import { defineConfig, devices } from "@playwright/test";
import { site, stack } from "./e2e/stack";

// End-to-end tests (e2e/README.md): the servers are in e2e/stack.ts, shared with extension/playwright.config.ts.
const ci = !!process.env.CI;

export default defineConfig({
  testDir: "e2e",
  testMatch: /\.e2e\.ts$/,
  // one database for every spec: each test signs up its own user, so they can run side by side
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: site, trace: "retain-on-failure", launchOptions: { executablePath: process.env.E2E_CHROMIUM } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /phone\.e2e\.ts/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /phone\.e2e\.ts/ },
  ],
  webServer: stack("."),
});
