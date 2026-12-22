import { expect, test } from "@playwright/test";
import { open } from "./helpers";

// design rule: never scroll sideways; on phones the hero fits the first screen
for (const path of ["/", "/templates", "/pricing", "/legal", "/login", "/signup"]) {
  test(`${path} has no sideways scroll on a phone`, async ({ page }) => {
    await open(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("the landing hero fits the first screen", async ({ page }) => {
  await open(page, "/");
  const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(h1).not.toBeNull();
  expect(h1!.y + h1!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test("the landing hero's main action fits the first screen too", async ({ page }) => {
  await open(page, "/");
  const cta = await page.getByRole("link", { name: "Build my resume" }).first().boundingBox();
  expect(cta).not.toBeNull();
  expect(cta!.y + cta!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});
