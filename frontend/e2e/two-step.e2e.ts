import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { logIn, logSize, open, resetCode, signUp } from "./helpers";
import { api } from "./stack";

// the link the sign-up email carries, logged like the codes
async function confirmEmail(page: Page, email: string) {
  const log = (await readFile(".e2e/api.log", "utf8")).replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "").replace(/\x1b\[[0-9;]*m/g, "").replace(/\s+/g, " ");
  const link = log.match(new RegExp(`${email.replace(/[.+]/g, "\\$&")}'s goes here: \\S*(/verify-email\\S*)`))![1];
  await open(page, link);
  await expect(page.getByText("Your email is confirmed")).toBeVisible();
}

test("a password sign-in asks for the emailed code once two-step is on", async ({ page }) => {
  const user = await signUp(page);
  await open(page, "/settings/account/sign-in");
  // not before the email is known to be theirs
  await expect(page.getByRole("switch", { name: "Two-step sign-in" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Email me the link" })).toBeVisible();

  await confirmEmail(page, user.email);
  await open(page, "/settings/account/sign-in");
  const toggle = page.getByRole("switch", { name: "Two-step sign-in" });
  await toggle.click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await page.getByLabel("Enter your password to turn it on").fill("not-the-one-1");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("That's not your password.")).toBeVisible();
  await page.getByLabel("Enter your password to turn it on").fill(user.password);
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("Two-step sign-in is on")).toBeVisible();
  await page.reload();
  await expect(toggle).toBeChecked();

  await page.context().clearCookies();
  const before = await logSize();
  await logIn(page, user);
  await expect(page.getByRole("heading", { level: 1, name: "Check your email" })).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
  const code = await resetCode(before, user.email);
  const box = page.getByRole("textbox", { name: "6-digit code" });
  await box.fill(code === "000000" ? "111111" : "000000");
  await expect(page.getByRole("alert").filter({ hasText: /wrong or expired/ })).toBeVisible();
  // back to the form and in again: the first code still works
  await page.getByRole("button", { name: "Use another email" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await page.getByRole("textbox", { name: "Password" }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await box.fill(code);
  await expect(page).not.toHaveURL(/\/login/);
});

test("the switch and the code page in pt-BR", async ({ page }) => {
  const user = await signUp(page);
  await confirmEmail(page, user.email);
  // signed in, the account's language wins over the page's
  const json = { "Content-Type": "application/json" };
  const { access_token } = await (await fetch(`${api}/auth/login`, { method: "POST", headers: json, body: JSON.stringify(user) })).json();
  await fetch(`${api}/me`, { method: "PATCH", headers: { ...json, Authorization: `Bearer ${access_token}` }, body: JSON.stringify({ language: "pt-BR" }) });
  await open(page, "/settings/account/sign-in?lang=pt-br");
  await page.getByRole("switch", { name: "Entrada em duas etapas" }).click();
  await page.getByLabel("Digite sua senha para ligar").fill(user.password);
  await page.getByRole("button", { name: "Ligar", exact: true }).click();
  await expect(page.getByText("Entrada em duas etapas ligada")).toBeVisible();

  await page.context().clearCookies();
  // where they were going survives the code
  await open(page, "/login?lang=pt-br&redirect_to=/settings/apps");
  const before = await logSize();
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Senha" }).fill(user.password);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Olhe seu email" })).toBeVisible();
  await page.getByRole("textbox", { name: "Código de 6 dígitos" }).fill(await resetCode(before, user.email));
  await expect(page).toHaveURL(/\/settings\/apps/);
});
