import { expect, test } from "@playwright/test";
import { newUser, onboard, open } from "./helpers";
import { api } from "./stack";

for (const width of [390, 1440]) {
  test(`an entry gets a section of its own, renamed in one place, at ${width}px`, async ({ page }) => {
    await onboard(page);
    await page.setViewportSize({ width, height: 844 });
    await open(page, "/settings/experience");
    await page.getByRole("button", { name: "Add project" }).click();
    const form = page.getByRole("form", { name: "New project" });
    await form.getByRole("button", { name: "Fill in the fields" }).click();
    await form.getByLabel("Project name").fill("2nd place");
    await form.getByLabel("Organization (optional)").fill("HackPUC");
    await form.getByLabel("Section (optional)").fill("Hackathons");
    await form.getByRole("button", { name: "Add project" }).click();

    const section = page.getByRole("region", { name: "Hackathons", exact: true });
    await expect(section.getByRole("button", { name: /2nd place/ })).toBeVisible();
    // another goes in beside it, without saying the section again
    await section.getByRole("button", { name: "Add entry" }).click();
    await section.getByRole("button", { name: "Fill in the fields" }).click();
    await section.getByRole("textbox", { name: "Name", exact: true }).fill("Finalist");
    await section.getByRole("button", { name: "Add entry" }).last().click();
    await expect(section.getByRole("button", { name: /Finalist/ })).toBeVisible();

    const name = section.getByRole("textbox", { name: "Section name" });
    await name.fill("Awards & prizes");
    await name.press("Enter");
    const renamed = page.getByRole("region", { name: "Awards & prizes" });
    await expect(renamed.getByRole("button", { name: /2nd place|Finalist/ })).toHaveCount(2);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.reload();
    await expect(renamed.getByRole("button", { name: /2nd place|Finalist/ })).toHaveCount(2);

    // a usual name sends an entry back to its type's own section
    await renamed.getByRole("button", { name: /Finalist/ }).click();
    const field = renamed.getByLabel("Section (optional)");
    await field.fill("Projects");
    await field.press("Enter");
    await expect(page.getByRole("region", { name: "Projects", exact: true }).getByRole("button", { name: /Finalist/ })).toBeVisible();
    await expect(renamed.getByRole("button", { name: /Finalist/ })).toHaveCount(0);
  });
}

test("a resume made from named sections shows them in the editor's form, and an edit there is saved", async ({ page }) => {
  const user = newUser();
  const headers = { "Content-Type": "application/json", Authorization: "" };
  const call = async (path: string, method: string, body: unknown) => {
    const res = await fetch(`${api}${path}`, { method, headers, body: JSON.stringify(body) });
    expect(res.ok, `${path} ${res.status}`).toBe(true);
    return res.json();
  };
  headers.Authorization = `Bearer ${(await call("/auth/register", "POST", user)).access_token}`;
  await call("/me", "PATCH", { onboarded: true });
  await call("/experiences", "POST", { type: "project", data: { title: "2nd place", organization: "HackPUC", start: "2023-08", end: "2023-08", bullets: ["Built a map of safe routes"], section: "Hackathons & prizes" } });
  await call("/experiences", "POST", { type: "professional", data: { title: "President", organization: "PUC Tech", start: "2024-01", bullets: ["Ran weekly meetups"], section: "Leadership" } });
  const { public_id } = await call("/resumes", "POST", { title: "Named", template: "classic" });

  await open(page, "/login");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Password" }).fill(user.password);
  await page.getByRole("button", { name: /^(Sign in|Log in)$/ }).click();
  await expect(page).not.toHaveURL(/login/);
  await open(page, `/resumes/${public_id}`);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Edit as a form" }).click();
  await expect(page.getByRole("region", { name: "Leadership" }).getByRole("textbox", { name: "Job title" })).toHaveValue("President");
  const saved = page.waitForResponse((r) => /\/versions$/.test(r.url()) && r.request().method() === "POST");
  await page.getByRole("region", { name: "Hackathons & prizes" }).getByRole("textbox", { name: "Title" }).fill("1st place");
  const { content } = await (await saved).json();
  expect(content.entries.find((e: { title: string }) => e.title === "1st place")).toMatchObject({ section: "Hackathons & prizes", organization: "HackPUC", start: "2023-08", end: "2023-08" });
  expect(content.entries.find((e: { title: string }) => e.title === "President")).toMatchObject({ section: "Leadership", type: "professional" });
});

test("an entry told in a line is written up, and opens to be checked", async ({ page }) => {
  await onboard(page);
  await open(page, "/settings/experience");
  await page.getByRole("button", { name: "Add project" }).click();
  const form = page.getByRole("form", { name: "New project" });
  await expect(form.getByRole("button", { name: "Write it up" })).toBeDisabled();
  await form.getByRole("textbox", { name: "Say it in your words" }).fill("A dashboard in React, 40 people used it in 2024");
  await form.getByRole("button", { name: "Write it up" }).click();
  await expect(form).toBeHidden();
  const projects = page.getByRole("region", { name: "Projects" });
  await expect(projects.getByRole("textbox", { name: "Project name" })).toHaveValue("Software engineering intern");
});

