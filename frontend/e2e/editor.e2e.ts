import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

test("an edit saves a new version, previews live, and shows in Code mode", async ({ page }) => {
  await onboard(page);
  await open(page, "/resumes");
  await page.getByRole("link", { name: "Open My resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  const url = page.url();

  const title = page.getByRole("textbox", { name: "Job title" });
  await expect(title).toHaveValue("Software engineering intern");
  const saved = page.waitForResponse((r) => /\/resumes\/[\w-]+\/versions$/.test(r.url()) && r.request().method() === "POST");
  const preview = page.waitForResponse((r) => r.url().endsWith("/renders/live"));
  await title.fill("Senior software engineering intern");
  expect((await saved).status()).toBe(201);
  expect((await preview).status()).toBe(200);

  // Code mode shows the LaTeX with the edit in it
  await page.getByRole("button", { name: "Code", exact: true }).click();
  await expect(page.getByText("Senior software engineering intern").first()).toBeVisible();
  await page.getByRole("button", { name: "PDF", exact: true }).click();

  // the version is on the server, not just in the page
  await open(page, url);
  await expect(page.getByRole("textbox", { name: "Job title" })).toHaveValue("Senior software engineering intern");
});
