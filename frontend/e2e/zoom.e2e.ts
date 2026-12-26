import { expect, test, type Page } from "@playwright/test";
import { onboard, open, signUp } from "./helpers";

// The accessibility page says the site reads at 200% and 400% zoom (WCAG 1.4.4 and 1.4.10). A 1280x1024 window zoomed that
// far lays the page out in this many CSS pixels
const zooms = [[200, 640, 512], [400, 320, 256]] as const;
const pages: Record<string, string[]> = {
  site: ["/", "/templates", "/templates/jake", "/pricing", "/about", "/contact", "/login", "/signup", "/forgot-password", "/nowhere"],
  reading: ["/docs", "/docs/connect", "/docs/tools", "/resources", "/resources/resume-guide", "/resources/ats-checklist", "/resources/interview-prep",
    "/resources/applications", "/resources/github-profile", "/resources/first-offer", "/resources/blog", "/resources/blog/resume-tailoring-tools",
    "/legal", "/legal/privacy", "/legal/terms", "/legal/cookies", "/legal/accessibility"],
  app: ["/home", "/resumes", "/resumes/new", "/jobs", "/calendar", "/settings", "/settings/profile", "/settings/experience", "/settings/plan"],
  settings: ["/settings/extension", "/settings/apps", "/settings/account", "/settings/languages", "/settings/languages/display",
    "/settings/appearance", "/settings/appearance/accessibility"],
};

test.use({ reducedMotion: "reduce" });

// Text nobody can get to: past the window's sides, where no box of its own scrolls (hidden overflow cuts it without the
// page scrolling), or shortened in the phone's tabs. The sample resume is a picture of a page, cropped on purpose
const cut = (page: Page) => page.evaluate(() => {
  const found = document.documentElement.scrollWidth > innerWidth ? [`scrolls sideways by ${document.documentElement.scrollWidth - innerWidth}px`] : [];
  const up = (el: Element | null, is: (el: Element, css: CSSStyleDeclaration) => boolean): boolean => !!el && (is(el, getComputedStyle(el)) || up(el.parentElement, is));
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const el = texts.currentNode.parentElement!;
    const words = texts.currentNode.textContent!.trim();
    if (!words || el.closest("[aria-hidden=true], [inert], [role=img], script, style, noscript") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (up(el, (e, css) => css.clipPath === "inset(50%)" || css.fontFamily.startsWith('"Times New Roman"') || (e as HTMLElement).offsetWidth === 1)) continue;
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    const { left, right, width } = range.getBoundingClientRect();
    if (up(el, (e, css) => e.tagName === "NAV" && css.position === "fixed") && getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) found.push(`shortened: "${words}"`);
    if (!width || (left >= -1 && right <= innerWidth + 1)) continue;
    if (!up(el, (e, css) => css.textOverflow === "ellipsis" || (/auto|scroll/.test(css.overflowX) && e.scrollWidth > e.clientWidth)))
      found.push(`cut: "${words.slice(0, 40)}" ${Math.round(left)} to ${Math.round(right)}`);
  }
  return found;
});

const looking = process.env.ZOOM_LOOK;
const problems: string[] = [];
test.beforeEach(() => { problems.length = 0; });

async function check(page: Page, name: string, lang: string) {
  for (const [zoom, width, height] of zooms) {
    await page.setViewportSize({ width, height });
    // sections fade in as they're reached
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
    });
    await page.waitForTimeout(150);
    if (looking) await page.screenshot({ path: `${looking}/${lang}-${zoom}-${name.replace(/\W+/g, "-").replace(/^-/, "") || "landing"}.png`, fullPage: !name.startsWith("the ") });
    problems.push(...(await cut(page)).map((p) => `${name} ${lang} at ${zoom}%: ${p}`));
  }
  await page.evaluate(() => scrollTo(0, 0));
}

async function inPortuguese(page: Page) {
  await open(page, "/settings/languages/display");
  await page.getByRole("radio", { name: /Portugu/ }).check();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
}

for (const lang of ["en", "pt-BR"]) {
  for (const group of Object.keys(pages)) {
    test(`${group} pages read at 200% and 400% zoom in ${lang}`, async ({ page }) => {
      test.slow();
      if (group === "app" || group === "settings") {
        await onboard(page);
        if (lang === "pt-BR") await inPortuguese(page);
      } else await open(page, `/?lang=${lang.toLowerCase()}`);
      for (const path of pages[group]) {
        await open(page, path);
        await check(page, path, lang);
      }
      expect(problems).toEqual([]);
    });
  }
}

test("onboarding, the menu, the search and a job's dialogs read at 200% and 400% zoom", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 640, height: 512 });
  await open(page, "/pricing");
  await page.getByRole("banner").getByRole("button", { name: "Menu" }).click();
  await check(page, "the menu", "en");

  await signUp(page);
  await check(page, "the onboarding", "en");
  await page.context().clearCookies();
  await onboard(page);
  await open(page, "/jobs");
  await page.getByRole("button", { name: "Save a job" }).first().click();
  const save = page.getByRole("dialog", { name: "Save a job" });
  await check(page, "the save dialog", "en");
  // still at 400%: the button under the form can be reached
  await save.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
  await save.getByRole("textbox", { name: "Company" }).fill("Globex");
  await save.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript.");
  await save.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("button", { name: "Frontend intern", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Frontend intern" })).toBeVisible();
  await check(page, "the job", "en");
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("combobox")).toBeVisible();
  await check(page, "the search", "en");
  expect(problems).toEqual([]);
});
