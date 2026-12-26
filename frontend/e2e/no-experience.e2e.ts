import { expect, test, type Page } from "@playwright/test";
import { aboutYou, CV, logIn, newUser, open, pasteCv } from "./helpers";
import { api } from "./stack";

// an account that finished onboarding and has no experience left, with one saved job
async function emptied(page: Page, language: "en" | "pt-BR" = "en") {
  const user = newUser();
  const headers = { "Content-Type": "application/json", Authorization: "" };
  const call = async (path: string, method: string, body: unknown) => {
    const res = await fetch(`${api}${path}`, { method, headers, body: JSON.stringify(body) });
    expect(res.ok, `${path} ${res.status}`).toBe(true);
    return res.json();
  };
  headers.Authorization = `Bearer ${(await call("/auth/register", "POST", user)).access_token}`;
  await call("/me", "PATCH", { onboarded: true, language });
  const job = await call("/job-postings", "POST", { title: "Backend Engineer", company: "Nubank", description: "We look for a backend engineer who knows Python and SQL well." });
  await logIn(page, user);
  await expect(page).toHaveURL(/\/home$/, { timeout: 30_000 });
  return job.public_id as string;
}

const start = "Start with what you already have";

test("with no experience, a new resume leads through onboarding again, and then gets written", async ({ page }) => {
  const job = await emptied(page);
  await open(page, `/resumes/new?job=${job}`);
  await expect(page.getByRole("heading", { name: "First, tell Rayume what you've done" })).toBeVisible();
  await page.getByRole("link", { name: "Add your experience" }).click();
  await expect(page.getByRole("heading", { name: start })).toBeVisible();
  // it stays: the check that sends people on to /home has answered by now
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/onboarding$/);

  await pasteCv(page, CV);
  await aboutYou(page);
  await page.getByRole("button", { name: "Save my resume" }).click({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/resumes(\?new=\w+)?$/, { timeout: 30_000 });
  // moving on without a reload: neither page remembers the account as empty
  await expect(page.getByText("Add what you've done")).toHaveCount(0);
  await page.getByRole("navigation", { name: "App" }).getByRole("link", { name: /^Jobs/ }).click();
  await page.getByRole("button", { name: /^Tailor/ }).first().click();
  await expect(page).toHaveURL(/\/resumes\/(?!new)[\w-]+$/, { timeout: 30_000 });

  // with experience in, onboarding is over again
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/home$/);
});

for (const [language, width, title, add] of [
  ["en", 390, "First, tell Rayume what you've done", "Add your experience"],
  ["pt-BR", 1440, "Primeiro, conte o que você já fez", "Adicionar sua experiência"],
] as const)
  test(`every page that needs experience says so and opens onboarding, in ${language} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const job = await emptied(page, language);
    for (const path of ["/resumes/new", "/resumes/new?choose", "/resumes", `/prep/${job}`, "/settings/experience", "/home"]) {
      await open(page, path);
      // nothing to score a job against yet
      await expect(page.getByText("/100"), path).toHaveCount(0);
      if (path.startsWith("/prep")) await page.getByRole("button", { name: /Prepare me|Me prepare/ }).click();
      if (path.startsWith("/resumes/new")) await expect(page.getByRole("heading", { name: title })).toBeVisible();
      const link = page.getByRole("link", { name: path === "/home" ? /Start from my CV|Começar pelo meu CV/ : add });
      await expect(link, path).toBeVisible();
      await expect(link, path).toHaveAttribute("href", /\/onboarding$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
