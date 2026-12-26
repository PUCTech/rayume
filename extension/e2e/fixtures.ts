import { test as base, chromium, type BrowserContext, type Page } from "@playwright/test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { api, site } from "../../frontend/e2e/stack";

export { api, site };
export const JOB_URL = "https://www.linkedin.com/jobs/view/4123456789/";
// any other job page: read from its JSON-LD JobPosting
export const GREENHOUSE_URL = "https://job-boards.greenhouse.io/lumenlabs/jobs/123";
const dist = join(import.meta.dirname, "..", "dist");

// capture() as the popup injects it, run in the fixture page the way chrome.scripting would
const capture = ts
  .transpileModule(readFileSync(join(import.meta.dirname, "..", "src", "capture.ts"), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  })
  .outputText.replace(/^export /gm, "")
  .replace(/^Object\.defineProperty.*$/m, "")
  .replace(/^exports\..*$/gm, "");

export type Job = { title: string; company: string; url: string; description: string; html?: string };

// an account with one experience, made through the API, so the popup can tailor (empty: with none, so it can't)
export async function account({ empty = false } = {}) {
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  const user = { email: `ext-${id}@example.com`, username: `ext${id}`, password: "correct-horse-battery", name: "Ext User" };
  const res = await fetch(`${api}/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user) });
  if (!res.ok) throw new Error(`register: ${res.status}`);
  const { access_token } = await res.json();
  if (empty) return { ...user, token: access_token as string };
  const imported = await fetch(`${api}/experiences/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${access_token}` },
    body: JSON.stringify({ text: "Software engineering intern, Acme, 2024. Built an internal dashboard in React." }),
  });
  if (!imported.ok) throw new Error(`import: ${imported.status}`);
  return { ...user, token: access_token as string };
}

export const test = base.extend<{ context: BrowserContext; extensionId: string; jobUrl: string; job: Job; popup: () => Promise<Page> }>({
  // the page the job is read from; a test can switch it with test.use({ jobUrl })
  jobUrl: [JOB_URL, { option: true }],
  // the extension only loads in a persistent context
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "rayume-ext-")), {
      channel: "chromium",
      executablePath: process.env.E2E_CHROMIUM,
      deviceScaleFactor: process.env.OUT ? 2 : 1, // pictures for a person to look at
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    // LinkedIn is a saved page, so CI never depends on its markup or network
    await context.route(JOB_URL, (route) => route.fulfill({ contentType: "text/html", body: readFileSync(join(import.meta.dirname, "linkedin-job.html"), "utf8") }));
    await context.route(GREENHOUSE_URL, (route) => route.fulfill({ contentType: "text/html", body: readFileSync(join(import.meta.dirname, "greenhouse-job.html"), "utf8") }));
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    await use(new URL(worker.url()).host);
  },
  job: async ({ context, jobUrl }, use) => {
    const tab = await context.newPage();
    await tab.goto(jobUrl);
    const job = (await tab.evaluate(`(() => { ${capture}; return capture(); })()`)) as Job | null;
    if (!job) throw new Error("capture() read nothing from the fixture page");
    await use(job);
  },
  // the popup as it opens on the job's tab. Chromium can't click the toolbar icon, so only the tab lookup is
  // stubbed (it answers with the captured job); storage, the worker, the API and the PDF are real
  popup: async ({ context, extensionId, job }, use) => {
    await use(async () => {
      const page = await context.newPage();
      await page.setViewportSize({ width: 400, height: 600 });
      await page.addInitScript((job) => {
        chrome.tabs.query = (async () => [{ id: 1, url: job.url }]) as unknown as typeof chrome.tabs.query;
        chrome.scripting.executeScript = (async () => [{ result: job }]) as unknown as typeof chrome.scripting.executeScript;
      }, job);
      await page.goto(`chrome-extension://${extensionId}/popup.html`);
      return page;
    });
  },
});
export { expect } from "@playwright/test";
