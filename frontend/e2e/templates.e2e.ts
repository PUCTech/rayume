import { expect, test, type Page } from "@playwright/test";
import { onboard } from "./helpers";

// not networkidle: Next keeps its prefetch of /templates streaming (language.e2e.ts)
const open = (page: Page, path: string) => page.goto(path);

test("the drawer goes from one template to the next, and signed out it offers sign-up with the template kept", async ({ page }) => {
  await open(page, "/templates");
  const drawer = page.getByRole("dialog");
  // the first of the grid
  await page.locator('a[href="/templates/jake"]').first().click({ position: { x: 40, y: 40 } });
  const name = drawer.getByRole("heading", { level: 1 });
  await expect(name).toHaveText("Jake's Resume");
  await expect(drawer.getByRole("link", { name: "Use this template" })).toHaveAttribute("href", "/signup?template=jake");
  await expect(drawer.getByRole("button", { name: "Previous template" })).toBeDisabled();
  await drawer.getByRole("button", { name: "Next template" }).click();
  await expect(name).not.toHaveText("Jake's Resume");
  await expect(page).not.toHaveURL(/\/jake$/);
  await page.keyboard.press("ArrowLeft");
  await expect(name).toHaveText("Jake's Resume");
  // one step back, however many templates were seen
  await drawer.getByRole("button", { name: "Close" }).click();
  await expect(page).toHaveURL(/\/templates$/);
  // the account you already have comes back to the template
  await open(page, "/signup?template=clean-resume");
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?redirect_to=%2Ftemplates%2Fclean-resume");
});

test("signed in, a template previews your resume, switches one you have and starts a new one", async ({ page }) => {
  await onboard(page);
  // sign-up's link, followed by someone with an account
  await page.goto("/signup?template=clean-resume");
  await expect(page).toHaveURL(/\/templates\/clean-resume$/);
  // an Overleaf import Rayume can fill is kept the same way
  await page.goto("/signup?template=rover-resume");
  await expect(page).toHaveURL(/\/templates\/rover-resume$/);

  // the grid's cards are filled with your resume, and so is the template you open, without asking
  const live = page.waitForRequest((r) => r.url().endsWith("/renders/live") && r.postDataJSON().template === "clean-resume");
  await open(page, "/templates");
  await expect(page.getByRole("img", { name: "Your resume in the Jake's Resume template" })).toBeVisible({ timeout: 20_000 });
  await open(page, "/templates/clean-resume");
  const sent = (await live).postDataJSON();
  expect(sent.template).toBe("clean-resume");
  expect(sent.tex).toContain("Test User");
  await page.getByRole("button", { name: "Show the sample" }).click();
  await expect(page.getByRole("button", { name: "Preview my resume" })).toBeVisible();

  await page.getByRole("button", { name: "Switch My resume to Clean Resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  await open(page, "/templates/clean-resume");
  await expect(page.getByRole("button", { name: /My resume.*Uses it/ })).toBeDisabled();

  await open(page, "/templates/sde-template-sharath");
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/resumes\/new\?choose=&template=sde-template-sharath$/);
  const made = page.waitForRequest((r) => r.url().endsWith("/resumes") && r.method() === "POST");
  await page.getByRole("button", { name: /^Everything/ }).click();
  expect((await made).postDataJSON().template).toBe("sde-template-sharath");
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 20_000 });
});

test("the gallery typesets four templates at once, the first in the grid first", async ({ page }) => {
  await onboard(page);
  await page.setViewportSize({ width: 1280, height: 1600 }); // two rows on screen
  const asked: string[] = [];
  let free = () => {};
  const held = new Promise<void>((ok) => (free = ok));
  await page.route("**/renders/live", async (route) => {
    const sent = route.request().postDataJSON();
    if (sent) asked.push(sent.template);
    await held;
    await route.continue();
  });
  await open(page, "/templates");
  await expect.poll(() => asked.length).toBe(4);
  await page.waitForTimeout(500); // a fifth would have been asked by now
  expect([...asked].sort()).toEqual(["altacv", "awesome", "jake", "moderncv"]);
  free();
  await expect(page.getByRole("img", { name: "Your resume in the Classic template" })).toBeVisible({ timeout: 20_000 });
});
