import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { onboard, open } from "./helpers";

async function saveJob(page: Page, title: string, company: string) {
  await page.getByRole("button", { name: "Save a job" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Save a job" });
  await dialog.getByRole("textbox", { name: "Job title" }).fill(title);
  await dialog.getByRole("textbox", { name: "Company" }).fill(company);
  await dialog.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript. Build web apps with a small team.");
  await dialog.getByRole("button", { name: "Save job" }).click();
}

test("save a job, tailor a resume to it, mark it applied", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");

  await saveJob(page, "Frontend intern", "Globex");
  const lane = page.getByRole("region", { name: "To tailor" });
  await expect(lane.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();

  // its dialog: what it asks for (the AI's keywords, faked), the ones the master meets lit
  await lane.getByRole("button", { name: "Frontend intern", exact: true }).click();
  const job = page.getByRole("dialog", { name: "Frontend intern" });
  await expect(job.getByText("You meet 2 of 3")).toBeVisible();
  await expect(job.getByRole("listitem").filter({ hasText: "Python" })).toContainText("(you have it)");
  await expect(job.getByRole("listitem").filter({ hasText: "React" })).not.toContainText("(you have it)");
  await page.keyboard.press("Escape");

  // tailoring makes a resume for the job and opens it in the editor
  await lane.getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await expect(page.getByRole("textbox", { name: "Job title" })).toHaveValue("Software engineering intern");

  await open(page, "/jobs");
  await expect(page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Mark as applied" }).click();
  await expect(page.getByRole("region", { name: "Applied" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
});

test("a new job search moves the old jobs to Past jobs, and they come back", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");
  await saveJob(page, "Frontend intern", "Globex");
  const board = page.getByRole("region", { name: "To tailor" });
  await expect(board.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Start fresh" }).click();
  await expect(page.getByRole("heading", { name: "Every job you want, and where it stands" })).toBeVisible();
  // the next job saved is part of the new search
  await saveJob(page, "Backend intern", "Initech");
  await expect(board.getByRole("button", { name: "Backend intern", exact: true })).toBeVisible();
  await expect(board.getByRole("button", { name: "Frontend intern", exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: /^Past jobs/ }).click();
  await expect(page.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bring them back" }).click();
  await expect(board.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
});

test("⌘K finds a setting by what's in it, and switches the language", async ({ page }) => {
  await onboard(page);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("delete password");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/settings\/account$/);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("portuguese");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});
