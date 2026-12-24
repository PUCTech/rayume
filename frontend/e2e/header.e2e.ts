import { expect, test, type Page } from "@playwright/test";
import { open, signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const header = (page: Page) => page.getByRole("banner");
const signIn = (page: Page) => header(page).getByRole("link", { name: "Sign in" });
const start = (page: Page) => header(page).getByRole("link", { name: "Start free" });
const yours = (page: Page) => header(page).getByRole("link", { name: "Your home" });
const photo = (page: Page) => header(page).getByRole("link", { name: "Your home, Test User" });

const scripts = /\/_next\/.*\.js(\?|$)/;
// the page as the server sent it: none of its script files arrive, so React never runs
async function firstPaint(page: Page) {
  await page.route(scripts, (r) => r.abort());
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await page.unroute(scripts);
}

test("signed in, a reload never shows the sign-in links, even when the session has ended", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await signUp(page);

  await firstPaint(page);
  await expect(yours(page)).toBeVisible();
  await expect(signIn(page)).toBeHidden();
  await expect(start(page)).toBeHidden();

  let answer = () => {};
  const held = new Promise<void>((ok) => (answer = ok));
  await page.route("**/auth/refresh", async (r) => {
    await held;
    await r.continue();
  });
  const asked = page.waitForRequest("**/auth/refresh");
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await asked;
  await expect(yours(page)).toBeVisible();
  await expect(start(page)).toBeHidden();
  const before = await yours(page).boundingBox();
  answer();
  await expect(photo(page)).toBeVisible();
  expect(await photo(page).boundingBox()).toEqual(before);
  await page.unroute("**/auth/refresh");

  await page.route("**/auth/refresh", (r) => r.abort());
  const failed = page.waitForEvent("requestfailed", (r) => r.url().endsWith("/auth/refresh"));
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await failed;
  await expect(yours(page)).toBeVisible();
  await expect(start(page)).toBeHidden();
  await page.unroute("**/auth/refresh");

  await page.context().clearCookies();
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await expect(signIn(page)).toBeVisible();
  await expect(start(page)).toBeVisible();
  await expect(yours(page)).toBeHidden();
  await firstPaint(page);
  await expect(signIn(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("signed out, the sign-in links are there at once, and again after signing out", async ({ page }) => {
  await firstPaint(page);
  await expect(signIn(page)).toBeVisible();
  await expect(start(page)).toBeVisible();
  await expect(yours(page)).toBeHidden();

  await signUp(page);
  await open(page, "/resumes");
  await page.getByRole("button", { name: /Your account$/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await firstPaint(page);
  await expect(signIn(page)).toBeVisible();
  await expect(yours(page)).toBeHidden();
});

test("the phone menu lists Sign in only when signed out", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/?lang=en");
  const menu = page.locator("#site-menu");
  await header(page).getByRole("button", { name: "Menu" }).click();
  await expect(menu.getByRole("link", { name: "Sign in" })).toBeVisible();

  await signUp(page);
  await page.route("**/auth/refresh", (r) => r.abort());
  await open(page, "/?lang=en");
  await header(page).getByRole("button", { name: "Menu" }).click();
  await expect(menu.getByRole("link", { name: "Pricing" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Sign in" })).toBeHidden();
});
