import { expect, test, type Page } from "@playwright/test";
import { makeResume, onboard } from "./helpers";

// not networkidle: Next keeps its prefetch of /templates streaming (language.e2e.ts)
const open = (page: Page, path: string) => page.goto(path);

test("the drawer goes from one template to the next, and signed out it offers sign-up with the template kept", async ({ page }) => {
  await open(page, "/templates");
  const drawer = page.getByRole("dialog");
  // the first of the grid
  await page.locator('a[href="/templates/jake"]').first().click({ position: { x: 40, y: 40 } });
  const name = drawer.getByRole("heading", { level: 1 });
  await expect(name).toHaveText("Jake's Resume");
  await expect(drawer.getByRole("link", { name: "Use this template" })).toHaveAttribute("href", "/signup?template=jake");
  await expect(drawer.getByRole("button", { name: "Previous template" })).toBeDisabled();
  await drawer.getByRole("button", { name: "Next template" }).click();
  await expect(name).not.toHaveText("Jake's Resume");
  await expect(page).not.toHaveURL(/\/jake$/);
  await page.keyboard.press("ArrowLeft");
  await expect(name).toHaveText("Jake's Resume");
  // one step back, however many templates were seen
  await drawer.getByRole("button", { name: "Close" }).click();
  await expect(page).toHaveURL(/\/templates$/);
  // the account you already have comes back to the template
  await open(page, "/signup?template=clean-resume");
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?redirect_to=%2Ftemplates%2Fclean-resume");
});

test("signed in, a template previews your resume, switches one you have and starts a new one", async ({ page }) => {
  await onboard(page);
  await makeResume(page);
  // sign-up's link, followed by someone with an account
  await page.goto("/signup?template=clean-resume");
  await expect(page).toHaveURL(/\/templates\/clean-resume$/);
  // an Overleaf import Rayume can fill is kept the same way
  await page.goto("/signup?template=rover-resume");
  await expect(page).toHaveURL(/\/templates\/rover-resume$/);

  // the grid's cards are filled with your resume, and so is the template you open, without asking
  const live = page.waitForRequest((r) => r.url().endsWith("/renders/live") && r.postDataJSON().template === "clean-resume");
  await open(page, "/templates");
  await expect(page.getByRole("img", { name: "Your resume in the Jake's Resume template" })).toBeVisible({ timeout: 20_000 });
  await open(page, "/templates/clean-resume");
  const sent = (await live).postDataJSON();
  expect(sent.template).toBe("clean-resume");
  expect(sent.tex).toContain("Test User");
  await page.getByRole("button", { name: "Show the sample" }).click();
  await expect(page.getByRole("button", { name: "Preview my resume" })).toBeVisible();

  await page.getByRole("button", { name: "Switch My resume to Clean Resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  await open(page, "/templates/clean-resume");
  await expect(page.getByRole("button", { name: /My resume.*Uses it/ })).toBeDisabled();

  await open(page, "/templates/sde-template-sharath");
  // prerendered signed out: the link changes once the page knows who's here
  await expect(page.getByRole("link", { name: "Use this template" })).toHaveAttribute("href", /^\/resumes\/new/);
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/resumes\/new\?choose=&template=sde-template-sharath$/);
  const made = page.waitForRequest((r) => r.url().endsWith("/resumes") && r.method() === "POST");
  await page.getByRole("button", { name: /^Everything/ }).click();
  expect((await made).postDataJSON().template).toBe("sde-template-sharath");
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 20_000 });
});

test("the gallery typesets three templates at once, the first in the grid first", async ({ page }) => {
  await onboard(page);
  await page.setViewportSize({ width: 1280, height: 1600 }); // two rows on screen
  const asked: string[] = [];
  let free = () => {};
  const held = new Promise<void>((ok) => (free = ok));
  await page.route("**/renders/live", async (route) => {
    const sent = route.request().postDataJSON();
    if (sent) asked.push(sent.template);
    await held;
    await route.continue();
  });
  await open(page, "/templates");
  await expect.poll(() => asked.length).toBe(3);
  await page.waitForTimeout(500); // a fourth would have been asked by now
  expect([...asked].sort()).toEqual(["awesome", "jake", "moderncv"]);
  free();
  await expect(page.getByRole("img", { name: "Your resume in the Classic template" })).toBeVisible({ timeout: 20_000 });
});

