import { expect, test } from "@playwright/test";
import { logIn, open, signUp } from "./helpers";

test("sign up, reload on the refresh cookie, sign out, sign back in", async ({ page }) => {
  const user = await signUp(page);
  // the button's name is what it shows (first name, plan) and then "Your account"
  const account = page.getByRole("button", { name: new RegExp(`^.*${user.name.split(" ")[0]} · Free.*Your account$`) });

  // the access token lives in memory only: a reload must come back through the /auth refresh cookie
  await page.goto("/resumes");
  await page.reload();
  await expect(account).toBeVisible();

  await account.click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  // signed out for real: a private page sends you back to sign in
  await page.goto("/resumes");
  await expect(page).toHaveURL(/\/login/);

  await logIn(page, user);
  await expect(page).not.toHaveURL(/\/login/);
  await expect(account).toBeVisible();
});

test("a wrong password is refused", async ({ page }) => {
  const user = await signUp(page);
  await page.context().clearCookies();
  await logIn(page, { ...user, password: "not-the-password" });
  await expect(page.getByRole("alert").filter({ hasText: /password/i })).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

for (const lang of ["en", "pt-br"])
  test(`sign in fits a laptop's window without scrolling, in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page, `/login?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang === "en" ? "en" : "pt-BR");
    // the passkey button counts, where the browser has it
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);
  });
