import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

test("what you tell Rayume on /home becomes a line on your resume", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("made a dashboard in react");
  await chat.press("Enter");
  const line = page.getByRole("region", { name: "Your line" });
  await expect(line).toContainText("Built a dashboard in React");
  // the model couldn't tell where it happened, so nothing is picked: the user says
  await line.getByRole("button", { name: "Where does it go?" }).click();
  await page.getByRole("menuitemradio").first().click();
  // beside the chat, the resume is typeset again with it (the worker is faked here, so by what it's sent)
  const typeset = (has: boolean) => page.waitForRequest((r) => r.url().endsWith("/renders/live") && !!r.postData()?.includes("Built a dashboard in React") === has);
  await Promise.all([typeset(true), line.getByRole("button", { name: "Add to resume" }).click()]);
  await expect(line.getByRole("status")).toContainText("Added to");
  // saved, not only drawn: a reload reads it from the API, and Undo takes it back out
  await Promise.all([typeset(true), open(page, "/home")]);
  await expect(page.getByRole("complementary", { name: "Your master resume" }).locator("canvas").first()).toBeVisible();
  await Promise.all([typeset(false), line.getByRole("button", { name: "Undo" }).click()]);
  await expect(line.getByRole("button", { name: "Add to resume" })).toBeVisible();
});

test("a CV sent to the chat adds its entries to the resume", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const count = () => page.getByRole("link", { name: /^Experience/ }).first().textContent();
  const before = await count();
  await page.locator('input[type="file"]').setInputFiles("public/resumes/jake.pdf");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByText(/^Done\. I added \d+ entr/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(count).not.toBe(before);
});