test("the gallery lists only templates Rayume can fill, and another's own page still opens", async ({ page }) => {
  await open(page, "/templates");
  await expect(page.locator("li[data-slug=jake]")).toBeVisible();
  await expect(page.locator("li[data-slug=sample-only-cv]")).toHaveCount(0);
  await open(page, "/templates/sample-only-cv");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sample Only CV");
  await expect(page.getByRole("link", { name: "Download LaTeX" })).toBeVisible();
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/templates/sample-only-cv");
});

test("a template's page leads to similar ones Rayume fills and to other LaTeX, in both languages", async ({ page }) => {
  for (const [query, similar, more] of [["", "Similar templates that take your resume", "More LaTeX to edit yourself"], ["?lang=pt-br", "Modelos parecidos que recebem o seu currículo", "Mais LaTeX para você editar"]]) {
    await open(page, `/templates/jake${query}`);
    await expect(page.getByRole("region", { name: similar }).getByRole("link")).toHaveCount(4);
    await expect(page.getByRole("region", { name: more }).getByRole("link", { name: /Sample Only CV/ })).toHaveAttribute("href", "/templates/sample-only-cv");
  }
  await page.getByRole("region", { name: "Modelos parecidos que recebem o seu currículo" }).getByRole("link").first().click();
  await expect(page).not.toHaveURL(/\/jake/);
  await expect(page).toHaveTitle(/modelo de currículo em LaTeX · Rayume$/);
});

const mine = (page: Page) => page.getByRole("img", { name: /^Your resume in the/ });
// the templates typeset from here on
function typesets(page: Page) {
  const asked: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/renders/live") && r.method() === "POST") asked.push(r.postDataJSON().template);
  });
  return asked;
}
type Row = { account: string; slug: string; edition: string };
// what this browser keeps, after `change` ran on each of its rows
const kept = (page: Page, change: Partial<Row> = {}, only?: string) =>
  page.evaluate(
    ([change, only]) =>
      new Promise<Row[]>((ok, no) => {
        const ask = indexedDB.open("rayume", 1);
        ask.onupgradeneeded = () => ask.result.createObjectStore("pages", { keyPath: ["account", "slug"] });
        ask.onerror = () => no(ask.error);
        ask.onsuccess = () => {
          const tx = ask.result.transaction("pages", "readwrite");
          const all = tx.objectStore("pages").getAll();
          all.onsuccess = () => {
            if (Object.keys(change).length) for (const k of all.result) if (!only || k.slug === only) tx.objectStore("pages").put({ ...k, ...change });
          };
          tx.oncomplete = () => {
            ask.result.close();
            ok(all.result.map(({ account, slug, edition }) => ({ account, slug, edition })));
          };
        };
      }),
    [change, only] as const,
  );
// the whole gallery on screen, every card filled and kept
async function fill(page: Page) {
  await page.setViewportSize({ width: 1280, height: 3200 });
  await open(page, "/templates");
  const cards = await page.locator("li[data-slug]").count();
  expect(cards).toBeGreaterThan(8);
  await expect(mine(page)).toHaveCount(cards, { timeout: 30_000 });
  await expect.poll(async () => (await kept(page)).length).toBe(cards);
  return cards;
}

test("a second visit shows your pages without typesetting, until the resume or a template changes", async ({ page }) => {
  await onboard(page);
  const authorized = page.waitForRequest((r) => r.url().endsWith("/experiences") && r.method() === "GET");
  const cards = await fill(page);
  const headers = { Authorization: (await (await authorized).allHeaders()).authorization };

  const asked = typesets(page);
  // before the account is known, a blank page covers the sample person
  let answer = () => {};
  const held = new Promise<void>((ok) => (answer = ok));
  await page.route("**/auth/refresh", async (r) => {
    await held;
    await r.continue();
  });
  await page.goto("/templates", { waitUntil: "domcontentloaded" });
  const jake = page.locator("li[data-slug=jake]");
  await expect(jake.locator(".bg-white[aria-hidden]")).toBeVisible();
  answer();
  await expect(mine(page)).toHaveCount(cards);
  await jake.getByRole("link", { name: "Preview Jake's Resume" }).click({ position: { x: 40, y: 40 } });
  await expect(page.getByRole("dialog").getByRole("button", { name: "Show the sample" })).toHaveAttribute("aria-busy", "false");
  await expect(page.getByRole("dialog").locator("canvas").first()).toBeVisible();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);

  await kept(page, { edition: "2020-01-01T00:00:00Z" }, "jake");
  await open(page, "/templates");
  await expect(mine(page)).toHaveCount(cards);
  await expect.poll(async () => (await kept(page)).filter((k) => k.edition.startsWith("2020")).length).toBe(0);
  expect(asked).toEqual(["jake"]);

  const api = new URL((await authorized).url()).origin;
  const [entry] = await (await page.request.get(`${api}/experiences`, { headers })).json();
  const changed = await page.request.patch(`${api}/experiences/${entry.public_id}`, { headers, data: { data: { ...entry.data, bullets: ["Rebuilt the billing page."] } } });
  expect(changed.status()).toBe(200);
  asked.length = 0;
  const sent = page.waitForRequest((r) => r.url().endsWith("/renders/live") && r.method() === "POST");
  await open(page, "/templates");
  expect((await sent).postDataJSON().tex).toContain("Rebuilt the billing page.");
  await expect(mine(page)).toHaveCount(cards, { timeout: 30_000 });
  expect(new Set(asked).size).toBe(cards);
});

