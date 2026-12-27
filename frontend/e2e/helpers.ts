import { expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { api } from "./stack";

// the forms are client components: a click before hydration is lost, so wait until the page's first calls are done
export async function open(page: Page, path: string) {
  // `next start` lets the browser serve a prefetch stale and refresh it behind (Vercel doesn't), and Playwright counts
  // that refresh as a call that never ends. A routed request skips the browser's cache
  if (!uncached.has(page)) await page.route(/[?&]_rsc=/, (r) => r.continue().catch(() => {}));
  uncached.add(page);
  return page.goto(path, { waitUntil: "networkidle" });
}
const uncached = new WeakSet<Page>();

export const CV = "Student who builds web apps.\nSoftware engineering intern, Acme, 2024. Built an internal dashboard in React.";

// a fresh account per test, so specs run in parallel on one database
export function newUser() {
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  return { email: `e2e-${id}@example.com`, username: `e2e${id}`, password: "correct-horse-battery", name: "Test User" };
}

export async function signUp(page: Page, user = newUser()) {
  await open(page, "/signup");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: /^Username/ }).fill(user.username);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("textbox", { name: /^Password/ }).fill(user.password);
  await page.getByRole("textbox", { name: "Confirm password" }).fill(user.password);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("textbox", { name: "What should we call you?" }).fill(user.name);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  return user;
}

export async function logIn(page: Page, user: { email: string; password: string }) {
  await open(page, "/login");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Password" }).fill(user.password);
  await page.getByRole("button", { name: /^(Sign in|Log in)$/ }).click();
}

// the links step, right after a CV (or no CV) is handed over: nothing is read before it
export async function noLinks(page: Page) {
  await expect(page.getByRole("heading", { name: "Where can people find you?" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: /^(Continue|Read my CV)$/ }).click();
}

// onboarding's first card: a CV pasted instead of dropped, and no links to add
export async function pasteCv(page: Page, cv: string) {
  await page.getByRole("button", { name: "Paste it or say it" }).click();
  await page.getByRole("textbox", { name: "Paste it or say it" }).fill(cv);
  await page.getByRole("button", { name: "Continue" }).click();
  await noLinks(page);
}

// where they are and what they're going for, asked while the CV is read
export async function aboutYou(page: Page) {
  await page.getByRole("radio", { name: "Student", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What are you going for?" })).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();
}

// sign-up, then onboarding from a pasted CV straight to the Master Resume, which ends on /resumes
export async function onboard(page: Page) {
  const user = await signUp(page);
  await pasteCv(page, CV);
  await aboutYou(page);
  await expect(page.getByRole("heading", { name: /it's already a resume/ })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Save my resume" }).click();
  // the page gets its tick, then drops into /resumes
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/resumes(\?new=\w+)?$/, { timeout: 10_000 });
  return user;
}

// a resume beside the master, from everything they've done
export async function makeResume(page: Page, title = "My resume") {
  const { access_token } = await (await page.request.post(`${api}/auth/refresh`)).json();
  const res = await page.request.post(`${api}/resumes`, { headers: { Authorization: `Bearer ${access_token}` }, data: { title, template: "classic" } });
  expect(res.status()).toBe(201);
  return (await res.json()) as { public_id: string };
}

// the API logs the reset code, with whom it's for, when RESEND_API_KEY is unset on localhost (playwright.config.ts);
// by email, since tests running side by side all write to the one log
export async function resetCode(after: number, email: string): Promise<string> {
  for (let i = 0; i < 50; i++) {
    // the CLI's logger colours what it prints: strip those codes before reading it
    const log = (await readFile(".e2e/api.log", "utf8"))
      .slice(after)
      .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "")
      .replace(/\x1b\[[0-9;]*m/g, "");
    // sign-ups log their verify-email link the same way; only a bare 6-digit code is the reset one
    const codes = [...log.matchAll(new RegExp(`${email.replace(/[.+]/g, "\\$&")}'s goes here: (\\d{6})\\b`, "g"))];
    if (codes.length) return codes.at(-1)![1];
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("no reset code in .e2e/api.log");
}

export const logSize = async () => (await readFile(".e2e/api.log", "utf8")).length;

export async function inPortuguese(page: Page) {
  await open(page, "/settings/languages/display");
  await page.getByRole("radio", { name: /Portugu/ }).check();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
}
