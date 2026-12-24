import { defineConfig } from "@playwright/test";
import { stack } from "../frontend/e2e/stack";

export default defineConfig({
  testDir: "e2e",
  testMatch: "look.ts",
  fullyParallel: true,
  workers: 2,
  timeout: 120_000,
  reporter: "list",
  webServer: stack("../frontend"),
});
