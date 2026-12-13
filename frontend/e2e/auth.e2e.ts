import { expect, test } from "@playwright/test";
import { logIn, signUp } from "./helpers";

test("sign up, reload on the refresh cookie, sign out, sign back in", async ({ page }) => {
  const user = await signUp(page);

  // the access token lives in memory only: a reload must come back through the /auth refresh cookie
  await page.goto("/resumes");
  await page.reload();
  await expect(page.getByRole("button", { name: `Your account, ${user.name}` })).toBeVisible();

  await page.getByRole("button", { name: `Your account, ${user.name}` }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  // signed out for real: a private page sends you back to sign in
  await page.goto("/resumes");
  await expect(page).toHaveURL(/\/login/);

  await logIn(page, user);
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole("button", { name: `Your account, ${user.name}` })).toBeVisible();
});

test("a wrong password is refused", async ({ page }) => {
  const user = await signUp(page);
  await page.context().clearCookies();
  await logIn(page, { ...user, password: "not-the-password" });
  await expect(page.getByRole("alert").filter({ hasText: /password/i })).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
