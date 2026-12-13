import { expect, test } from "@playwright/test";
import { onboard } from "./helpers";

test("a pasted CV becomes a typeset resume, listed in /resumes", async ({ page }) => {
  await onboard(page);
  await expect(page.getByRole("document", { name: "Your resume" })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

  await page.goto("/resumes");
  await expect(page.getByRole("link", { name: /resume/i }).first()).toBeVisible();
});
