import { expect, test, type APIRequestContext } from "@playwright/test";

const pages = ["/", "/pricing", "/resume-mcp", "/templates", "/templates/jake", "/resources", "/resources/resume-guide", "/resources/blog", "/resources/blog/english-resume-brazilian-applicants", "/docs", "/about", "/contact", "/legal/privacy", "/legal/terms", "/login", "/signup"];

const meta = (html: string, name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`))?.[1];
const here = (url: string) => new URL(url).pathname;

async function picture(request: APIRequestContext, url: string) {
  const res = await request.get(here(url));
  expect(res.status(), url).toBe(200);
  expect(res.headers()["content-type"], url).toMatch(/^image\//);
  expect((await res.body()).length, `${url} is small enough for WhatsApp`).toBeLessThan(300_000);
}

for (const lang of ["en", "pt-br"]) {
  test(`every public page has a link preview, in ${lang}`, async ({ request }) => {
    const pictures = new Set<string>();
    for (const path of pages) {
      const html = await (await request.get(`${path}?lang=${lang}`)).text();
      for (const name of ["og:title", "og:description", "og:image", "og:image:alt", "twitter:image"]) expect(meta(html, name), `${path} ${name}`).toBeTruthy();
      expect(meta(html, "twitter:card"), path).toBe("summary_large_image");
      pictures.add(meta(html, "og:image")!).add(meta(html, "twitter:image")!);
    }
    expect([...pictures].map(here)).toContain(`/og/${lang}.jpg`);
    for (const url of pictures) await picture(request, url);
  });
}

test("the icons browsers and phones ask for are there", async ({ request }) => {
  await picture(request, "http://site/favicon.ico");
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.icons.length).toBeGreaterThan(1);
  for (const icon of manifest.icons) await picture(request, new URL(icon.src, "http://site").href);
});

test("a wrong address says so, in both languages", async ({ page }) => {
  for (const [lang, title] of [["en", "This page isn’t here"], ["pt-br", "Esta página não existe"]]) {
    const res = await page.goto(`/no-such-page?lang=${lang}`);
    expect(res!.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page).toHaveTitle(/Rayume/);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang === "en" ? "en" : "pt-BR");
  }
});
