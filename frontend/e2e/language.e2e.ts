import { expect, test } from "@playwright/test";
import { newUser, open } from "./helpers";

// The site's two languages (docs/PROJECT.md, Languages): /pt-br for the public pages, the locale cookie for the app,
// the account's language once signed in.

test.describe("a browser that reads Portuguese", () => {
  test.use({ locale: "pt-BR", extraHTTPHeaders: { "accept-language": "pt-BR,pt;q=0.9" } });

  test("is offered Portuguese, and the choice sticks", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.getByRole("button", { name: "Mudar" }).click();
    await expect(page).toHaveURL(/\/pt-br$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    // an English address now opens in Portuguese, and the banner doesn't ask again
    await open(page, "/templates");
    await expect(page).toHaveURL(/\/pt-br\/templates$/);
    await expect(page.getByRole("heading", { level: 1, name: "Modelos" })).toBeVisible();
    await expect(page.getByText("Ver o Rayume em português?")).toHaveCount(0);
  });

  test("can stay in English", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("button", { name: "Continuar em inglês" }).click();
    await open(page, "/");
    await expect(page.getByText("Ver o Rayume em português?")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("an account made on /pt-br is in Portuguese, wins over a stale cookie and switches from settings", async ({ page, context }) => {
  const user = newUser();
  await open(page, "/pt-br/signup");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: /^Nome de usuário/ }).fill(user.username);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("textbox", { name: /^Senha/ }).fill(user.password);
  await page.getByRole("textbox", { name: "Confirme a senha" }).fill(user.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("textbox", { name: "Como devemos te chamar?" }).fill(user.name);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/onboarding\/cv$/);
  await expect(page.getByRole("heading", { name: "Traga seu CV atual" })).toBeVisible();

  // a cookie saying English doesn't change the account: the page moves to the account's language
  await context.addCookies([{ name: "locale", value: "en", url: page.url() }]);
  await open(page, "/settings/profile");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1, name: "Dados pessoais" })).toBeVisible();

  // the setting switches the whole app
  await page.getByRole("combobox", { name: /Idioma/ }).selectOption("en");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1, name: "Personal information" })).toBeVisible();
});

test("the internal paths aren't addresses, and an unknown one is a 404", async ({ request }) => {
  const en = await request.get("/en/templates", { maxRedirects: 0 });
  expect(en.status()).toBe(308);
  expect(en.headers().location).toMatch(/\/templates$/);
  const app = await request.get("/pt-br/resumes", { maxRedirects: 0 });
  expect(app.headers().location).toMatch(/\/resumes$/);
  expect((await request.get("/pt-br/nope")).status()).toBe(404);
  expect((await request.get("/templates")).headers().link).toContain('hreflang="pt-BR"');
});
