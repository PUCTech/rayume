import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

const paths = (process.env.LOOK ?? "/").split(/\s+/).filter(Boolean);
const signedIn = !!process.env.LOOK_SIGNED_IN;

for (const lang of ["en", "pt-br"]) {
  test(`look at ${paths.join(" ")} in ${lang}`, async ({ page }) => {
    const problems: string[] = [];
    let where = "";
    page.on("pageerror", (e) => problems.push(`${where}: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/\/_vercel\/|Failed to load resource/.test(m.text())) problems.push(`${where}: ${m.text()}`);
    });
    page.on("response", (r) => {
      const { pathname } = new URL(r.url());
      const signedOut = r.status() === 401 && pathname === "/auth/refresh";
      if (r.status() >= 400 && !signedOut && !pathname.startsWith("/_vercel/")) problems.push(`${where}: ${r.status()} ${pathname}`);
    });

    if (signedIn) {
      await onboard(page);
      if (lang === "pt-br") {
        await open(page, "/settings/languages");
        await page.getByRole("link", { name: /Display language/ }).click();
        await page.getByRole("radio", { name: /Portugu/ }).check();
        await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
      }
    } else {
      await open(page, `/?lang=${lang}`);
    }
    problems.length = 0;

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      for (const path of paths) {
        where = `${path} ${lang} ${width}`;
        await open(page, path);
        const name = path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "landing";
        await page.screenshot({ path: `.e2e/look/${name}-${lang}-${width}.png`, fullPage: true });
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (extra > 0) problems.push(`${where}: scrolls sideways by ${extra}px`);
      }
    }
    expect(problems).toEqual([]);
  });
}
