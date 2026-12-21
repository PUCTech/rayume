import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

// The landing hero (app/[lang]/(home)/hero/): the headline, both actions, and Lucas's resume with a switcher of jobs
// that rewrites it for each one. It tours the jobs, rests on Nubank and starts over; reduced motion stays on Nubank.

const hero = (page: Page) => page.locator("section").first();
const jobs = (page: Page) => hero(page).getByRole("group", { name: "Tailor Lucas's resume to a job" });
// other sections show Lucas's bullets too, so look inside the hero only
const bullet = (page: Page, text: string) => hero(page).getByRole("listitem").filter({ hasText: text });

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
  await expect(hero(page).getByRole("group", { name: "Adaptar o currículo do Lucas a uma vaga" })).toBeVisible();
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
  await expect(jobs(page).getByRole("button", { name: "Stripe" })).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
  await expect(jobs(page).getByRole("button", { name: "Nubank" })).toHaveAttribute("aria-pressed", "true", { timeout: 8_000 });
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

// CI has no graphics card, so this is also what every test above runs on; the 3D stage replaces it on a real one
test("without the 3D stage, the versions follow the hero as a section", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  await expect(page.getByRole("heading", { name: "One Master Resume becomes a version for every job." })).toBeVisible();
  await expect(page.getByRole("list", { name: "Versions" }).getByRole("listitem")).toHaveCount(4);
});
