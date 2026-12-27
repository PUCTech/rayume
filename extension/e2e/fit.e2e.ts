import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { account, api, expect, site, test } from "./fixtures";

// The fit score (docs/extension/README.md#the-fit-score): the open LinkedIn job is scored once, shown on the pill and
// as a badge on its card in the list; another card gets nothing, and a cached job makes no second call.
const SEARCH_URL = "https://www.linkedin.com/jobs/search/?currentJobId=4123456789";

async function signIn(context: BrowserContext, user: { email: string; password: string }) {
  const login = await context.newPage();
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: "Password" }).fill(user.password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).not.toHaveURL(/\/login/);
  await login.close();
}
// the pill and the badges sit in closed shadow roots, out of the page's (and Playwright's) reach: read what a
// screen reader gets
async function namesIn(context: BrowserContext, tab: Page) {
  const cdp = await context.newCDPSession(tab);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  await cdp.detach();
  return nodes.map((n) => n.name?.value as string | undefined).filter(Boolean);
}

test("the open job's fit on the pill and its card, cached", async ({ context }) => {
  test.slow();
  await context.route(SEARCH_URL, (route) => route.fulfill({ contentType: "text/html", body: readFileSync(join(import.meta.dirname, "linkedin-search.html"), "utf8") }));
  const user = await account();
  await signIn(context, user);

  // count the worker's preview calls (its requests aren't the pages')
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await worker.evaluate(() => {
    const real = fetch;
    const counted = self as unknown as { previews: number; skills: number };
    counted.previews = counted.skills = 0;
    globalThis.fetch = (input, init) => {
      if (String(input).endsWith("/job-postings/fit")) counted.previews++;
      if (String(input).endsWith("/job-postings/skills")) counted.skills++;
      return real(input, init);
    };
  });
  const previews = () => worker.evaluate(() => (self as unknown as { previews: number }).previews);

  const tab = await context.newPage();
  await tab.setViewportSize({ width: 1000, height: 600 });
  const names = () => namesIn(context, tab);
  await tab.goto(SEARCH_URL);
  await expect.poll(names, { timeout: 15_000 }).toContain("75/100 · Tailor with Rayume");
  await expect.poll(names).toContain("Fit with your resume: 75/100");
  await expect(tab.locator('[data-occludable-job-id="4123456789"] > rayume-fit')).toHaveCount(1);
  await expect(tab.locator('[data-occludable-job-id="4987654321"] rayume-fit')).toHaveCount(0); // never opened: no score
  await tab.waitForTimeout(1500); // the next tick doesn't add a second badge
  await expect(tab.locator("rayume-fit")).toHaveCount(1);
  if (process.env.OUT) await tab.screenshot({ path: `${process.env.OUT}/fit.png` });
  expect(await previews()).toBe(1);

  // the same job again: from the cache, no call
  await tab.reload();
  await expect.poll(names, { timeout: 15_000 }).toContain("75/100 · Tailor with Rayume");
  await expect(tab.locator("rayume-fit")).toHaveCount(1);
  expect(await previews()).toBe(1);

  // in a pt-BR account's words (the popup's session caches the account's language like this)
  await worker.evaluate(() => chrome.storage.session.set({ lang: "pt-BR" }));
  await tab.reload();
  await expect.poll(names, { timeout: 15_000 }).toContain("75/100 · Adaptar com o Rayume");
  await expect.poll(names).toContain("Compatibilidade com seu currículo: 75/100");
  if (process.env.OUT) await tab.screenshot({ path: `${process.env.OUT}/fit-pt-BR.png` });
  expect(await previews()).toBe(1);
  // the skills cost more: browsing never asks for them
  expect(await worker.evaluate(() => (self as unknown as { skills: number }).skills)).toBe(0);
  // and nothing was saved
  const saved = await (await fetch(`${api}/job-postings`, { headers: { Authorization: `Bearer ${user.token}` } })).json();
  expect(saved).toEqual([]);
});

// A LinkedIn tab and Rayume left open while the account is deleted and another signs in on the site: nothing of the
// first account may show, on the pill, the badges or the panel, or stay in the browser
test("a new account never gets the deleted one's scores", async ({ context, popup }) => {
  test.slow();
  await context.route(SEARCH_URL, (route) => route.fulfill({ contentType: "text/html", body: readFileSync(join(import.meta.dirname, "linkedin-search.html"), "utf8") }));
  const old = await account();
  await signIn(context, old);
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  const tab = await context.newPage();
  await tab.setViewportSize({ width: 1000, height: 600 });
  const names = () => namesIn(context, tab);
  await tab.goto(SEARCH_URL);
  await expect.poll(names, { timeout: 15_000 }).toContain("75/100 · Tailor with Rayume");
  // the test's AI always scores 75: make the old account's score one that can be told apart
  await worker.evaluate(async () => {
    const [key, fits] = Object.entries(await chrome.storage.local.get(null)).find(([k]) => k.startsWith("fits:"))! as [string, Record<string, { score: number }>];
    fits["4123456789"].score = 91;
    await chrome.storage.local.set({ [key]: fits });
  });
  await tab.reload();
  await expect.poll(names, { timeout: 15_000 }).toContain("Fit with your resume: 91/100");
  const page = await popup();
  await expect(page.getByRole("img", { name: /91/ })).toBeVisible();

  expect((await fetch(`${api}/me`, { method: "DELETE", headers: { Authorization: `Bearer ${old.token}` } })).status).toBe(204);
  await context.clearCookies();
  const next = await account();
  await signIn(context, next);
  await worker.evaluate(() => {
    const real = Date.now;
    Date.now = () => real() + 61_000; // the worker asks who's signed in at most once a minute
  });
  await tab.evaluate(() => history.pushState(null, "", `${location.href}&start=25`)); // LinkedIn moves on without a load
  await expect.poll(names, { timeout: 15_000 }).toContain("75/100 · Tailor with Rayume");
  await expect.poll(names).toContain("Fit with your resume: 75/100");
  expect((await names()).filter((n) => n!.includes("91/100"))).toEqual([]);
  await expect(page.getByRole("img", { name: /75/ })).toBeVisible();
  await page.getByRole("button", { name: /^Your account/ }).click();
  await expect(page.getByText(next.email)).toBeVisible();
  expect(await worker.evaluate(async () => Object.keys(await chrome.storage.local.get(null)).filter((k) => k.startsWith("fits:")).length)).toBe(1);
});
