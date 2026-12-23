import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// capture() reads what the page lays out (innerText, boxes, visibility), so its tests run in a real Chromium
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    browser: { enabled: true, headless: true, provider: playwright({ launchOptions: { executablePath: process.env.E2E_CHROMIUM } }), instances: [{ browser: "chromium" }] },
  },
});
