import { expect, test, type Page } from "@playwright/test";
import { inPortuguese, onboard, open } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });
test.describe.configure({ timeout: 90_000 }); // seven pages each

const names = { en: "Skip to content", "pt-BR": "Pular para o conteúdo" };

// from the menu's first stop, Enter has to put the next Tab inside the page's content, with its top in view
async function skips(page: Page, path: string, lang: keyof typeof names) {
  await open(page, path);
  const link = page.getByRole("link", { name: names[lang] });
  await expect(link, path).toHaveCount(1);
  await expect(link, path).not.toBeInViewport();
  // the language suggestion, when it shows, comes before the menu
  for (let i = 0; i < 5 && !(await link.evaluate((a) => a === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(link, path).toBeFocused();
  await expect(link, path).toBeInViewport({ ratio: 1 });
  if (process.env.SKIP_LOOK) await page.screenshot({ path: `${process.env.SKIP_LOOK}/skip${path.replaceAll("/", "-")}-${lang}-${page.viewportSize()!.width}.png` });
  await page.keyboard.press("Enter");
  await expect(page.locator("#content"), path).toBeFocused();
  await expect(link, path).not.toBeInViewport();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("#content")), `${path}: Tab lands in the content`).toBe(true);
}

for (const lang of ["en", "pt-BR"] as const) {
  test(`the keyboard skips the site's menu in ${lang}`, async ({ page }) => {
    await open(page, `/?lang=${lang.toLowerCase()}`);
    for (const path of ["/", "/about", "/templates", "/pricing", "/resume-mcp", "/legal/accessibility", "/resources", "/docs"]) await skips(page, path, lang);
  });

  test(`the keyboard skips the app's menu in ${lang}`, async ({ page }) => {
    await onboard(page);
    if (lang === "pt-BR") await inPortuguese(page);
    for (const path of ["/home", "/resumes", "/jobs", "/calendar", "/settings/profile", "/settings/experience"]) await skips(page, path, lang);
    await page.setViewportSize({ width: 390, height: 844 });
    await skips(page, "/jobs", lang);
  });
}
