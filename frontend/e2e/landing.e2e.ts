import { expect, test } from "@playwright/test";
import { open } from "./helpers";

// The landing hero (app/[lang]/(home)/hero/): the headline, both actions, and the product window playing a
// tailoring to its end. Reduced motion skips straight to the finished window.

test("the hero shows the headline and both actions", async ({ page }) => {
  await open(page, "/?lang=en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your resume, rewritten for every job.");
  const main = page.locator("section").first();
  await expect(main.getByRole("link", { name: "Build my resume" })).toHaveAttribute("href", "/signup");
  await expect(main.getByRole("link", { name: "See the templates" })).toHaveAttribute("href", "/templates");
});

test("the hero is in Portuguese too", async ({ page }) => {
  await open(page, "/?lang=pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seu currículo, reescrito para cada vaga.");
  await expect(page.getByRole("link", { name: "Criar meu currículo" }).first()).toBeVisible();
});

test("the demo tailors the resume and ends ready to send", async ({ page }) => {
  await open(page, "/?lang=en");
  const demo = page.getByRole("img", { name: /tailoring Lucas Mendes's resume/ });
  await demo.scrollIntoViewIfNeeded();
  // the whole story runs in about five seconds
  await expect(page.getByText("Ready to send", { exact: true })).toBeVisible({ timeout: 12_000 });
  await expect(page.getByText("92%", { exact: true })).toBeVisible();
  // and it can be watched again
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText("Ready to send", { exact: true })).toBeHidden();
});

test("with reduced motion the demo is already finished", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  await expect(page.getByText("Ready to send", { exact: true })).toBeVisible({ timeout: 3_000 });
  await expect(page.getByRole("button", { name: "Play again" })).toHaveCount(0);
});

test("with reduced motion the hero is fully shown, not left at its first frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/?lang=en");
  // toBeVisible counts opacity 0 as visible, so read the opacity itself
  const h1 = page.getByRole("heading", { level: 1 }).locator("span").first();
  await expect.poll(() => h1.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect.poll(() => page.getByRole("link", { name: "Build my resume" }).first().evaluate((el) => getComputedStyle(el.parentElement!).opacity)).toBe("1");
});
