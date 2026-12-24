// The servers every end-to-end run needs, for frontend/playwright.config.ts and extension/playwright.config.ts:
// the fake Gemini and LaTeX worker, the API with its dispatcher, and the built site. Ports sit next to the dev
// servers' (:3000, :8000) so both can run at once. `frontend` is this folder, relative to the calling config.
import type { PlaywrightTestConfig } from "@playwright/test";

type Server = Extract<PlaywrightTestConfig["webServer"], unknown[]>[number];

const ci = !!process.env.CI;
// E2E_SHIFT moves all three ports, so two checkouts can run at once (each with its own E2E_DATABASE_URL)
const shift = Number(process.env.E2E_SHIFT ?? 0);
export const site = `http://localhost:${3100 + shift}`;
export const api = `http://localhost:${8100 + shift}`;
export const plans = !!process.env.E2E_PLANS;
export const webhookSecret = "e2e-only-not-a-secret-webhook";
const fake = `http://127.0.0.1:${8200 + shift}`;

export const stack = (frontend: string): Server[] => [
  { command: `python3 e2e/fake-upstream.py ${8200 + shift}`, cwd: frontend, url: `${fake}/health`, reuseExistingServer: !ci },
  {
      // the API, and the dispatcher that compiles stored renders; the reset link is read from the API's log (no
      // RESEND_API_KEY on localhost), so it goes to a file too
      command:
        "mkdir -p ../frontend/.e2e && uv run alembic upgrade head && uv run python -m backend.seed && uv run python ../frontend/e2e/seed.py && " +
        `(uv run python -m backend.dispatcher &) && uv run fastapi run src/backend/main.py --port ${8100 + shift} 2>&1 | tee ../frontend/.e2e/api.log`,
      cwd: `${frontend}/../backend`,
      url: `${api}/health`,
      reuseExistingServer: !ci,
      timeout: 120_000,
      // every value set, so a developer's backend/.env (real keys, R2) never leaks into a test run
      env: {
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? "postgresql+psycopg://rayume:rayume@localhost:5432/rayume_e2e",
        JWT_SECRET: "e2e-only-not-a-secret-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        FILE_URL_SECRET: "e2e-only-not-a-secret-yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy",
        CORS_ORIGINS: JSON.stringify([site]),
        // the CLI's logger wraps lines at the terminal's width (80 when there's none): never, so the reset link
        // stays on the one line resetLink() reads
        COLUMNS: "1000",
        FRONTEND_URL: site,
        API_PUBLIC_URL: api,
        // every test signs up from the same IP
        RATE_LIMITS_ENABLED: "false",
        RENDER_WORKER_URL: process.env.E2E_RENDER_WORKER_URL ?? fake,
        COMPILE_TOKEN: "e2e-only-compile-token-0000000000000000",
        RENDER_STORAGE_DIR: "../frontend/.e2e/storage",
        R2_BUCKET: "",
        OPENROUTER_API_KEY: "fake",
        OPENROUTER_BASE_URL: fake,
        GITHUB_API_URL: fake,
        RESEND_API_KEY: "",
        // E2E_PLANS=1 puts Plus and Pro on sale, against the fake (plans.e2e.ts); without it nothing is, as in production today
        STRIPE_SECRET_KEY: plans ? "rk_test_e2e_only_not_a_key" : "",
        STRIPE_WEBHOOK_SECRET: plans ? webhookSecret : "",
        STRIPE_API_URL: fake,
        GITHUB_CLIENT_ID: "",
        GOOGLE_CLIENT_ID: "",
        LINKEDIN_CLIENT_ID: "",
      },
  },
  {
      command: `npm run build && npm run start -- --port ${3100 + shift}`,
      cwd: frontend,
      url: site,
      reuseExistingServer: !ci,
      timeout: 300_000,
      env: { NEXT_PUBLIC_API_URL: api, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_FLAG_DARK_MODE: "true" },
  },
  
];
