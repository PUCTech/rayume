import { expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

// the forms are client components: a click before hydration is lost, so wait until the page's first calls are done
export const open = (page: Page, path: string) => page.goto(path, { waitUntil: "networkidle" });

export const CV = "Software engineering intern, Acme, 2024. Built an internal dashboard in React.";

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
  await expect(page).toHaveURL(/\/onboarding\/cv$/);
  return user;
}

export async function logIn(page: Page, user: { email: string; password: string }) {
  await open(page, "/login");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Password" }).fill(user.password);
  await page.getByRole("button", { name: /^(Sign in|Log in)$/ }).click();
}

// sign-up, then onboarding from a pasted CV to its first resume, which ends on /resumes
export async function onboard(page: Page) {
  const user = await signUp(page);
  await page.getByRole("textbox", { name: "Or paste it" }).fill(CV);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Here's what we found" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Pick a look" })).toBeVisible();
  await page.getByRole("button", { name: /^Write it in / }).click();
  // Gemini writes it (faked); the sheet gets its tick, then drops into /resumes
  await expect(page.getByRole("status").filter({ hasText: "Your resume is ready" })).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/resumes$/, { timeout: 10_000 });
  return user;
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