for (const [width, lang] of [[390, "en"], [1440, "en"], [390, "pt-BR"], [1440, "pt-BR"]] as const) {
  test(`a certification takes its verification link, at ${width}px in ${lang}`, async ({ page }) => {
    const pt = lang === "pt-BR";
    await onboard(page);
    if (pt) {
      await open(page, "/settings/languages");
      await page.getByRole("link", { name: /Display language/ }).click();
      await page.getByRole("radio", { name: /Portugu/ }).check();
      await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    }
    await page.setViewportSize({ width, height: 844 });
    await open(page, "/settings/experience");
    await page.getByRole("button", { name: pt ? "Adicionar certificação" : "Add certification" }).click();
    const form = page.getByRole("form", { name: pt ? "Nova certificação" : "New certification" });
    await form.getByRole("button", { name: pt ? "Preencher os campos" : "Fill in the fields" }).click();
    await form.getByLabel(pt ? "Nome" : "Name", { exact: true }).fill("AWS Cloud Practitioner");
    await form.getByLabel(pt ? "Emissor" : "Issuer", { exact: true }).fill("AWS");
    const link = form.getByLabel(pt ? "Link de verificação (opcional)" : "Verification link (optional)");
    const add = form.getByRole("button", { name: pt ? "Adicionar certificação" : "Add certification" });
    await link.fill("my badge");
    await add.click();
    await expect(form.getByRole("alert")).toHaveText(pt ? /não abre uma página/ : /doesn't open a page/);
    await link.fill("credly.com/badges/abc");
    await link.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.e2e/look/certification-${width}-${lang}.png` });
    await add.click();
    await expect(form).toBeHidden();
    const saved = page.getByRole("region", { name: pt ? "Certificações" : "Certifications" });
    await saved.getByRole("button", { name: /AWS Cloud Practitioner/ }).click();
    await expect(saved.getByLabel(pt ? "Link de verificação (opcional)" : "Verification link (optional)")).toHaveValue("https://credly.com/badges/abc");
    // the API knows the exam's code; one the person writes stays
    const code = saved.getByLabel(pt ? "Código do exame (opcional)" : "Exam code (optional)");
    await expect(code).toHaveValue(/^CLF-C\d\d$/);
    await code.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.e2e/look/certification-code-${width}-${lang}.png` });
    await code.fill("CLF-C01");
    const kept = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/experiences/"));
    await code.blur();
    expect((await (await kept).json()).data.code).toBe("CLF-C01");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("a second role at one employer is edited under it, and saved with it", async ({ page }) => {
  const user = newUser();
  const headers = { "Content-Type": "application/json", Authorization: "" };
  const call = async (path: string, method: string, body: unknown) => {
    const res = await fetch(`${api}${path}`, { method, headers, body: JSON.stringify(body) });
    expect(res.ok, `${path} ${res.status}`).toBe(true);
    return res.json();
  };
  headers.Authorization = `Bearer ${(await call("/auth/register", "POST", user)).access_token}`;
  await call("/me", "PATCH", { onboarded: true });
  const job = { organization: "Hospital A", bullets: ["Kept 200 machines running"] };
  await call("/experiences", "POST", { type: "professional", data: { ...job, title: "ICT Officer", start: "2023-09" } });
  await call("/experiences", "POST", { type: "professional", data: { ...job, title: "ICT Intern", start: "2022-05", end: "2022-07" } });
  await call("/experiences", "POST", { type: "education", data: { title: "BSc Computer Science", organization: "University B", start: "2018", end: "2022" } });
  await call("/experiences", "POST", { type: "certification", data: { title: "AWS Cloud Practitioner", organization: "AWS", url: "https://credly.com/badges/abc" } });
  const { public_id } = await call("/resumes", "POST", { title: "Two roles", template: "classic" });

  await open(page, "/login");
  await page.getByRole("textbox", { name: "Email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Password" }).fill(user.password);
  await page.getByRole("button", { name: /^(Sign in|Log in)$/ }).click();
  await expect(page).not.toHaveURL(/login/);
  await open(page, `/resumes/${public_id}`);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Edit as a form" }).click();
  const jobs = page.getByRole("region", { name: "Experience" });
  await jobs.getByRole("button", { name: /^ICT Intern/ }).click();
  await expect(jobs.getByRole("textbox", { name: "Company" })).toHaveCount(0);
  await page.screenshot({ path: ".e2e/look/two-roles.png" });
  const saved = page.waitForResponse((r) => /\/versions$/.test(r.url()) && r.request().method() === "POST");
  await jobs.getByRole("textbox", { name: "Job title" }).fill("Support Intern");
  const { content } = await (await saved).json();
  expect(content.entries.map((e: { title: string; organization: string; url?: string }) => [e.title, e.organization, e.url ?? null])).toEqual([
    ["ICT Officer", "Hospital A", null], ["Support Intern", "Hospital A", null], ["BSc Computer Science", "University B", null], ["AWS Cloud Practitioner", "AWS", "https://credly.com/badges/abc"]]);
});
