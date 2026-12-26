import { expect, test, type Page } from "@playwright/test";
import { onboard, open } from "./helpers";
import { api } from "./stack";

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

async function call(page: Page, method: string, path: string, data?: object) {
  const { access_token } = await (await page.request.post(`${api}/auth/refresh`)).json();
  const res = await page.request.fetch(`${api}${path}`, { method, data, headers: { Authorization: `Bearer ${access_token}` } });
  expect(res.ok(), `${method} ${path}: ${res.status()}`).toBe(true);
  return res.status() === 204 ? null : res.json();
}

const saveJob = async (page: Page, company: string) =>
  (await call(page, "POST", "/job-postings", { title: "Frontend intern", company, description: "We want React and TypeScript." })).public_id as string;

test("the bell says what's due, once, and lets go of what was dealt with", async ({ page }) => {
  await onboard(page);
  const bell = page.getByRole("button", { name: /^Notifications/ });
  await bell.click();
  await expect(page.getByText("Nothing due.")).toBeVisible();
  await page.keyboard.press("Escape");

  const quiet = await saveJob(page, "Globex");
  await call(page, "PATCH", `/job-postings/${quiet}`, { stage: "applied", applied_on: inDays(-8) });
  const met = await saveJob(page, "Initech");
  await call(page, "POST", "/calendar/events", { job_posting_id: met, kind: "interview", starts_at: new Date(`${inDays(1)}T14:00`).toISOString() });
  await open(page, "/home");

  await expect(bell).toHaveAccessibleName("Notifications, 2 new");
  await bell.click();
  const panel = page.getByRole("dialog", { name: "Notifications" });
  await expect(panel.getByRole("link", { name: /^Time to follow up: Globex.*applied 8 days ago.*New/ })).toBeVisible();
  await expect(bell).toHaveAccessibleName("Notifications");
  await panel.getByRole("link", { name: /^Interview tomorrow: Initech/ }).click();
  await expect(page).toHaveURL(new RegExp(`/prep/${met}$`));
  await expect(panel).toBeHidden();

  // seen on every device, and still listed until it's dealt with
  await open(page, "/home");
  await expect(bell).toHaveAccessibleName("Notifications");
  await call(page, "DELETE", `/calendar/follow-ups/${quiet}`);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await bell.click();
  await expect(panel.getByRole("link")).toHaveCount(1);
});

test("reminder emails can be turned off in Settings, and from an email's link", async ({ page }) => {
  await onboard(page);
  await open(page, "/settings/account");
  const on = page.getByRole("switch", { name: "Reminder emails" });
  await expect(on).toBeChecked();
  await on.click();
  await expect(on).not.toBeChecked();
  await open(page, "/settings/account");
  await expect(on).not.toBeChecked();

  await open(page, "/unsubscribe#token=nobodys");
  await expect(page.getByText("This link doesn't work anymore.")).toBeVisible();
  await page.route(`${api}/reminders/unsubscribe/good`, (r) => r.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": new URL(page.url()).origin, "Access-Control-Allow-Credentials": "true" } }));
  await page.goto("about:blank");
  await page.goto("/unsubscribe#token=good");
  await expect(page.getByText("You won't get reminder emails anymore.")).toBeVisible();
  await expect(page).toHaveURL(/\/unsubscribe$/);
});
