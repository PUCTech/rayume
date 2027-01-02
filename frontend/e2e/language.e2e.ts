import { expect, test } from "@playwright/test";
import { newUser, open } from "./helpers";

// The site's two languages (docs/PROJECT.md, Languages): one address per page, in the language of ?lang=, then the
// locale cookie, then the browser; the account's language once signed in.

test("a browser that reads Portuguese gets Portuguese at the same address", async ({ browser }) => {
  const context = await browser.newContext({ locale: "pt-BR", extraHTTPHeaders: { "accept-language": "pt-BR,pt;q=0.9" } });
  const page = await context.newPage();
  await open(page, "/templates");
  await expect(page).toHaveURL(/\/templates$/);
  await expect(page.getByRole("heading", { level: 1, name: "Modelos" })).toBeVisible();
  await context.close();
});

test.describe("a Brazilian with an English browser", () => {
  test.use({ extraHTTPHeaders: { "accept-language": "en-US", "x-vercel-ip-country": "BR" } });

  test("is offered Portuguese, and the choice sticks", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.getByRole("button", { name: "Mudar" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page).toHaveURL(/:\d+\/$/);
    await open(page, "/templates");
    await expect(page.getByRole("heading", { level: 1, name: "Modelos" })).toBeVisible();
    await expect(page.getByText("Ver o Rayume em português?")).toHaveCount(0);
  });

  test("can stay in English", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("button", { name: "Continuar em inglês" }).click();
    // "load", not open()'s networkidle: Next keeps the landing's segment prefetch of /templates streaming once the
    // locale cookie is set, so the network never goes idle (navigating there still works at once); the asserts wait
    await page.goto("/", { waitUntil: "load" });
    await expect(page.getByText("Ver o Rayume em português?")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("?lang= picks the language and becomes the choice", async ({ page }) => {
  await open(page, "/templates?lang=pt-br");
  await expect(page.getByRole("heading", { level: 1, name: "Modelos" })).toBeVisible();
  await open(page, "/legal");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});

test("an account made in Portuguese is in Portuguese, wins over a stale cookie and switches from settings", async ({ page, context }) => {
  const user = newUser();
  await open(page, "/signup?lang=pt-br");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: /^Nome de usuário/ }).fill(user.username);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("textbox", { name: /^Senha/ }).fill(user.password);
  await page.getByRole("textbox", { name: "Confirme a senha" }).fill(user.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("textbox", { name: "Como devemos te chamar?" }).fill(user.name);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { name: "Comece com o que você já tem" })).toBeVisible();

  // a cookie saying English doesn't change the account: the page moves to the account's language
  await context.addCookies([{ name: "locale", value: "en", url: page.url() }]);
  await open(page, "/settings/profile");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1, name: "Dados pessoais" })).toBeVisible();

  // Settings → Languages → Display language switches the whole app, at once
  await open(page, "/settings/languages");
  await page.getByRole("link", { name: /Idioma de exibição/ }).click();
  await page.getByRole("radio", { name: /English/ }).check();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1, name: "Display language" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /English/ })).toBeChecked();
});

