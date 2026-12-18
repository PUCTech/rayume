import { account, api, expect, GREENHOUSE_URL, site, test } from "./fixtures";

// any job page, the account's preferences (Settings → Extension on the site) and its language
test.use({ jobUrl: GREENHOUSE_URL });

test("a Greenhouse page, read from its JSON-LD, in the account's language and preferences", async ({ context, job, popup }) => {
  expect(job).toMatchObject({ title: "Software Engineer Intern", company: "Lumen Labs", url: GREENHOUSE_URL, description: "Build APIs with Python and FastAPI.\n• Python\n• Postgres" });

  const user = await account();
  const patch = await fetch(`${api}/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` },
    body: JSON.stringify({ language: "pt-BR", preferences: { tailor_action: "tailor" } }),
  });
  expect(patch.ok).toBe(true);

  // sign in on the site, as the extension uses its session
  let page = await popup();
  const [login] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Sign in" }).first().click()]);
  // as the site's own logIn (frontend/e2e/helpers.ts): typing before it hydrates is lost and Sign in sends an empty form
  await login.waitForLoadState("networkidle");
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: /Senha|Password/ }).fill(user.password);
  await login.getByRole("button", { name: /^(Entrar|Sign in)$/ }).click();
  await login.waitForURL(new RegExp(`${site}/(resumes|onboarding)`));
  await page.close();

  page = await popup();
  // Tailor only: no Save button
  await expect(page.getByRole("button", { name: "Adaptar meu currículo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar para depois" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Configurações da extensão" })).toHaveAttribute("href", `${site}/settings/extension`);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/greenhouse-pt.png` });
});
