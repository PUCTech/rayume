import { expect, test } from "@playwright/test";
import { logIn, logSize, open, resetCode, signUp } from "./helpers";

// Settings → Account and data (docs/design/README.md, Settings): a row per topic, each its own page

test("the password changes in settings with the current one, and signing in takes the new one", async ({ page }) => {
  const user = await signUp(page);
  await open(page, "/settings/account");
  await page.getByRole("link", { name: /Change your password/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Change your password" })).toBeVisible();

  await page.getByLabel("Current password").fill("not-the-one-1");
  await page.getByLabel("New password").fill("a-brand-new-pass");
  await page.getByLabel("Confirm password").fill("a-brand-new-pass");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("That's not your current password.")).toBeVisible();

  await page.getByLabel("Current password").fill(user.password);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();

  await page.getByRole("button", { name: /Your account/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL(/\/login/);
  await logIn(page, { email: user.email, password: "a-brand-new-pass" });
  await expect(page).not.toHaveURL(/\/login/);
});

test("a forgotten password is replaced by an emailed code, on the same page", async ({ page }) => {
  const user = await signUp(page);
  await open(page, "/settings/account/password");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/settings\/account\/password$/);
  const before = await logSize();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByLabel("Code from the email").fill("000000");
  await page.getByLabel("New password").fill("set-by-the-code");
  await page.getByLabel("Confirm password").fill("set-by-the-code");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("That code isn't right, or it expired.")).toBeVisible();
  await page.getByLabel("Code from the email").fill(await resetCode(before, user.email));
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  // back to the current-password form, which now takes the new one
  await expect(page.getByLabel("Current password")).toBeVisible();
  await page.getByRole("button", { name: /Your account/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL(/\/login/);
  await logIn(page, { email: user.email, password: "set-by-the-code" });
  await expect(page).not.toHaveURL(/\/login/);
});

test("an account without a password sets one here by an emailed code, never by the session alone", async ({ page }) => {
  const user = await signUp(page);
  // as an account made with GitHub, Google or LinkedIn reads from GET /me
  await page.route(/\/me$/, async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const res = await route.fetch();
    await route.fulfill({ response: res, json: { ...(await res.json()), has_password: false } });
  });
  await open(page, "/settings/account");
  await page.getByRole("link", { name: /Set a password/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Set a password" })).toBeVisible();
  await expect(page.getByLabel("Current password")).toHaveCount(0);
  const before = await logSize();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByLabel("Code from the email").fill(await resetCode(before, user.email));
  await page.getByLabel("New password").fill("first-password-1");
  await page.getByLabel("Confirm password").fill("first-password-1");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Password set/)).toBeVisible();
  await expect(page).toHaveURL(/\/settings\/account\/password$/);
});

test("deleting waits for the username, and the other topics open their own pages", async ({ page }) => {
  const user = await signUp(page);
  await open(page, "/settings/account/delete");
  const remove = page.getByRole("button", { name: "Delete account" });
  await expect(remove).toBeDisabled();
  await page.getByLabel(/Type your username/).fill(user.username);
  await expect(remove).toBeEnabled();
  for (const [row, title] of [["Sign-in methods", "Sign-in methods"], ["Devices", "Devices"], ["Download your data", "Download your data"]]) {
    await open(page, "/settings/account");
    await page.getByRole("link", { name: new RegExp(row) }).click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  }
});
