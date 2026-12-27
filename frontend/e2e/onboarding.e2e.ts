import { expect, test, type Page, type Route } from "@playwright/test";
import { aboutYou, CV, noLinks, onboard, open, pasteCv, signUp } from "./helpers";

const h = (page: Page, name: string | RegExp) => expect(page.getByRole("heading", { name })).toBeVisible({ timeout: 30_000 });
const next = (page: Page) => page.getByRole("button", { name: "Continue" }).click();
const skip = (page: Page) => page.getByRole("button", { name: "Skip" }).click();
const start = "Start with what you already have";
// GitHub's answer when it holds a project the "[student]" CV has too
const onCvToo = (page: Page, r: Route) => {
  const url = "https://github.com/ana/mapa-do-bandejao";
  const data = { title: "mapa-do-bandejao", organization: null, start: "2024-03", end: "2024-11", location: null, bullets: ["Built the queue map in React"], hard_skills: ["React"], soft_skills: [] };
  return r.fulfill({
    headers: { "access-control-allow-origin": new URL(page.url()).origin, "access-control-allow-credentials": "true" },
    json: { username: "ana", proposals: [{ repository: "mapa-do-bandejao", url, raw_text: url, data }], known: [], skipped: [], bare: [], unread: [] },
  });
};

test("a pasted CV becomes the Master Resume, the only one in /resumes, that downloads as a typeset PDF", async ({ page }) => {
  await onboard(page);
  await expect(page.getByRole("heading", { name: "Master resume" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Open / })).toHaveCount(1);
  await page.getByRole("link", { name: "Open Master resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/master$/);
  // its name is its own
  await expect(page.getByRole("button", { name: "Rename" })).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

test("the links come before the CV is read, filled in from it, and go on the resume", async ({ page }) => {
  await signUp(page);
  let read = false;
  page.on("request", (r) => (read ||= r.url().includes("/experiences/import")));
  await page.getByRole("button", { name: "Paste it or say it" }).click();
  await page.getByRole("textbox", { name: "Paste it or say it" }).fill(`Test User\nme@example.com | linkedin.com/in/test-user\n${CV}`);
  await next(page);
  await h(page, "Where can people find you?");
  await expect(page.getByRole("textbox", { name: "LinkedIn" })).toHaveValue("linkedin.com/in/test-user");
  // it says the CV is in, and shows it
  await expect(page.getByText(/^Your CV is in\./)).toBeVisible();
  await expect(page.getByText("me@example.com | linkedin.com/in/test-user")).toBeVisible();
  // back keeps the CV
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("textbox", { name: "Paste it or say it" })).toHaveValue(/linkedin\.com/);
  await next(page);
  // a handle is enough; what isn't an address says so
  await page.getByRole("textbox", { name: "GitHub" }).fill("test-user");
  await page.getByRole("textbox", { name: "Portfolio" }).fill("not a site");
  await page.getByRole("button", { name: "Read my CV" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "isn't a web address" })).toBeVisible();
  await page.getByRole("textbox", { name: "Portfolio" }).fill("test-user.dev");
  expect(read).toBe(false);
  await page.getByRole("button", { name: "Read my CV" }).click();
  await aboutYou(page);
  await h(page, /already a resume/);
  await page.getByRole("button", { name: "Add my GitHub projects" }).click();
  const dialog = page.getByRole("dialog", { name: "Import from GitHub" });
  await expect(dialog.getByLabel("GitHub username or profile link")).toHaveValue("github.com/test-user");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await dialog.getByRole("button", { name: "Add 1 project" }).click();
  await h(page, "Found 2 things, and it's already a resume");
  const saved = page.waitForResponse((r) => r.url().endsWith("/me") && r.request().method() === "PATCH" && !!r.request().postDataJSON().preferences?.template);
  await page.getByRole("button", { name: "Save my resume" }).click();
  expect((await (await saved).json()).links).toEqual([
    { label: "LinkedIn", url: "https://linkedin.com/in/test-user" },
    { label: "GitHub", url: "https://github.com/test-user" },
    { label: "Portfolio", url: "https://test-user.dev/" },
  ]);
});

for (const width of [390, 1440])
  test(`a dropped CV waits on the first page until Continue, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await signUp(page);
    await h(page, start);
    const go = page.getByRole("button", { name: "Continue" });
    await expect(go).toBeDisabled();
    const drop = (name: string) =>
      page.evaluate((name) => {
        const data = new DataTransfer();
        data.items.add(new File(["Software engineering intern, Acme, 2025"], name, { type: "text/plain" }));
        for (const type of ["dragenter", "drop"]) window.dispatchEvent(new DragEvent(type, { dataTransfer: data, cancelable: true }));
      }, name);
    await drop("old.txt");
    await expect(page.getByText("Your CV is in.")).toBeVisible();
    await page.waitForTimeout(1500);
    await h(page, start);
    // another takes its place, and it can be taken out
    await drop("cv.txt");
    await expect(page.getByText("cv.txt")).toBeVisible();
    await expect(page.getByText("old.txt")).toHaveCount(0);
    await page.getByRole("button", { name: "Remove this file" }).click();
    await expect(go).toBeDisabled();
    await drop("cv.txt");
    await go.click();
    await h(page, "Where can people find you?");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("cv.txt")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await go.click();
    await noLinks(page);
    await aboutYou(page);
    await h(page, /already a resume/);
  });

test("reading GitHub goes on with its window closed, and the CV waits its turn", async ({ page }) => {
  await signUp(page);
  let reads = 0;
  let answer = () => {};
  const held = new Promise<void>((ok) => (answer = ok));
  const calls: string[] = [];
  page.on("response", (r) => r.request().method() === "POST" && /\/experiences\/(github|import)$/.test(r.url()) && calls.push(r.url().split("/").at(-1)!));
  await page.route("**/experiences/github", async (r) => {
    if (r.request().method() !== "POST") return r.continue();
    reads++;
    await held;
    await onCvToo(page, r);
  });
  const dialog = page.getByRole("dialog", { name: "Import from GitHub" });
  await page.getByRole("button", { name: "I have projects on GitHub" }).click();
  await dialog.getByLabel("GitHub username or profile link").fill("ana");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Reading your GitHub" }).click();
  await expect(dialog.getByText("Reading your repositories.")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();

  await pasteCv(page, "Ana [student]");
  await aboutYou(page);
  await expect(page.getByText("It starts as soon as your GitHub is read")).toBeVisible();
  expect(calls).toEqual([]);
  answer();
  await page.getByRole("radio", { name: /^Keep it in/ }).click({ timeout: 30_000 });
  await h(page, "Found 5 things, and it's already a resume");
  expect([reads, ...calls]).toEqual([1, "github", "import"]);
  // what it found is still there, without the project the CV had
  await page.getByRole("button", { name: "Choose which GitHub projects to add" }).click();
  await expect(dialog.getByText("Already in your experience")).toBeVisible();
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
});

test("a project taken from GitHub isn't written twice when the CV has it", async ({ page }) => {
  await signUp(page);
  await page.route("**/experiences/github", (r) => (r.request().method() === "POST" ? onCvToo(page, r) : r.continue()));
  const dialog = page.getByRole("dialog", { name: "Import from GitHub" });
  await page.getByRole("button", { name: "I have projects on GitHub" }).click();
  await dialog.getByLabel("GitHub username or profile link").fill("ana");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await dialog.getByRole("button", { name: "Add 1 project" }).click();
  await expect(page.getByRole("button", { name: "GitHub projects added" })).toBeVisible();
  await pasteCv(page, "Ana [student]");
  await aboutYou(page);
  await page.getByRole("radio", { name: /^Keep it in/ }).click({ timeout: 30_000 });
  await h(page, "Found 5 things, and it's already a resume");
});

test("a deleted account that comes back says so in onboarding", async ({ page }) => {
  await signUp(page);
  await open(page, "/onboarding?restored=1");
  await expect(page.getByText("Your account is back. It won't be erased.")).toBeVisible();
  await expect(page).toHaveURL(/\/onboarding$/);
});

test("a CV pasted before the page finished loading still gets asked about", async ({ page }) => {
  let read = () => {};
  const imported = new Promise<void>((ok) => (read = ok));
  page.on("response", (r) => r.url().endsWith("/experiences/import") && read());
  // what the page asks for on opening comes back only once the CV is in, and so already lists its entries
  await page.route((u) => u.pathname === "/experiences", async (r) => {
    if (r.request().method() === "GET") await imported;
    await r.continue();
  });
  await signUp(page);
  await pasteCv(page, CV);
  await imported;
  await page.waitForLoadState("networkidle");
  await aboutYou(page);
  await h(page, "Found one thing, and it's already a resume");
});

for (const width of [390, 1440])
  test(`what the CV left out is answered with taps, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await signUp(page);
    await h(page, start);
    const progress = page.getByRole("progressbar", { name: "Your progress" });
    // the account counts as done, so nobody starts from zero
    await expect(progress).toHaveAttribute("aria-valuenow", "25");
    await pasteCv(page, "Software engineering intern, Acme [gaps]");

    // asked while the CV is read
    await page.getByRole("radio", { name: "About to graduate" }).click();
    await h(page, "What are you going for?");
    await page.getByRole("radio", { name: "Junior back-end developer" }).click();
    await h(page, "Found one thing, and it's already a resume");
    await expect(page.getByRole("radio", { name: "Classic" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Answer 4 questions" }).click();

    await h(page, "When were you at Acme?");
    await expect(progress).toHaveAttribute("aria-valuetext", "4 left");
    await page.getByRole("radiogroup", { name: "Started" }).getByRole("radio", { name: "2023" }).click();
    // a start alone isn't an answer: whether they're still there is never assumed
    await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();
    await page.getByRole("radio", { name: "Still there" }).click();
    await next(page);

    await h(page, "What did you do at Acme?");
    await page.getByRole("checkbox", { name: "Fixed bugs" }).click();
    await page.getByRole("checkbox", { name: "Wrote tests" }).click();
    await next(page);
    // back shows what was answered
    await h(page, "Which city are you in?");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("checkbox", { name: "Fixed bugs" })).toBeChecked();
    await next(page);
    await page.getByRole("textbox", { name: "Which city are you in?" }).fill("Recife, Brazil");
    await next(page);

    await h(page, "Is any of this missing from your CV?");
    await page.getByRole("checkbox", { name: "Something I made" }).click();
    await next(page);
    await h(page, "What did you make, and who used it?");
    await expect(progress).toHaveAttribute("aria-valuetext", "Last one");
    await page.getByRole("textbox").fill("A Discord bot for my class");
    await next(page);

    // another look: the arrow keys move along the hand of templates, and the pick is kept for the resume
    await h(page, "Pick how it looks");
    await page.getByRole("radio", { name: "Classic" }).press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Jake's Resume" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radio", { name: "Jake's Resume" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Save my resume" }).click();
    await expect(page).toHaveURL(/\/resumes(\?new=\w+)?$/, { timeout: 30_000 });

    // the dates tapped win over what the AI wrote, and every answer went in once
    await open(page, "/settings/experience");
    await expect(page.getByRole("button", { name: /Acme.*2023–now/ })).toHaveCount(1);
    await expect(page.getByRole("region", { name: "Experience", exact: true }).getByRole("button", { name: /Acme/ })).toHaveCount(2);
    await open(page, "/settings/profile");
    await expect(page.getByRole("button", { name: "About to graduate" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("textbox", { name: "The role you want" })).toHaveValue("Junior back-end developer");
  });

test("a CV that opens with an introduction gets asked whether resumes should", async ({ page }) => {
  await signUp(page);
  await pasteCv(page, CV);
  await aboutYou(page);
  await page.getByRole("button", { name: /^Answer \d questions$/ }).click({ timeout: 30_000 });
  const ask = "Your CV opens with an introduction. Should your resumes too?";
  await h(page, ask);
  await expect(page.getByText("Student who builds web apps.").first()).toBeVisible();
  const saved = () => page.waitForResponse((r) => r.url().endsWith("/me") && r.request().method() === "PATCH");
  let sent = saved();
  await page.getByRole("radio", { name: "Leave it out" }).click();
  expect((await (await sent).json()).preferences.summary).toBe(false);
  await page.getByRole("button", { name: "Back" }).click();
  await h(page, ask);
  sent = saved();
  await page.getByRole("radio", { name: "Open with a summary" }).click();
  const me = await (await sent).json();
  expect([me.preferences.summary, me.summary]).toEqual([true, "Student who builds web apps."]);
});

test("someone with no CV gets a resume from what they tap and tell", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "I don't have a CV yet" }).click();
  await noLinks(page);
  await aboutYou(page);
  await h(page, "Which of these have you done?");
  await page.getByRole("checkbox", { name: "A job or internship" }).click();
  await next(page);
  await h(page, "Where did you work, and what did you do?");
  await page.getByRole("textbox").fill("Intern at Acme in 2024, I built a dashboard");
  await next(page);
  await skip(page);
  await h(page, "Pick how it looks");
  await expect(page.getByRole("button", { name: "Save my resume" })).toBeEnabled({ timeout: 30_000 });
});

