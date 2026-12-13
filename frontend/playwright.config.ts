import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (e2e/README.md): the built site, the real API and Postgres, with Gemini and the LaTeX worker
// faked (e2e/fake-upstream.py). Ports sit next to the dev servers' (:3000, :8000) so both can run at once.
const site = "http://localhost:3100";
const api = "http://localhost:8100";
const fake = "http://127.0.0.1:8200";
const ci = !!process.env.CI;

export default defineConfig({
  testDir: "e2e",
  testMatch: /\.e2e\.ts$/,
  // one database for every spec: each test signs up its own user, so they can run side by side
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: site, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /phone\.e2e\.ts/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /phone\.e2e\.ts/ },
  ],
  webServer: [
    { command: "python3 e2e/fake-upstream.py 8200", url: `${fake}/health`, reuseExistingServer: !ci },
    {
      // the API, and the dispatcher that compiles stored renders; the reset link is read from the API's log (no
      // RESEND_API_KEY on localhost), so it goes to a file too
      command:
        "mkdir -p ../frontend/.e2e && uv run alembic upgrade head && uv run python -m backend.seed && " +
        "(uv run python -m backend.dispatcher &) && uv run fastapi run src/backend/main.py --port 8100 2>&1 | tee ../frontend/.e2e/api.log",
      cwd: "../backend",
      url: `${api}/health`,
      reuseExistingServer: !ci,
      timeout: 120_000,
      // every value set, so a developer's backend/.env (real keys, R2) never leaks into a test run
      env: {
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? "postgresql+psycopg://rayume:rayume@localhost:5432/rayume_e2e",
        JWT_SECRET: "e2e-only-not-a-secret-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        FILE_URL_SECRET: "e2e-only-not-a-secret-yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy",
        CORS_ORIGINS: JSON.stringify([site]),
        FRONTEND_URL: site,
        API_PUBLIC_URL: api,
        // every test signs up from the same IP
        RATE_LIMITS_ENABLED: "false",
        RENDER_WORKER_URL: fake,
        COMPILE_TOKEN: "e2e-only-compile-token-0000000000000000",
        RENDER_STORAGE_DIR: "../frontend/.e2e/storage",
        R2_BUCKET: "",
        GEMINI_API_KEY: "fake",
        GOOGLE_GEMINI_BASE_URL: fake,
        RESEND_API_KEY: "",
        GITHUB_CLIENT_ID: "",
        GOOGLE_CLIENT_ID: "",
        LINKEDIN_CLIENT_ID: "",
      },
    },
    {
      command: "npm run build && npm run start -- --port 3100",
      url: site,
      reuseExistingServer: !ci,
      timeout: 300_000,
      env: { NEXT_PUBLIC_API_URL: api, NEXT_TELEMETRY_DISABLED: "1" },
    },
  ],
});