test("an English resume in a Portuguese account keeps English headings, with no language set", async ({ page }) => {
  await onboard(page);
  const authorized = page.waitForRequest((r) => r.url().endsWith("/experiences") && !!r.headers().authorization);
  await open(page, "/templates");
  const request = await authorized;
  const patched = await page.request.patch(`${new URL(request.url()).origin}/me`, {
    headers: { authorization: request.headers().authorization },
    data: { language: "pt-BR", resume_language: null },
  });
  expect(patched.status()).toBe(200);
  const sent = page.waitForRequest((r) => r.url().endsWith("/renders/live") && r.postDataJSON().template === "clean-resume");
  await open(page, "/templates/clean-resume");
  const { tex } = (await sent).postDataJSON();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  expect(tex).toContain("Experience");
  expect(tex).not.toContain("Experiência");
});

test("signing out erases your pages, and the next account never sees them", async ({ page }) => {
  test.slow(); // two accounts
  await onboard(page);
  await fill(page);
  const [{ account }] = await kept(page);
  await open(page, "/resumes");
  await page.getByRole("button", { name: /Your account$/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(await kept(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("rayume:pages"))).toBeNull();

  // even left behind, as if the browser had failed to erase them
  await onboard(page);
  await fill(page);
  await kept(page, { account });
  await page.evaluate((a) => localStorage.setItem("rayume:pages", a), account);
  let free = () => {};
  const held = new Promise<void>((ok) => (free = ok));
  await page.route("**/renders/live", async (r) => {
    await held;
    await r.continue();
  });
  await kept(page, { edition: "2020-01-01T00:00:00Z" });
  const asked = page.waitForRequest("**/renders/live");
  await open(page, "/templates").catch(() => {});
  await asked;
  await expect(mine(page)).toHaveCount(0);
  expect((await kept(page)).filter((k) => k.account === account)).toEqual([]);
  free();
  await expect(mine(page).first()).toBeVisible({ timeout: 20_000 });
});

test("a session that ended erases your pages the next time you open Rayume", async ({ page }) => {
  await onboard(page);
  await fill(page);
  await page.context().clearCookies();
  await open(page, "/templates");
  await expect(page.getByRole("img", { name: "Lucas Mendes's resume in the Jake's Resume template" })).toBeVisible();
  await expect(mine(page)).toHaveCount(0);
  await expect.poll(() => kept(page)).toEqual([]);
});

test("a browser that can't keep pages typesets them on each visit", async ({ page }) => {
  await onboard(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("denied", "SecurityError");
    };
  });
  for (let visit = 0; visit < 2; visit++) {
    const asked = page.waitForRequest("**/renders/live");
    await open(page, "/templates");
    await asked;
    await expect(mine(page).first()).toBeVisible({ timeout: 20_000 });
  }
  expect(errors).toEqual([]);
});

// Google asked for 409 of these in production and got a 500 for each: `next dev` draws them, only the built site refused
test("a shared template link has its picture", async ({ request }) => {
  for (const slug of ["jake", "classic", "not-a-template"]) {
    for (const twin of ["opengraph-image", "twitter-image"]) {
      const res = await request.get(`/templates/${slug}/${twin}/card`);
      if (slug === "not-a-template") expect(res.status(), `${slug} ${twin}`).toBeLessThan(500);
      else {
        expect(res.status(), `${slug} ${twin}`).toBe(200);
        expect(res.headers()["content-type"]).toBe("image/jpeg");
      }
    }
  }
});
