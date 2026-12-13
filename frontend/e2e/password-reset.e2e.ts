import { expect, test } from "@playwright/test";
import { logIn, logSize, open, resetLink, signUp } from "./helpers";

test("the reset link sets a new password once", async ({ page }) => {
  const user = await signUp(page);
  await page.context().clearCookies();

  const before = await logSize();
  await open(page, "/forgot-password");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("button", { name: /send/i }).click();
  const link = await resetLink(before);

  const password = "a-brand-new-password";
  await open(page, link);
  await page.getByRole("textbox", { name: /^New password/ }).fill(password);
  await page.getByRole("textbox", { name: "Confirm password" }).fill(password);
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(page).toHaveURL(/\/resumes|\/onboarding/);

  // the old password no longer works, the new one does
  await page.context().clearCookies();
  await logIn(page, user);
  await expect(page.getByRole("alert").filter({ hasText: /password/i })).toBeVisible();
  await logIn(page, { ...user, password });
  await expect(page).not.toHaveURL(/\/login/);

  // a spent link fails
  await page.context().clearCookies();
  await open(page, link);
  await page.getByRole("textbox", { name: /^New password/ }).fill("yet-another-password");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("yet-another-password");
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /link|expired|used/i })).toBeVisible();
});
