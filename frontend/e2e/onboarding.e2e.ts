import { expect, test } from "@playwright/test";
import { onboard, signUp } from "./helpers";

test("a pasted CV becomes a resume, listed in /resumes, that downloads as a typeset PDF", async ({ page }) => {
  await onboard(page);
  await expect(page.getByRole("link", { name: "Open My resume" })).toBeVisible();
  await page.getByRole("button", { name: "More for My resume" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

test("the review shows what the CV import found, grouped as a resume groups it", async ({ page }) => {
  await signUp(page);
  await page.getByRole("textbox", { name: "Or paste it" }).fill("Software engineering intern, Acme, 2025");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Here's what we found" })).toBeVisible();
  // the fake model answers with one entry of the schema's first type
  await expect(page.getByRole("region").first().getByRole("listitem")).toHaveCount(1);
  // back over the CV step and forward again: the same text isn't imported twice
  await page.getByRole("link", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("region").first().getByRole("listitem")).toHaveCount(1);
});

test("Rayume asks for what the CV left out, and the answers update the entry", async ({ page }) => {
  await signUp(page);
  await page.getByRole("textbox", { name: "Or paste it" }).fill("Software engineering intern, Acme [gaps]");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Here's what we found" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "A few questions" })).toBeVisible();
  const log = page.getByRole("log");
  await expect(log).toContainText("When were you at Acme?");
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await answer.fill("2024, the whole year");
  await answer.press("Enter");
  await expect(log).toContainText("What did you do at Acme?");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(log).toContainText("That's everything.");
  // refined from the CV's line and the answer (faked: the entry comes back dated)
  await expect(log).toContainText("Updated Acme, January 2024 – December 2024.");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Pick a look" })).toBeVisible();
});

test("starting from scratch skips the AI and ends on /resumes", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Start from scratch" }).click();
  await expect(page.getByRole("heading", { name: "The top of your resume" })).toBeVisible();
  await page.getByRole("textbox", { name: "City" }).fill("Recife, Brazil");
  await page.getByRole("button", { name: "Go to your resumes" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  // marked onboarded (no resume to tell by): onboarding sends them straight back
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/resumes$/);
});

test("without a CV, a few lines in your own words go through the same import", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Start from scratch" }).click();
  await page.getByRole("textbox", { name: /What you've done/ }).fill("Software engineering intern at Acme in 2025");
  await page.getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("heading", { name: "Here's what we found" })).toBeVisible();
  await expect(page.getByRole("region").first().getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/template$/);
});

test("closing onboarding early leaves it open to come back to", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Finish later" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding\/cv$/);
});
