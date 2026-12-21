import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

// The landing's first two sections: the hero (hero/hero.tsx: the headline and both actions over a world that is only
// decoration) and Lucas's resume with a switcher of jobs that rewrites it for each one (sections/tailor.tsx). It tours the jobs, rests on Nubank and starts over; reduced motion stays on Nubank.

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

test("picking a job rewrites the resume for it", async ({ page }) => {
  await open(page, "/?lang=en");
  const ifood = jobs(page).getByRole("button", { name: "iFood" });
  await ifood.click();
  await expect(ifood).toHaveAttribute("aria-pressed", "true");
  await expect(bullet(page, "Built event-driven Go and PostgreSQL services for a platform used by 1,200 clinics")).toBeVisible();
  // the Master Resume is the untailored wording, and a pick stops the tour
  const master = jobs(page).getByRole("button", { name: /^Master/ });
  await master.click();
  await expect(bullet(page, "Built backend services for a scheduling platform in Go and PostgreSQL")).toBeVisible();
  await page.waitForTimeout(4_000);
  await expect(master).toHaveAttribute("aria-pressed", "true");
});

test("on its own it tours the jobs, rests on Nubank, then starts over", async ({ page }) => {
  await open(page, "/?lang=en");
  await jobs(page).scrollIntoViewIfNeeded(); // it only plays on screen
  await expect(jobs(page).getByRole("button", { name: "Stripe" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await expect(jobs(page).getByRole("button", { name: "Nubank" })).toHaveAttribute("aria-pressed", "true", { timeout: 12_000 });
  await expect(bullet(page, "Shipped Go and PostgreSQL services for a scheduling platform used by 1,200 clinics")).toBeVisible();
  // the rest on Nubank, then the tour loops back to the Master Resume
  await expect(jobs(page).getByRole("button", { name: "Master Resume" })).toHaveAttribute("aria-pressed", "true", { timeout: 8_000 });
});

test("with reduced motion the resume is already tailored to Nubank", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  await expect(jobs(page).getByRole("button", { name: "Nubank" })).toHaveAttribute("aria-pressed", "true", { timeout: 3_000 });
  await expect(bullet(page, "Shipped Go and PostgreSQL services for a scheduling platform used by 1,200 clinics")).toBeVisible();
});

test("with reduced motion the hero is fully shown, not left at its first frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  // toBeVisible counts opacity 0 as visible, so read the opacity itself
  const h1 = page.getByRole("heading", { level: 1 }).locator("span").first();
  await expect.poll(() => h1.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect.poll(() => page.getByRole("link", { name: "Build my resume" }).first().evaluate((el) => getComputedStyle(el.parentElement!).opacity)).toBe("1");
});

// the world is a background: it must never take a click meant for the page, nor be announced
test("the hero's world is decoration, and a click on it leaves the page working", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, "/?lang=en");
  const world = hero(page).locator("canvas");
  await expect(world).toHaveAttribute("aria-hidden", "true");
  await expect.poll(() => world.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await hero(page).click({ position: { x: 40, y: 400 } });
  await hero(page).getByRole("link", { name: "See the templates" }).click();
  await expect(page).toHaveURL(/\/templates/);
  expect(errors).toEqual([]);
});
