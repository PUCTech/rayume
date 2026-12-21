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

test("Rayume asks for what the CV left out, and the answers update the resume", async ({ page }) => {
  await signUp(page);
  await page.getByRole("textbox", { name: /Or paste it/ }).fill("Software engineering intern, Acme [gaps]");
  await page.getByRole("button", { name: "Set my resume" }).click();
  const log = page.getByRole("log");
  await expect(log).toContainText("Your CV left 3 things out");
  await expect(log).toContainText("When were you at Acme?");
  await expect(page.getByRole("radio", { name: "Classic" })).toHaveAttribute("aria-checked", "true");
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await answer.fill("2024, the whole year");
  await answer.press("Enter");
  await expect(log).toContainText("What did you do at Acme?");
  await page.getByRole("button", { name: "Skip" }).click();
  // refined from the CV's line and the answer (faked: the entry comes back dated)
  await expect(log).toContainText("Updated Acme, January 2024 – December 2024.");
  await expect(log).toContainText("Which city are you in?");
  await answer.fill("Recife, Brazil");
  await answer.press("Enter");
  await expect(log).toContainText("Added to your contact line.");
  await expect(log).toContainText("That's everything.");

  // another look: the arrow keys move along the hand of templates, and the pick is kept for the resume
  await page.getByRole("radio", { name: "Classic" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Jake's Resume" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radio", { name: "Jake's Resume" })).toBeFocused();
});

test("a reload opens on the resume, without reading the CV again", async ({ page }) => {
  await signUp(page);
  await page.getByRole("textbox", { name: /Or paste it/ }).fill("Software engineering intern, Acme, 2025");
  await page.getByRole("button", { name: "Set my resume" }).click();
  await expect(page.getByRole("log")).toContainText("Here's your resume");
  await page.reload();
  await expect(page.getByRole("log")).toContainText("Here's your resume");
  await expect(page.getByRole("button", { name: "Save my resume" })).toBeEnabled();
});

test("when the CV holds nothing for a resume, Rayume asks for a few lines and reads them the same way", async ({ page }) => {
  await signUp(page);
  // the fake model finds no entries in an empty-looking CV
  await page.getByRole("textbox", { name: /Or paste it/ }).fill("[nothing]");
  await page.getByRole("button", { name: "Set my resume" }).click();
  const log = page.getByRole("log");
  await expect(log).toContainText("I couldn't find any jobs, projects or schools");
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await answer.fill("Software engineering intern at Acme in 2025");
  await answer.press("Enter");
  await expect(log).toContainText("Found one entry. It's on the page.");
});

test("closing onboarding early leaves it open to come back to", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Finish later" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { name: "Hand Rayume your CV" })).toBeVisible();
});

test("a CV comes in from the file picker or pasted as a copied file, and is read on the device", async ({ page }) => {
  await signUp(page);
  const box = page.getByRole("textbox", { name: /Or paste it/ });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF" }).click();
  await (await chooser).setFiles("public/resumes/classic.pdf");
  await expect(page.getByText("classic.pdf")).toBeVisible();
  await expect(box).toHaveValue(/^LUCAS MENDES/);

  // ⌘C on a file in Finder, then ⌘V on the page
  await box.fill("");
  await page.evaluate(async () => {
    const bytes = await (await fetch("/resumes/classic.pdf")).arrayBuffer();
    const data = new DataTransfer();
    data.items.add(new File([bytes], "copied-cv.pdf", { type: "application/pdf" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }));
  });
  await expect(page.getByText("copied-cv.pdf")).toBeVisible();
  await expect(box).toHaveValue(/^LUCAS MENDES/);
});
