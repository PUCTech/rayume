import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { makeResume, onboard, open } from "./helpers";
import { api } from "./stack";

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

  // its dialog: how well it fits, and what it asks for (faked) by whether the master shows it
  await lane.getByRole("button", { name: "Frontend intern", exact: true }).click();
  const job = page.getByRole("dialog", { name: "Frontend intern" });
  await expect(job.getByRole("region", { name: "Fit with your resume: 75/100" })).toBeVisible();
  await expect(job.getByRole("list", { name: "On your resume" }).getByRole("listitem")).toHaveText(["Python", "PostgreSQL"]);
  await expect(job.getByRole("list", { name: "Not on it yet" }).getByRole("listitem")).toHaveText(["React", "Docker"]);
  await page.keyboard.press("Escape");

  // tailoring makes a resume for the job and opens it in the editor, on what changed
  await lane.getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "What changed" })).toHaveAttribute("aria-pressed", "true");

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
  await makeResume(page);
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

for (const pt of [false, true])
  for (const width of [390, 1440])
    test(`the fit reads the same on the board, in the list and on the job at ${width} px (${pt ? "pt-BR" : "en"})`, async ({ page }) => {
      test.slow();
      const user = await onboard(page);
      const token = (await (await fetch(`${api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: user.email, password: user.password }) })).json()).access_token;
      const call = (path: string, method: string, body: unknown) => fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }).then((r) => r.json());
      if (pt) await call("/me", "PATCH", { language: "pt-BR" });
      const jobs = [["Backend Engineer", "Nubank", "Go."], ["Pessoa Desenvolvedora de Plataformas de Pagamento", "Companhia Brasileira de Pagamentos", "Go. [mid] [many]"], ["Data Scientist", "iFood", "R. [low]"], ["Designer", "Globex", "Figma."]];
      for (const [title, company, description] of jobs) await call("/job-postings", "POST", { title, company, description });
      // a job whose score failed when it was saved
      await page.route(/\/job-postings$/, async (route) => {
        const res = await route.fetch();
        if (route.request().method() !== "GET") return route.fulfill({ response: res });
        const list = await res.json();
        return route.fulfill({ response: res, json: list.map((j: { title: string }) => (j.title === "Designer" ? { ...j, fit: null } : j)) });
      });
      await page.setViewportSize({ width, height: 900 });
      await open(page, pt ? "/pt-BR/jobs" : "/jobs");
      const name = pt ? "Compatibilidade com seu currículo" : "Fit with your resume";
      const shot = async (what: string) => {
        if (process.env.OUT) await page.waitForTimeout(1200).then(() => page.screenshot({ path: `${process.env.OUT}/site-${what}-${width}-${pt ? "pt" : "en"}.png` }));
      };
      const fits = async () => {
        for (const score of [75, 50, 12]) await expect(page.getByRole("img", { name: `${name}: ${score}/100` })).toBeVisible();
        await expect(page.getByRole("img", { name: new RegExp(`^${name}`) })).toHaveCount(3);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      };
      await fits();
      await shot("board");
      for (const [title, score] of [["Backend Engineer", 75], [jobs[1][0], 50], ["Data Scientist", 12]] as const) {
        await page.getByRole("button", { name: title, exact: true }).click();
        const dialog = page.getByRole("dialog", { name: title });
        await expect(dialog.getByRole("region", { name: `${name}: ${score}/100` })).toBeVisible();
        await expect(dialog.getByRole("list", { name: pt ? "No seu currículo" : "On your resume" })).toContainText("Python");
        await dialog.getByRole("region", { name }).scrollIntoViewIfNeeded();
        expect(await dialog.evaluate((d) => [...d.querySelectorAll("section li")].filter((e) => e.getBoundingClientRect().right > innerWidth).length)).toBe(0);
        await shot(`job-${score}`);
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
      }
      await page.getByRole("button", { name: pt ? "Lista" : "List", exact: true }).click();
      await expect(page.getByRole("button", { name: "Designer", exact: true })).toBeVisible();
      await fits();
      await shot("list");
    });
