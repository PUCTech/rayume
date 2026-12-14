import { expect, test } from "@playwright/test";

// The live site, signed in as the smoke account (docs/backend/architecture/smoke-tests.md). Read-only.
const email = process.env.SMOKE_EMAIL!;
const password = process.env.SMOKE_PASSWORD!;

test("the landing renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the smoke account signs in and sees its resumes", async ({ page }) => {
  // fails rather than skips: a check that never runs looks the same as one that passes
  expect(email && password, "SMOKE_EMAIL and SMOKE_PASSWORD").toBeTruthy();
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto("/resumes", { waitUntil: "networkidle" });
  // the home greets by name ("Good afternoon, …"), so any h1 means the signed-in page rendered
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // sign out, so each run doesn't leave a session behind
  await page.getByRole("button", { name: /^Your account/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
});
