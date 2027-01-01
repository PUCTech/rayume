import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { aboutYou, onboard, open, pasteCv, signUp } from "./helpers";

// every pair must pass AA (docs/design/SYSTEM.md); axe checks what a machine can.
// With reduced motion every animation renders its final frame (docs/design/SYSTEM.md, Motion), so axe checks the page as
// it ends up. Without it, axe sometimes sampled /signup's story mid-fade (text at opacity 0.001) and failed on contrast.
test.use({ reducedMotion: "reduce" });
const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

const dark = (page: Page) => page.addInitScript(() => localStorage.setItem("rayume:theme", "dark"));
const publicPages = ["/", "/templates", "/templates/jake", "/pricing", "/resume-mcp", "/legal", "/legal/accessibility", "/login", "/signup", "/forgot-password"];

for (const path of [...publicPages, "/about", "/nowhere"]) {
  test(`${path} has no axe violations in dark mode`, async ({ page }) => {
    await dark(page);
    await open(page, path);
    // the 404 is drawn in the browser, where the <head> script doesn't run (run-late.tsx)
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect((await axe(page)).violations).toEqual([]);
  });
}

for (const path of publicPages) {
  test(`${path} has no axe violations`, async ({ page }) => {
    await open(page, path);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("onboarding has no axe violations", async ({ page }) => {
  await signUp(page);
  const clean = async (step: string) => {
    // Skip fades into Continue: the colours that count are the ones it ends on
    await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)));
    expect((await axe(page)).violations, step).toEqual([]);
  };
  await expect(page.getByRole("heading", { name: "Start with what you already have" })).toBeVisible();
  await clean("start");
  await pasteCv(page, "Software engineering intern, Acme [gaps]");
  await expect(page.getByRole("radio", { name: "Student", exact: true })).toBeVisible();
  await clean("stage");
  await aboutYou(page);
  await page.getByRole("button", { name: "Answer 4 questions" }).click({ timeout: 30_000 });
  await page.getByRole("radio", { name: "2023" }).click();
  await clean("when");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("checkbox", { name: "Fixed bugs" }).click();
  await clean("what");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await clean("found");
});

for (const theme of ["light", "dark"]) {
  test(`the signed-in pages have no axe violations in ${theme} mode`, async ({ page }) => {
    await onboard(page);
    if (theme === "dark") await dark(page);
    for (const path of ["/home", "/resumes", "/jobs", "/calendar", "/settings/experience", "/settings/profile"]) {
      await open(page, path);
      expect((await axe(page)).violations, path).toEqual([]);
    }
  });
}
