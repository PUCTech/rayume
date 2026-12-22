import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { onboard, open } from "./helpers";

// every pair must pass AA (docs/design/SYSTEM.md); axe checks what a machine can.
// With reduced motion every animation renders its final frame (docs/design/SYSTEM.md, Motion), so axe checks the page as
// it ends up. Without it, axe sometimes sampled /signup's story mid-fade (text at opacity 0.001) and failed on contrast.
test.use({ reducedMotion: "reduce" });
const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

for (const path of ["/", "/templates", "/pricing", "/legal", "/login", "/signup", "/forgot-password"]) {
  test(`${path} has no axe violations`, async ({ page }) => {
    await open(page, path);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("the signed-in pages have no axe violations", async ({ page }) => {
  await onboard(page);
  for (const path of ["/home", "/resumes", "/jobs", "/calendar", "/settings/experience", "/settings/profile"]) {
    await open(page, path);
    expect((await axe(page)).violations, path).toEqual([]);
  }
});
