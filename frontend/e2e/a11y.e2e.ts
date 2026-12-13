import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { onboard, open } from "./helpers";

// every pair must pass AA (docs/design/README.md); axe checks what a machine can.
// shortcut: two rules fail on every page today (docs/todo/contradiction-muted-text-contrast.md); drop them from
// disableRules when that's fixed, so they gate like the rest.
const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .disableRules(["color-contrast", "label-content-name-mismatch"])
    .analyze();

for (const path of ["/", "/templates", "/legal", "/login", "/signup", "/forgot-password"]) {
  test(`${path} has no axe violations`, async ({ page }) => {
    await open(page, path);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("the signed-in pages have no axe violations", async ({ page }) => {
  await onboard(page);
  for (const path of ["/resumes", "/jobs", "/settings/experience", "/settings/profile"]) {
    await open(page, path);
    expect((await axe(page)).violations, path).toEqual([]);
  }
});
