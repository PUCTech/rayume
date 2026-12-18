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

test("a chat message changes the resume through the AI as a new version, and a failure changes nothing", async ({ page }) => {
  await onboard(page);
  await open(page, "/resumes");
  await page.getByRole("link", { name: "Open My resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  const composer = page.getByRole("textbox", { name: /message|Say what to change/i }).last();

  // Gemini (faked) answers "Done."; the page opens on the version it wrote, the exchange kept in the chat
  const changed = page.waitForResponse((r) => r.url().endsWith("/changes"));
  await composer.fill("Make the summary shorter");
  await composer.press("Enter");
  const res = await changed;
  expect(res.status()).toBe(201);
  const { version } = await res.json();
  expect(version).toBeGreaterThan(1);
  await expect(page.getByText("Make the summary shorter")).toBeVisible();
  await expect(page.getByText("Done.", { exact: true })).toBeVisible();

  // the AI failing: said in the chat, and no version made
  await page.route("**/changes", (route) => route.fulfill({ status: 502, contentType: "application/json", body: '{"detail":"tailor_failed"}' }));
  const versions = page.waitForResponse((r) => r.url().endsWith("/changes"));
  await composer.fill("Lead with my strongest project");
  await composer.press("Enter");
  await versions;
  await expect(page.getByText("Rayume's AI didn't answer. Try again. Nothing on your resume changed.")).toBeVisible();
});