test("telling nothing leads back to the start, with why", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "I don't have a CV yet" }).click();
  await noLinks(page);
  for (const name of ["Where are you right now?", "What are you going for?", "Which of these have you done?", "Which city are you in?"]) {
    await h(page, name);
    await skip(page);
  }
  await h(page, start);
  await expect(page.getByRole("alert").filter({ hasText: "I couldn't find any jobs" })).toBeVisible();
});

test("GitHub projects are a way to start", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "I have projects on GitHub" }).click();
  const dialog = page.getByRole("dialog", { name: "Import from GitHub" });
  await dialog.getByLabel("GitHub username or profile link").fill("ana");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await dialog.getByRole("button", { name: "Add 1 project" }).click();
  await expect(page.getByRole("button", { name: "GitHub projects added" })).toBeVisible();
  await next(page);
  // the one just read
  await expect(page.getByRole("textbox", { name: "GitHub" })).toHaveValue("github.com/ana");
  await noLinks(page);
  await aboutYou(page);
  await h(page, "Found one thing, and it's already a resume");
});

test("an answer that didn't go in says so, and goes in on the second try", async ({ page }) => {
  await signUp(page);
  await pasteCv(page, "Software engineering intern, Acme [gaps]");
  await aboutYou(page);
  await page.getByRole("button", { name: "Answer 4 questions" }).click({ timeout: 30_000 });
  await skip(page);
  await h(page, "What did you do at Acme?");
  await page.route("**/refine", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
  await page.getByRole("checkbox", { name: "Fixed bugs" }).click();
  await next(page);
  const alert = page.getByRole("alert").filter({ hasText: "One answer didn't go in." });
  await expect(alert).toBeVisible();
  // nothing waits for it: the next question is there already
  await h(page, "Which city are you in?");
  await page.unroute("**/refine");
  const again = page.waitForResponse((r) => r.url().endsWith("/refine") && r.ok());
  await alert.getByRole("button", { name: "Try again" }).click();
  await again;
  await expect(alert).toBeHidden();
});

test("a line can be said out loud, in Portuguese too", async ({ page }) => {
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
  await h(page, start);
  await page.getByRole("banner").getByText("Português").click();
  await page.getByRole("button", { name: "Quero colar ou falar" }).click();
  await page.getByRole("button", { name: "Falar", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Quero colar ou falar" })).toHaveValue(/bot de Discord/);
  expect(await page.evaluate(() => (window as unknown as { heardIn: string }).heardIn)).toBe("pt-BR");
  await page.getByRole("button", { name: "Continuar" }).click();
  await h(page, "Onde as pessoas encontram você?");
  await page.getByRole("button", { name: "Ler meu CV" }).click();
  await h(page, "Qual é o seu momento?");
});

test("a file answers a question: its text goes in the box", async ({ page }) => {
  await signUp(page);
  await pasteCv(page, "Software engineering intern, Acme [gaps]");
  await aboutYou(page);
  await page.getByRole("button", { name: "Answer 4 questions" }).click({ timeout: 30_000 });
  await skip(page);
  await h(page, "What did you do at Acme?");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add a file" }).click();
  await (await chooser).setFiles({ name: "acme.md", mimeType: "text/markdown", buffer: Buffer.from("I built the billing page.") });
  await expect(page.getByRole("textbox")).toHaveValue("I built the billing page.");
});

test("a reload opens on the resume, without reading the CV again", async ({ page }) => {
  await signUp(page);
  await pasteCv(page, "Software engineering intern, Acme, 2025");
  await aboutYou(page);
  await h(page, /already a resume/);
  await page.reload();
  await h(page, /already a resume/);
  await expect(page.getByRole("button", { name: "Save my resume" })).toBeEnabled();
});

test("when the CV holds nothing for a resume, Rayume asks for a few lines", async ({ page }) => {
  await signUp(page);
  await pasteCv(page, "[nothing]");
  await h(page, start);
  await expect(page.getByRole("alert").filter({ hasText: "I couldn't find any jobs, projects or schools" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Save my resume" })).toHaveCount(0);
});

test("a CV that couldn't be read is still there to try again", async ({ page }) => {
  await signUp(page);
  await page.route("**/experiences/import**", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
  await pasteCv(page, "Software engineering intern, Acme, 2025");
  await expect(page.getByRole("alert").filter({ hasText: "couldn't reach Rayume" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Paste it or say it" })).toHaveValue("Software engineering intern, Acme, 2025");
  await page.unroute("**/experiences/import**");
  await next(page);
  await noLinks(page);
  await aboutYou(page);
  await h(page, /already a resume/);
});

test("a CV comes in from the file picker or pasted as a copied file, read on the device", async ({ page }) => {
  await signUp(page);
  await h(page, start);
  // a file it can't read is turned away with why
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([137, 80, 78, 71])], "photo.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, cancelable: true }));
  });
  await expect(page.getByRole("alert").filter({ hasText: "That isn't a PDF or a text file." })).toBeVisible();

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Drop your CV here/ }).click();
  await (await chooser).setFiles("public/resumes/classic.pdf");
  await expect(page.getByText("classic.pdf")).toBeVisible();
  await next(page);
  await noLinks(page);
  await aboutYou(page);
  await h(page, /already a resume/);
});

test("a Lattes comes in from the zip it downloads as, without what a resume doesn't need", async ({ page }) => {
  await signUp(page);
  await h(page, start);
  await page.getByRole("button", { name: "I have a Lattes" }).click();
  await expect(page.getByRole("link", { name: "Find my Lattes" })).toBeVisible();
  const pick = page.locator('input[type="file"]').first();
  await pick.setInputFiles({ name: "other.zip", mimeType: "application/zip", buffer: Buffer.from("PK not really") });
  await expect(page.getByRole("alert").filter({ hasText: "That isn't a Lattes file." })).toBeVisible();

  const sent = page.waitForRequest((r) => r.url().endsWith("/experiences/import") && r.method() === "POST");
  await pick.setInputFiles("e2e/lattes.zip");
  await next(page);
  await noLinks(page);
  const { text } = (await sent).postDataJSON();
  for (const kept of [
    "Rio de Janeiro, RJ, Brasil",
    "Graduação em Ciência da Computação, Universidade Exemplo, 2022 - atual",
    "Monitora de Programação I, Universidade Exemplo, 03/2024 - 12/2024",
    "Aluna de iniciação científica, Universidade Exemplo, 08/2025 - atual",
    "Papel: integrante de uma equipe de 3 pessoas",
    "Link: https://github.com/exemplo/bandejao",
    "Banco de Dados com SQL, Fundação Exemplo, 2023, 40 horas",
    "Inglês (fala razoavelmente)",
  ])
    expect(text).toContain(kept);
  expect(text).not.toMatch(/00000000191|Carlos|Marta|Pedro|Ana Orientadora|Joana|35270000|Rua do Campus|gerado automaticamente|Colégio|Congresso Assistido|01012004/);
  await aboutYou(page);
  await h(page, /already a resume/);
});

test("closing onboarding early leaves it open to come back to", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Finish later" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding$/);
  await h(page, start);
});
