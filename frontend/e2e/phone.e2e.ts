import { expect, test, type Locator, type Page } from "@playwright/test";
import { open } from "./helpers";

// design rule: never scroll sideways; on phones the hero fits the first screen
for (const path of ["/", "/templates", "/templates/jake", "/pricing", "/resume-mcp", "/legal", "/login", "/signup"]) {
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

// all three prices show as soon as /pricing loads, on any screen
for (const [width, height] of [[375, 600], [390, 664], [768, 1024], [1366, 650], [1440, 900]]) {
  test(`every price is on the first screen at ${width}x${height}`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-vercel-ip-country": "BR" });
    await page.setViewportSize({ width, height });
    await open(page, "/pricing");
    for (const price of ["R$ 0", "R$ 22,90", "R$ 45,90"]) {
      // stacked cards have a second copy further down
      const box = await page.getByText(price, { exact: true }).locator("visible=true").first().locator("..").boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    }
  });
}

for (const [country, continent, shown] of [["BR", "SA", "R$\u00a022,90"], ["PT", "EU", "€9.19"], ["GB", "EU", "€9.19"], ["CY", "AS", "€9.19"], ["US", "NA", "US$9.19"], ["AR", "SA", "US$9.19"], ["", "", "US$9.19"]])
  test(`a visitor from ${country || "nowhere known"} sees ${shown}, and no other currency`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-vercel-ip-country": country, "x-vercel-ip-continent": continent });
    await open(page, "/pricing");
    await expect(page.getByText(shown, { exact: true }).locator("visible=true").first()).toBeVisible();
    const text = await page.locator("main").innerText();
    expect(["R$", "US$", "€"].filter((sign) => text.includes(sign))).toEqual([shown.match(/^(R\$|US\$|€)/)![0]]);
  });

// Safari's Adaptive Dark Mode darkens a page that doesn't say "only light", and leaves dark text on it
for (const [theme, scheme, bar] of [["light", /only/, "#ffffff"], ["dark", /^dark$/, "#15161b"]] as const) {
  test(`the ${theme} theme says so to a browser in dark mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript((t) => localStorage.setItem("rayume:theme", t), theme);
    await open(page, "/legal");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toMatch(scheme);
    await expect(page.locator("meta[name=theme-color]").first()).toHaveAttribute("content", bar);
  });
}

// Safari never focuses the link or button you tap: the menu's focused link blurs to nothing just before the click
const safariTap = async (page: Page, to: Locator) => {
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.waitForTimeout(400); // the menu's way out, had it closed
  await to.tap({ timeout: 3000 });
};

test("the menu's links open their page in Safari, and the X closes it", async ({ page }) => {
  await open(page, "/legal");
  const toggle = page.getByRole("banner").getByRole("button", { name: "Menu" });
  const menu = page.locator("#site-menu");
  await toggle.tap();
  await safariTap(page, toggle);
  await expect(menu).toHaveCount(0);
  await toggle.tap();
  await safariTap(page, menu.getByRole("link", { name: "Pricing" }));
  await expect(page).toHaveURL(/\/pricing/);
  await expect(menu).toHaveCount(0);
});

// Safari paints the status bar with the pinned element at the top: the dim itself, not an empty layer around it
test("the filters' dim is what Safari finds at the top of the screen", async ({ page }) => {
  await open(page, "/templates");
  await page.getByRole("button", { name: "Filters" }).tap();
  await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
  const top = await page.evaluate(() => {
    const { position, backgroundColor } = getComputedStyle(document.elementFromPoint(innerWidth / 2, 4)!);
    return { position, backgroundColor };
  });
  expect(top.position).toBe("fixed");
  expect(top.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
});

test("the landing's two resumes are compared on one screen", async ({ page }) => {
  await open(page, "/");
  const cards = await page.getByRole("img", { name: /An eye reads the same resume/ }).boundingBox();
  expect(cards!.height).toBeLessThanOrEqual(page.viewportSize()!.height - 80); // the header
});

// Safari continues a pinned bar behind the clock of a dark phone only when the bar is opaque and dark
for (const [scheme, bar] of [["dark", "rgb(21, 22, 27)"], ["light", "rgb(255, 255, 255)"]] as const) {
  test(`the phone's bar joins the status bar of a ${scheme} phone`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, "/legal");
    await page.evaluate(() => scrollTo(0, 400));
    await expect(page.getByRole("banner").first()).toHaveCSS("background-color", bar);
    // the strip that hides the page between the two on a flick keeps up with the scroll
    await expect.poll(() => page.evaluate(() => new DOMMatrix(getComputedStyle(document.body, "::before").transform).m42 - scrollY)).toBeCloseTo(0, 0);
  });
}

test("the privacy policy's tables are read without scrolling sideways", async ({ page }) => {
  await open(page, "/legal/privacy");
  const tables = page.getByRole("table");
  await expect(tables).not.toHaveCount(0);
  expect(await tables.evaluateAll((all) => all.filter((t) => t.parentElement!.scrollWidth > t.parentElement!.clientWidth).length)).toBe(0);
});
