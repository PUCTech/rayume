import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

test("save a job, tailor a resume to it, mark it applied", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");

  await page.getByRole("button", { name: "Save a job" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Save a job" });
  await dialog.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
  await dialog.getByRole("textbox", { name: "Company" }).fill("Globex");
  await dialog.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript. Build web apps with a small team.");
  await dialog.getByRole("button", { name: "Save job" }).click();

  // keywords come from Gemini (faked)
  const lane = page.getByRole("region", { name: "To tailor" });
  await expect(lane.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await expect(lane.getByRole("list", { name: "Asks for" })).toContainText("React");

  // tailoring makes a resume for the job and opens it in the editor
  await lane.getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await expect(page.getByRole("textbox", { name: "Job title" })).toHaveValue("Software engineering intern");

  await open(page, "/jobs");
  await expect(page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Mark as applied" }).click();
  await expect(page.getByRole("region", { name: "Applied" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
});
