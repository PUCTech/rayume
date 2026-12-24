import { expect, test, type Page } from "@playwright/test";
import { onboard, open, signUp } from "./helpers";

const chat = (page: Page) => page.getByRole("complementary", { name: "Rayume" });
const say = async (page: Page, words: string) => {
  const box = page.getByRole("textbox", { name: "Message input" });
  await box.fill(words);
  await box.press("Enter");
};

test("a CV pasted into the chat becomes a resume, listed in /resumes, that downloads as a typeset PDF", async ({ page }) => {
  await onboard(page);
  await expect(page.getByRole("link", { name: "Open My resume" })).toBeVisible();
  await page.getByRole("button", { name: "More for My resume" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

test("Rayume asks for what the CV left out, and the answers update the resume", async ({ page }) => {
  await signUp(page);
  await expect(page.getByRole("heading", { name: "Hand Rayume your CV" })).toBeVisible();
  await say(page, "Software engineering intern, Acme [gaps]");
  await expect(chat(page)).toContainText("Your CV left 3 things out", { timeout: 30_000 });
  await expect(chat(page)).toContainText("When were you at Acme?");
  await expect(page.getByRole("radio", { name: "Classic" })).toHaveAttribute("aria-checked", "true");
  await say(page, "2024, the whole year");
  await expect(chat(page)).toContainText("What did you do at Acme?");
  await page.getByRole("button", { name: "Skip" }).click();
  // refined from the CV's line and the answer (faked: the entry comes back dated)
  await expect(chat(page)).toContainText("Updated Acme, January 2024 – December 2024.");
  // what's never been on the CV: an answer becomes an entry of its own, a no costs nothing
  await expect(chat(page)).toContainText("What's something you made or fixed?");
  await say(page, "A Discord bot for my class");
  await expect(chat(page)).toContainText("Added Acme.", { timeout: 30_000 });
  await expect(chat(page)).toContainText("Who have you helped, paid or not?");
  await say(page, "No, never");
  await expect(chat(page)).toContainText("No problem.");
  await expect(chat(page)).toContainText("Have you helped run something?");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(chat(page)).toContainText("Which city are you in?");
  await say(page, "Recife, Brazil");
  await expect(chat(page)).toContainText("Added to your contact line.");
  // then what they're going for, which stays off the resume
  await page.getByRole("button", { name: "About to graduate" }).click();
  await expect(chat(page)).toContainText("What role are you going for?");
  await say(page, "Backend internship");
  await expect(chat(page)).toContainText("That's everything.");

  // another look: the arrow keys move along the hand of templates, and the pick is kept for the resume
  await page.getByRole("radio", { name: "Classic" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Jake's Resume" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radio", { name: "Jake's Resume" })).toBeFocused();

  // what they're going for was kept, and is theirs to change
  await open(page, "/settings/profile");
  await expect(page.getByRole("button", { name: "About to graduate" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "The role you want" })).toHaveValue("Backend internship");
});

test("the questions can be answered by voice, in Portuguese too", async ({ page }) => {
  // Chromium here has no speech service: a stand-in hears one sentence
  await page.addInitScript(() => {
    class Heard extends EventTarget {
      lang = "";
      start() {
        (window as unknown as { heardIn: string }).heardIn = this.lang;
        setTimeout(() => {
          this.dispatchEvent(new Event("start"));
          const result = Object.assign([{ transcript: "Fiz um bot de Discord para a turma" }], { isFinal: true });
          this.dispatchEvent(Object.assign(new Event("result"), { resultIndex: 0, results: [result] }));
        }, 50);
      }
      stop() {
        this.dispatchEvent(new Event("end"));
      }
      abort() {
        this.stop();
      }
    }
    Object.assign(window, { SpeechRecognition: Heard, webkitSpeechRecognition: Heard });
  });
  await signUp(page);
  await say(page, "Software engineering intern, Acme, 2025");
  await expect(chat(page)).toContainText("Here's your resume", { timeout: 30_000 });
  await page.getByRole("banner").getByText("Português").click();
  await expect(chat(page)).toContainText("Aqui está seu currículo", { timeout: 30_000 });
  for (let i = 0; i < 3 && !(await chat(page).getByText("O que você já fez ou consertou?").count()); i++) await page.getByRole("button", { name: "Pular" }).click();
  await page.getByRole("button", { name: "Falar" }).click();
  await expect(chat(page).getByRole("textbox")).toHaveValue(/bot de Discord/);
  expect(await page.evaluate(() => (window as unknown as { heardIn: string }).heardIn)).toBe("pt-BR");
  await chat(page).getByRole("textbox").press("Enter");
  await expect(chat(page)).toContainText("Adicionei Acme.", { timeout: 30_000 });
});

test("a file answers a question: its text goes in as the answer", async ({ page }) => {
  await signUp(page);
  await say(page, "Software engineering intern, Acme [gaps]");
  await expect(chat(page)).toContainText("When were you at Acme?", { timeout: 30_000 });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach a PDF or text file" }).click();
  await (await chooser).setFiles({ name: "acme.md", mimeType: "text/markdown", buffer: Buffer.from("At Acme from January to December 2024.") });
  await expect(chat(page)).toContainText("acme.md");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(chat(page)).toContainText("What did you do at Acme?");
});

test("a reload opens on the resume, without reading the CV again", async ({ page }) => {
  await signUp(page);
  await say(page, "Software engineering intern, Acme, 2025");
  await expect(chat(page)).toContainText("Here's your resume", { timeout: 30_000 });
  await page.reload();
  await expect(chat(page)).toContainText("Here's your resume");
  await expect(page.getByRole("button", { name: "Save my resume" })).toBeEnabled();
});

test("when the CV holds nothing for a resume, Rayume asks for a few lines and reads them the same way", async ({ page }) => {
  await signUp(page);
  // the fake model finds no entries in an empty-looking CV
  await say(page, "[nothing]");
  await expect(chat(page)).toContainText("I couldn't find any jobs, projects or schools", { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Save my resume" })).toHaveCount(0);
  await say(page, "Software engineering intern at Acme in 2025");
  await expect(chat(page)).toContainText("Found one entry. It's on the page.", { timeout: 30_000 });
});

test("a CV comes in from the file picker or pasted as a copied file, read on the device", async ({ page }) => {
  await signUp(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF" }).click();
  await (await chooser).setFiles("public/resumes/classic.pdf");
  await expect(chat(page)).toContainText("classic.pdf");
  await page.getByRole("button", { name: /Remove classic\.pdf/ }).click();

  // ⌘C on a file in Finder, then ⌘V anywhere on the page
  await page.evaluate(async () => {
    const bytes = await (await fetch("/resumes/classic.pdf")).arrayBuffer();
    const data = new DataTransfer();
    data.items.add(new File([bytes], "copied-cv.pdf", { type: "application/pdf" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, cancelable: true }));
  });
  await expect(chat(page)).toContainText("copied-cv.pdf");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(chat(page)).toContainText("Here's your resume", { timeout: 30_000 });

  // a file it can't read is turned away with why
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([137, 80, 78, 71])], "photo.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, cancelable: true }));
  });
  await expect(chat(page)).toContainText("I read PDFs and text files only.");
});

test("closing onboarding early leaves it open to come back to", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Finish later" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { name: "Hand Rayume your CV" })).toBeVisible();
});
