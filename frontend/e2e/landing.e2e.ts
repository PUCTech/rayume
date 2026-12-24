import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

// The landing's hero, and the section under it where one line of Lucas's resume is reworded for four jobs
// (sections/tailor.tsx): it goes round them on its own, a pick stops it, and reduced motion stays on Nubank.

const hero = (page: Page) => page.locator("section").first();
const tailor = (page: Page) => page.locator("#tailoring");
const jobs = (page: Page) => tailor(page).getByRole("group", { name: "Tailor Lucas's resume to a job" });
// other sections show Lucas's bullets too, so look inside this one only
const bullet = (page: Page, text: string) => tailor(page).getByRole("listitem").filter({ hasText: text });

test("the hero shows the headline and both actions", async ({ page }) => {
  await open(page, "/?lang=en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your resume, rewritten for every job.");
  await expect(hero(page).getByRole("link", { name: "Build my resume" })).toHaveAttribute("href", "/signup");
  await expect(hero(page).getByRole("link", { name: "See the templates" })).toHaveAttribute("href", "/templates");
});

test("the hero is in Portuguese too", async ({ page }) => {
  await open(page, "/?lang=pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seu currículo, reescrito para cada vaga.");
  await expect(page.getByRole("link", { name: "Criar meu currículo" }).first()).toBeVisible();
  await expect(tailor(page).getByRole("group", { name: "Adaptar o currículo do Lucas a uma vaga" })).toBeVisible();
});

test("picking a job rewords the resume for it and stops the tour", async ({ page }) => {
  await open(page, "/?lang=en");
  const ifood = jobs(page).getByRole("button", { name: "iFood" });
  await ifood.click();
  await expect(ifood).toHaveAttribute("aria-pressed", "true");
  await expect(bullet(page, "Built event-driven Go and PostgreSQL services for a platform used by 1,200 clinics")).toBeVisible();
  await page.waitForTimeout(5_000);
  await expect(ifood).toHaveAttribute("aria-pressed", "true");
});

test("on its own it goes round the jobs and starts over", async ({ page }) => {
  await open(page, "/?lang=en");
  await jobs(page).scrollIntoViewIfNeeded(); // it only plays on screen
  for (const name of ["iFood", "Stripe", "VTEX", "Nubank"]) await expect(jobs(page).getByRole("button", { name })).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });
});

test("with reduced motion the resume stays on Nubank", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  await expect(bullet(page, "Shipped Go and PostgreSQL services for a scheduling platform used by 1,200 clinics")).toBeVisible();
  await jobs(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(5_000);
  await expect(jobs(page).getByRole("button", { name: "Nubank" })).toHaveAttribute("aria-pressed", "true");
});

test("with reduced motion the hero is fully shown, not left at its first frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  // toBeVisible counts opacity 0 as visible, so read the opacity itself
  const h1 = page.getByRole("heading", { level: 1 }).locator("span").first();
  await expect.poll(() => h1.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect.poll(() => page.getByRole("link", { name: "Build my resume" }).first().evaluate((el) => getComputedStyle(el.parentElement!).opacity)).toBe("1");
});

// the pages are a picture: they must never take a click meant for the page, nor be announced
test("the hero's pages are decoration, and a click on it leaves the page working", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, "/?lang=en");
  const pages = hero(page).locator("canvas");
  await expect(pages).toHaveAttribute("aria-hidden", "true");
  await expect.poll(() => pages.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await hero(page).click({ position: { x: 40, y: 400 } });
  await hero(page).getByRole("link", { name: "See the templates" }).click();
  await expect(page).toHaveURL(/\/templates/);
  expect(errors).toEqual([]);
});

test("an edit tool changes one line, and undo puts it back", async ({ page }) => {
  await open(page, "/?lang=en");
  const tool = page.getByRole("button", { name: "Result first" });
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeEnabled();
  await page.waitForTimeout(4_000);
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  await undo.click();
  await expect(undo).toBeDisabled();
});

test("a template can be picked from the row", async ({ page }) => {
  await open(page, "/?lang=en");
  const row = page.getByRole("group", { name: "Try a template on Lucas's resume" });
  const next = row.getByRole("button", { name: /^Show / }).nth(1);
  await next.focus();
  await next.press("Enter");
  await expect(next).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(3_000);
  await expect(next).toHaveAttribute("aria-pressed", "true");
});