test("the internal and old paths redirect, and an unknown one is a 404", async ({ request }) => {
  const en = await request.get("/en/templates", { maxRedirects: 0 });
  expect(en.status()).toBe(308);
  expect(en.headers().location).toMatch(/\/templates\?lang=en$/);
  // the old Portuguese addresses keep working
  const old = await request.get("/pt-br/legal/terms", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toMatch(/\/legal\/terms\?lang=pt-br$/);
  expect((await request.get("/pt-br/nope")).status()).toBe(404);
  const ai = await request.get("/ai?lang=pt-br", { maxRedirects: 0 });
  expect(ai.status()).toBe(308);
  expect(ai.headers().location).toMatch(/\/resume-mcp\?lang=pt-br$/);
});

test("each language names one address for search engines, English the bare one", async ({ request }) => {
  const link = async (path: string) => (await request.get(path, { headers: { "accept-language": "en" } })).headers().link;
  const en = await link("/templates?lang=en");
  expect(en).toContain('/templates>; rel="canonical"');
  expect(en).toContain('/templates>; rel="alternate"; hreflang="en"');
  expect(en).toContain('/templates?lang=pt-br>; rel="alternate"; hreflang="pt-BR"');
  expect(await link("/templates?lang=pt-br")).toContain('/templates?lang=pt-br>; rel="canonical"');
});

test("pricing, the templates, docs, guides and posts have a Markdown copy in each language, named by the page and by llms.txt", async ({ request }) => {
  const page = await request.get("/docs/connect", { headers: { "accept-language": "en" } });
  expect(page.headers().link).toContain('/docs/connect.md>; rel="alternate"; type="text/markdown"');
  const urls = [...(await (await request.get("/llms.txt")).text()).matchAll(/\((https:[^)]+\.md)\)/g)].map((m) => new URL(m[1]).pathname);
  expect(urls).toEqual(expect.arrayContaining(["/docs.md", "/docs/connect.md", "/resources/resume-guide.md", "/resources/blog/resume-tailoring-tools.md"]));
  expect(urls).toEqual(expect.arrayContaining(["/pricing.md", "/templates.md"]));
  expect(await (await request.get("/templates.md")).text()).toContain("](https://rayume.com/templates/jake)");
  // one Rayume can't fill says so, and doesn't point at the LaTeX its page shows
  expect(await (await request.get("/templates/sample-only-cv.md")).text()).toMatch(/can’t fill this one in yet\.\n/);
  for (const url of [...urls, "/templates/jake.md"])
    for (const [query, lang] of [["", "en"], ["?lang=pt-br", "pt-BR"]]) {
      const res = await request.get(url + query);
      expect(res.status(), url + query).toBe(200);
      expect(res.headers()["content-type"]).toContain("text/markdown");
      expect(res.headers()["content-language"]).toBe(lang);
      expect(res.headers().link).toContain(`https://rayume.com${url.replace(".md", "")}${query}>; rel="canonical"`);
      const text = await res.text();
      expect(text).toMatch(/^# \S/);
      // text indented by accident would read as code
      if (url.startsWith("/resources")) expect(text, url + query).not.toMatch(/^ {4}/m);
      expect(text, url + query).not.toMatch(/\[object |undefined|\]\(\//);
    }
  for (const path of ["/nope.md", "/docs/nope.md", "/templates/nope.md", "/resources/blog.md", "/home.md"]) expect((await request.get(path)).status(), path).toBe(404);
});

test("a path with a dot that is no file is a 404, not the home page", async ({ request }) => {
  for (const path of ["/wp-login.php", "/nope.txt", "/nope.txt/about", "/.env"]) expect((await request.get(path)).status(), path).toBe(404);
  for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/googlecd2f2b273f1b7812.html", "/", "/about"]) expect((await request.get(path)).status(), path).toBe(200);
});

test("every public page links to its Portuguese one, and a click keeps the clean address", async ({ page, request }) => {
  for (const path of ["/", "/pricing", "/templates/jake"]) expect(await (await request.get(path, { headers: { "accept-language": "en" } })).text(), path).toContain('href="?lang=pt-br"');
  await open(page, "/pricing");
  await page.getByRole("contentinfo").getByRole("link", { name: "Português" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page).toHaveURL(/\/pricing$/);
  await page.getByRole("contentinfo").getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("pages that stay out of search say so, and crawlers may read it", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/home", "/resumes", "/resumes/new", "/jobs", "/calendar", "/prep/x", "/settings", "/settings/plan", "/onboarding", "/connect", "/passkey", "/forgot-password"]) {
    expect(robots).not.toContain(`Disallow: /${path.split("/")[1]}`);
    expect(await (await request.get(path)).text(), path).toContain('<meta name="robots" content="noindex"/>');
  }
});
