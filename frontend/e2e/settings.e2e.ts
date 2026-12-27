import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { logIn, logSize, onboard, open, resetCode, signUp } from "./helpers";
import { api } from "./stack";

// Settings → Account and data (docs/design/SYSTEM.md, Settings): a row per topic, each its own page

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

test("a deleted account comes back by signing in, and says so", async ({ page }) => {
  const user = await signUp(page);
  await open(page, "/settings/account/delete");
  await expect(page.getByText("Sign in again within 30 days")).toBeVisible();
  await page.getByLabel(/Type your username/).fill(user.username);
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await logIn(page, user);
  await expect(page.getByText("Your account is back. It won't be erased.")).toBeVisible();
  // said once
  await open(page, "/settings/account");
  await expect(page.getByText("Your account is back.")).toHaveCount(0);
});

test("usage: an account from before it is asked once, and the switch turns it off", async ({ page }) => {
  await signUp(page);
  // as an account made before usage was in the Privacy Policy
  const token = page.waitForRequest((r) => r.url() === `${api}/me` && !!r.headers().authorization);
  await open(page, "/settings/account");
  const headers = { Authorization: (await token).headers().authorization };
  await page.request.patch(`${api}/me`, { headers, data: { preferences: { usage_events: null } } });
  await open(page, "/settings/account");
  const ask = page.getByRole("region", { name: "Can Rayume learn from how you use it?" }).filter({ visible: true });
  const usage = page.getByRole("switch", { name: /Share how you use Rayume/ });
  await expect(usage).not.toBeChecked();
  await ask.getByRole("button", { name: "Allow" }).click();
  await expect(ask).toHaveCount(0);
  await expect(usage).toBeChecked();
  await usage.click();
  await expect(usage).not.toBeChecked();
  await open(page, "/settings/account");
  await expect(ask).toHaveCount(0);
  await expect(usage).not.toBeChecked();
});

test("the download of your data has every version of a resume, and the chats", async ({ page }) => {
  await signUp(page);
  const token = page.waitForRequest((r) => r.url() === `${api}/me` && !!r.headers().authorization);
  await open(page, "/settings/account/data");
  const headers = { Authorization: (await token).headers().authorization };
  await page.request.post(`${api}/experiences`, { headers, data: { type: "professional", data: { title: "Intern", organization: "Acme", bullets: ["Built a dashboard"] } } });
  const made = await (await page.request.post(`${api}/resumes`, { headers, data: { title: "My resume", template: "classic" } })).json();
  const saved = await page.request.post(`${api}/resumes/${made.public_id}/versions`, { headers, data: { base_version: 1, content: { ...made.content, profile: { ...made.content.profile, summary: "A second version" } } } });
  expect(saved.status()).toBe(201);
  await page.request.put(`${api}/chats/aaaaaaaaaaaa`, { headers, data: { messages: [{ id: "m1", role: "user", text: "I ran the robotics club" }] } });

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(data.resumes[0].versions.map((v: { version: number }) => v.version)).toEqual([2, 1]);
  expect(data.resumes[0].versions[0].content.profile.summary).toBe("A second version");
  expect(data.chats[0].messages[0].text).toBe("I ran the robotics club");
  expect(data.devices).toHaveLength(1);
});

test("new resumes open with a summary only while the switch is on, and the text stays", async ({ page }) => {
  await onboard(page);
  await open(page, "/settings/profile");
  const text = page.getByRole("textbox", { name: "About you" });
  const opens = page.getByRole("switch", { name: "Open new resumes with a summary" });
  await expect(text).toHaveValue("Student who builds web apps.");
  await expect(opens).toBeChecked();
  const saved = page.waitForResponse((r) => r.url().endsWith("/me") && r.request().method() === "PATCH");
  await opens.click();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(opens).not.toBeChecked();
  await expect(text).toHaveValue("Student who builds web apps.");
});
