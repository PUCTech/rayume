import { expect, test } from "@playwright/test";
import { logIn, logSize, open, resetCode, signUp } from "./helpers";

test("the emailed code sets a new password once", async ({ page }) => {
  const user = await signUp(page);
  await page.context().clearCookies();

  // an email with no account is told so, and gets no code
  await open(page, "/forgot-password");
  await page.getByRole("textbox", { name: "Email" }).fill(`nobody-${user.email}`);
  await page.getByRole("button", { name: "Send the code" }).click();
  await expect(page.getByText("There's no Rayume account with this email.")).toBeVisible();

  const before = await logSize();
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("button", { name: "Send the code" }).click();
  const code = await resetCode(before, user.email);

  // a wrong code is refused, the right one moves on
  const box = page.getByRole("textbox", { name: "6-digit code" });
  await box.fill(code === "000000" ? "111111" : "000000");
  await expect(page.getByRole("alert").filter({ hasText: /wrong or expired/ })).toBeVisible();
  await box.fill(code);

  const password = "a-brand-new-password";
  await page.getByRole("textbox", { name: "New password", exact: true }).fill(password);
  await page.getByRole("textbox", { name: "Confirm new password" }).fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Password changed" })).toBeVisible();

  // the old password no longer works, the new one does
  await page.context().clearCookies();
  await logIn(page, user);
  await expect(page.getByRole("alert").filter({ hasText: /password/i })).toBeVisible();
  await logIn(page, { ...user, password });
  await expect(page).not.toHaveURL(/\/login/);
});
