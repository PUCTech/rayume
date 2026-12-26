import { expect, test, type Page } from "@playwright/test";
import { logIn, open, signUp } from "./helpers";
import { api } from "./stack";

// a laptop with a fingerprint reader that always recognises its owner
async function fingerprintReader(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  return (isUserVerified: boolean) => cdp.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified });
}

async function patchMe(user: { email: string; password: string }, body: object) {
  const json = { "Content-Type": "application/json" };
  const { access_token } = await (await fetch(`${api}/auth/login`, { method: "POST", headers: json, body: JSON.stringify(user) })).json();
  await fetch(`${api}/me`, { method: "PATCH", headers: { ...json, Authorization: `Bearer ${access_token}` }, body: JSON.stringify(body) });
}

test("signing in offers a passkey, which then signs in by itself until it's removed", async ({ page }) => {
  const recognise = await fingerprintReader(page);
  const user = await signUp(page);
  await patchMe(user, { onboarded: true });
  await page.context().clearCookies();

  await logIn(page, user);
  await expect(page.getByRole("heading", { level: 1, name: "Skip the password next time" })).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
  await recognise(false);
  await page.getByRole("button", { name: "Create a passkey" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No passkey was created" })).toBeVisible();
  await recognise(true);
  await page.getByRole("button", { name: "Create a passkey" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Your passkey is ready" })).toBeVisible();
  await expect(page).toHaveURL(/\/home/);

  // no email typed, and where they were going survives
  await page.context().clearCookies();
  await open(page, "/login?redirect_to=/settings/account/sign-in");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveAccessibleDescription("Last used");
  await page.getByRole("button", { name: "Sign in with a passkey" }).click();
  await expect(page).toHaveURL(/\/settings\/account\/sign-in/);
  await expect(page.getByText(/last used/)).toBeVisible();
  // the device has one already
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByText("This device already has a passkey for your account.")).toBeVisible();
  await page.getByRole("button", { name: /^Remove the passkey/ }).click();
  await expect(page.getByText(/Passkey removed/)).toBeVisible();

  await page.context().clearCookies();
  await open(page, "/login");
  await expect(page.getByRole("button", { name: "Sign in with a passkey" })).toHaveAccessibleDescription("Last used");
  await page.getByRole("button", { name: "Sign in with a passkey" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "doesn't open any Rayume account" })).toBeVisible();
});

test("removing the passkey brings the offer back", async ({ page }) => {
  await fingerprintReader(page);
  const user = await signUp(page);
  await patchMe(user, { onboarded: true });
  await open(page, "/settings/account/sign-in");
  await page.evaluate(() => localStorage.setItem("rayume:passkey-asked", String(Date.now()))); // as the offer leaves it
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await page.getByRole("button", { name: /^Remove the passkey/ }).click();
  await expect(page.getByText(/Passkey removed/)).toBeVisible();
  await page.context().clearCookies();
  await logIn(page, user);
  await expect(page.getByRole("heading", { level: 1, name: "Skip the password next time" })).toBeVisible();
});

test("the offer in pt-BR, turned down once", async ({ page }) => {
  await fingerprintReader(page);
  const user = await signUp(page);
  await patchMe(user, { onboarded: true, language: "pt-BR" });
  const signIn = async () => {
    await page.context().clearCookies();
    await open(page, "/login?lang=pt-br&redirect_to=/settings/apps");
    await page.getByRole("textbox", { name: "Email" }).fill(user.email);
    await page.getByRole("textbox", { name: "Senha" }).fill(user.password);
    await page.keyboard.press("Enter");
  };
  await signIn();
  await expect(page.getByRole("heading", { level: 1, name: "Entre sem senha da próxima vez" })).toBeVisible();
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/settings\/apps/);
  const asked: string[] = [];
  page.on("framenavigated", (f) => asked.push(f.url()));
  await signIn();
  await expect(page).toHaveURL(/\/settings\/apps/);
  expect(asked.filter((u) => u.includes("/passkey"))).toEqual([]);
});

test("a provider is tagged as last used once it signed them in, not when they only left for it", async ({ page }) => {
  await page.route("**/auth/google?**", (r) => r.fulfill({ contentType: "text/html", body: "Google" }));
  const user = await signUp(page);
  const cookies = await page.context().cookies();
  await page.context().clearCookies();
  await open(page, "/login");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await expect(page.getByText("Google", { exact: true })).toBeVisible();
  await open(page, "/login");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveAccessibleDescription("Last used");
  await expect(page.getByText("Last used")).toHaveCount(1);
  // back from Google with a session
  await page.context().addCookies(cookies);
  await open(page, "/settings/account/sign-in");
  await expect(page.getByText(user.email).first()).toBeVisible();
  await page.context().clearCookies();
  await open(page, "/login");
  await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveAccessibleDescription("Last used");
  await expect(page.getByText("Last used")).toHaveCount(1);
});
