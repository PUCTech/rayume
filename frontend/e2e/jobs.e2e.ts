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
  await expect(job.getByText("You meet 2 of 4")).toBeVisible();
  await expect(job.getByRole("listitem").filter({ hasText: "Python" })).toContainText("(you have it)");
  await expect(job.getByRole("listitem").filter({ hasText: "React" })).not.toContainText("(you have it)");
  await page.keyboard.press("Escape");

  // tailoring makes a resume for the job and opens it in the editor
  await lane.getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Compare with your master resume" })).toBeVisible();

  await open(page, "/jobs");
  await expect(page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Mark as applied" }).click();
  await expect(page.getByRole("region", { name: "Applied" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
});

test("a job keeps the resume it was sent, after an edit and after a delete", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");
  await saveJob(page, "Frontend intern", "Globex");
  await page.getByRole("region", { name: "To tailor" }).getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  const resume = page.url();
  await open(page, "/jobs");
  await page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Mark as applied" }).click();
  const card = page.getByRole("region", { name: "Applied" }).getByRole("button", { name: "Frontend intern", exact: true });
  await expect(card).toBeVisible();

  // edited after it was sent
  await open(page, resume);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("switch", { name: "Advanced mode" }).click();
  await page.keyboard.press("Escape");
  const saved = page.waitForResponse((r) => /\/resumes\/[\w-]+\/versions$/.test(r.url()) && r.request().method() === "POST");
  await page.getByRole("textbox", { name: "Job title" }).first().fill("Changed after sending");
  expect((await saved).status()).toBe(201);

  const job = page.getByRole("dialog", { name: "Frontend intern" });
  const showsWhatWasSent = async () => {
    await expect(job.getByText(/Version 1$/)).toBeVisible();
    await expect(job.getByText(/Software engineering intern/)).toBeVisible();
    await expect(job.getByText(/Changed after sending/)).toHaveCount(0);
    const pdf = page.waitForEvent("download");
    const asked = page.waitForRequest((r) => r.url().includes("/renders/pdf") && r.method() === "POST");
    await job.getByRole("button", { name: "Download PDF" }).click();
    expect((await asked).url()).toContain("version=1");
    await pdf;
  };
  await open(page, "/jobs");
  await card.click();
  await expect(job.getByRole("link", { name: "Open the latest version" })).toBeVisible();
  await showsWhatWasSent();
  // correcting the application's details doesn't swap it for the newer version
  await job.getByRole("button", { name: "Change details" }).click();
  const patched = page.waitForResponse((r) => r.url().includes("/job-postings/") && r.request().method() === "PATCH");
  await job.getByRole("button", { name: "Save details" }).click();
  expect((await (await patched).json()).sent_resume.version).toBe(1);

  await open(page, "/resumes");
  const title = (await page.getByRole("link", { name: /^Open .*Globex|^Open .*Frontend intern/ }).first().getAttribute("aria-label"))!.replace("Open ", "");
  await page.getByRole("button", { name: `More for ${title}` }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await open(page, "/jobs");
  await card.click();
  await expect(job.getByRole("link", { name: "Open the latest version" })).toHaveCount(0);
  await showsWhatWasSent();
});

test("an applied job moves on to an interview, and closes under the board", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");
  await saveJob(page, "Frontend intern", "Globex");
  const at = (lane: string) => page.getByRole("region", { name: lane }).getByRole("button", { name: "Frontend intern", exact: true });
  const menu = () => page.getByRole("button", { name: "More for Globex, Frontend intern" }).click();
  await menu();
  await page.getByRole("button", { name: "Mark as applied" }).click();
  await expect(at("Applied")).toBeVisible();
  const move = async (to: string) => {
    await menu();
    await page.getByRole("group", { name: "Move to" }).getByRole("button", { name: to }).click();
  };
  await move("Interviewing");
  await expect(at("Interviewing")).toBeVisible();
  await page.getByRole("status").filter({ hasText: "Moved to Interviewing" }).getByRole("button", { name: "Undo" }).last().click();
  await expect(at("Applied")).toBeVisible();
  await move("Interviewing");
  await at("Interviewing").click();
  await page.getByRole("dialog", { name: "Frontend intern" }).getByRole("combobox", { name: "Where it stands" }).selectOption("rejected");
  await page.keyboard.press("Escape");
  await expect(at("Interviewing")).toHaveCount(0);
  // saved, not only drawn
  await open(page, "/jobs");
  await page.getByRole("button", { name: /^Closed/ }).click();
  await expect(page.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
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

test("what two jobs ask for and the resume doesn't show becomes a question, and Not yet is kept on the account", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");
  for (const company of ["Globex", "Initech"]) {
    await saveJob(page, "Frontend intern", company);
    await expect(page.getByRole("button", { name: `More for ${company}, Frontend intern` })).toBeVisible();
  }
  await open(page, "/home");
  // the fake says the resume doesn't show React or Docker; the CV says React in so many words, so only Docker is asked about
  const asks = page.getByRole("list", { name: "Your saved jobs ask for these, and your resume doesn't show them" });
  await expect(asks.getByRole("button")).toHaveText(["Add Docker"]);
  await asks.getByRole("button", { name: "Add Docker" }).click();
  await expect(page.getByText("What have you done with Docker? Both your saved jobs ask for it")).toBeVisible();
  await page.getByRole("button", { name: "Not yet" }).click();
  await expect(page.getByText("Docker won't come up again")).toBeVisible();
  // another browser: nothing of it is kept here
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await open(page, "/home");
  await expect(page.getByRole("textbox")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Docker" })).toHaveCount(0);
});

test("a deleted resume comes back from Undo, and later from Recently deleted", async ({ page }) => {
  await onboard(page);
  await open(page, "/resumes");
  const card = page.getByRole("link", { name: /^Open (?!Master)/ });
  const title = (await card.getAttribute("aria-label"))!.replace("Open ", "");
  const remove = async () => {
    await page.getByRole("button", { name: `More for ${title}` }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(card).toHaveCount(0);
  };
  await remove();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(card).toBeVisible();
  await expect(page.getByRole("button", { name: /Recently deleted/ })).toHaveCount(0);
  await remove();
  await open(page, "/resumes");
  await page.getByRole("button", { name: /Recently deleted/ }).click();
  await page.getByRole("button", { name: `Restore ${title}` }).click();
  await expect(card).toBeVisible();
  // whole: it opens
  await card.click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
});
