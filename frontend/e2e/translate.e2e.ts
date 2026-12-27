import { expect, test } from "@playwright/test";
import { makeResume, onboard, open } from "./helpers";

// One Master Resume, its words in English and Portuguese (docs/backend/api.md). The fake AI knows
// the fake CV's texts in both.

const shot = (name: string) => (process.env.OUT ? { path: `${process.env.OUT}/${name}.png` } : undefined);

test("your experience in Portuguese: translated once, and a correction stays", async ({ page }) => {
  await onboard(page);
  await open(page, "/settings/experience");
  const languages = page.getByRole("radiogroup", { name: "Language" });
  await expect(languages.getByRole("radio", { name: "English" })).toBeChecked();
  await languages.getByText("Português").click();

  const entry = page.getByRole("button", { name: /Estagiário de engenharia de software/ });
  await expect(entry).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Summary" })).toHaveValue("Estudante que cria aplicações web.");
  await entry.click();
  await expect(page.getByRole("textbox", { name: "Bullet 1" })).toHaveValue("Desenvolvi um painel interno em React usado por 40 pessoas");
  await expect(page.getByRole("textbox", { name: "Company" })).toHaveCount(0); // the employer is the original's
  const saved = page.waitForResponse((r) => /\/master-texts\/pt-BR\/experiences\//.test(r.url()) && r.request().method() === "PUT");
  await page.getByRole("textbox", { name: "Bullet 1" }).fill("Criei um painel interno em React usado por 40 pessoas");
  await page.getByRole("textbox", { name: "Bullet 1" }).blur();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  if (shot("")) {
    for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      await page.screenshot({ ...shot(`master-pt-${w}`), fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }

  // the original is untouched, and once it changes the correction says so
  await languages.getByText("English").click();
  await page.getByRole("button", { name: /^Software engineering intern/ }).click();
  const bullet = page.getByRole("textbox", { name: "Bullet 1" });
  await expect(bullet).toHaveValue("Built an internal dashboard in React used by 40 people");
  await bullet.fill("Shipped a React dashboard used by 40 people");
  await bullet.blur();
  await languages.getByText("Português").click();
  await page.getByRole("button", { name: /Estagiário de engenharia de software/ }).click();
  await expect(bullet).toHaveValue("Criei um painel interno em React usado por 40 pessoas");
  await expect(page.getByText("The original changed after you corrected this.")).toBeVisible();
  await page.getByRole("button", { name: "Translate again" }).click();
  await expect(bullet).toHaveValue("Entreguei um painel em React usado por 40 pessoas");
  await expect(page.getByText("The original changed after you corrected this.")).toHaveCount(0);
});

test("a resume switches language from its menu, as a new version", async ({ page }) => {
  await onboard(page);
  await makeResume(page);
  await open(page, "/resumes");
  await page.getByRole("link", { name: "Open My resume" }).click();
  await page.getByRole("button", { name: "More" }).click();
  const pick = page.getByRole("combobox", { name: "Language" });
  await expect(pick).toHaveText("English");
  if (shot("")) await page.screenshot(shot("editor-language"));
  await pick.click();
  const saved = page.waitForResponse((r) => /\/translate$/.test(r.url()));
  await page.getByRole("option", { name: "Português" }).click();
  const { version, content } = await (await saved).json();
  expect(version).toBe(2);
  expect(content.language).toBe("pt-BR");
  expect(content.entries[0].bullets).toEqual(["Entreguei um painel em <b>React</b> usado por <b>40 pessoas</b>"]);
  await page.getByRole("button", { name: "More" }).click();
  await expect(pick).toHaveText("Português");
  await expect(page.getByText("v2")).toBeVisible();
});
