import type { BrowserContext, Page } from "@playwright/test";
import { account, api, expect, site, test, type Job } from "./fixtures";

// What the job asks for and which of it is on the resume (docs/extension/README.md#the-fit-score), in the popup and the panel
const words = {
  en: { name: "Fit with your resume", have: "On your resume", miss: "Not on it yet", asks: "What it asks for", tailor: "Tailor my resume" },
  "pt-BR": { name: "Compatibilidade com seu currículo", have: "No seu currículo", miss: "Ainda não está nele", asks: "O que a vaga pede", tailor: "Adaptar meu currículo" },
};
const shot = async (page: Page, name: string) => {
  if (process.env.OUT) await page.waitForTimeout(1200).then(() => page.screenshot({ path: `${process.env.OUT}/${name}.png` }));
};
async function signedIn(context: BrowserContext, language: keyof typeof words) {
  const user = await account();
  const call = (path: string, method = "GET", body?: unknown) =>
    fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
  await call("/me", "PATCH", { language });
  const login = await context.newPage();
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: /Senha|Password/ }).fill(user.password);
  await login.getByRole("button", { name: /^(Entrar|Sign in)$/ }).click();
  await expect(login).not.toHaveURL(/\/login/);
  await login.close();
  // the worker's requests aren't the pages': count its AI calls from inside
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await worker.evaluate(() => {
    const real = fetch;
    const counted = self as unknown as { asked: string[] };
    counted.asked = [];
    globalThis.fetch = (input, init) => {
      const path = String(input).match(/\/job-postings\/(fit|skills)$/)?.[1];
      if (path) counted.asked.push(path);
      return real(input, init);
    };
  });
  return { call, worker, asked: () => worker.evaluate(() => [...(self as unknown as { asked: string[] }).asked].sort()) };
}
async function openOn(context: BrowserContext, id: string, job: Job, screen = "popup", width = 400) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 600 });
  await page.addInitScript((j) => {
    chrome.tabs.query = (async () => [{ id: 1, url: j.url }]) as unknown as typeof chrome.tabs.query;
    chrome.scripting.executeScript = (async () => [{ result: j }]) as unknown as typeof chrome.scripting.executeScript;
  }, job);
  await page.goto(`chrome-extension://${id}/${screen}.html`);
  return page;
}
const list = (page: Page, name: string) => page.getByRole("list", { name }).getByRole("listitem");

for (const language of ["en", "pt-BR"] as const) {
  const t = words[language];
  test(`a job that isn't saved: its skills, asked for once, and nothing stored (${language})`, async ({ context, extensionId, job }) => {
    const { call, worker, asked } = await signedIn(context, language);
    let page = await openOn(context, extensionId, job);
    await expect(list(page, t.have)).toHaveText(["Python", "PostgreSQL"]);
    await expect(list(page, t.miss)).toHaveText(["React", "Docker"]);
    await expect(page.getByRole("region", { name: `${t.name}: 75/100` })).toBeVisible();
    await shot(page, `unsaved-${language}`);
    expect(await asked()).toEqual(["fit", "skills"]);
    expect(await call("/job-postings")).toEqual([]);

    // from the cache, and an entry from before the skills were kept with the score still gets them
    await page.close();
    page = await openOn(context, extensionId, job);
    await expect(list(page, t.miss)).toHaveCount(2);
    expect(await asked()).toEqual(["fit", "skills"]);
    await page.close();
    const at = await worker.evaluate(async () => {
      const [key, fits] = Object.entries(await chrome.storage.local.get(null)).find(([k]) => k.startsWith("fits:")) as [string, Record<string, { skills?: unknown; at: number }>];
      const [entry] = Object.values(fits);
      delete entry.skills;
      entry.at -= 86_400_000;
      await chrome.storage.local.set({ [key]: fits });
      return entry.at;
    });
    page = await openOn(context, extensionId, job);
    await expect(list(page, t.miss)).toHaveCount(2);
    expect(await asked()).toEqual(["fit", "skills", "skills"]);
    // and they expire with that score, not a week from now
    expect(await worker.evaluate(async () => Object.entries(await chrome.storage.local.get(null)).filter(([k]) => k.startsWith("fits:")).flatMap(([, f]) => Object.values(f as Record<string, { at: number }>).map((e) => e.at)))).toEqual([at]);
  });

  test(`a saved job's skills are the ones it was saved with, with no AI call (${language})`, async ({ context, extensionId, job }) => {
    const { call, asked } = await signedIn(context, language);
    await call("/job-postings", "POST", { title: job.title, company: job.company, url: job.url, description: job.description });
    const page = await openOn(context, extensionId, job);
    await expect(list(page, t.have)).toHaveText(["Python", "PostgreSQL"]);
    await expect(list(page, t.miss)).toHaveText(["React", "Docker"]);
    await shot(page, `saved-${language}`);
    expect(await asked()).toEqual([]);
  });

  test(`the skills fail and the score stays, with no error (${language})`, async ({ context, extensionId, job }) => {
    const { asked } = await signedIn(context, language);
    const page = await openOn(context, extensionId, { ...job, description: `${job.description} [noskills]` });
    await expect(page.getByRole("region", { name: `${t.name}: 75/100` })).toBeVisible();
    await expect.poll(asked).toEqual(["fit", "skills"]);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    await expect(page.getByRole("list", { name: t.have })).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await shot(page, `failed-${language}`);
  });

  for (const [screen, width, score] of [["popup", 400, "mid"], ["panel", 320, "low"]] as const)
    test(`18 skills with long names fit ${width} px (${language})`, async ({ context, extensionId, job }) => {
      await signedIn(context, language);
      const page = await openOn(context, extensionId, { ...job, description: `${job.description} [many] [${score}]` }, screen, width);
      await expect(list(page, t.miss).first()).toBeVisible();
      const tailor = page.getByRole("button", { name: t.tailor });
      await expect(tailor).toBeInViewport({ ratio: 1 });
      await shot(page, `many-${width}-${language}`);
      const outside = () => page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => e.textContent));
      expect(await outside()).toEqual([]);
      const more = page.getByRole("button", { name: language === "en" ? /^Show \d+ more$/ : /^Mostrar mais \d+$/ });
      while (await more.count()) await more.first().click();
      expect((await list(page, t.have).count()) + (await list(page, t.miss).count())).toBe(18);
      expect(await outside()).toEqual([]);
      await expect(tailor).toBeInViewport({ ratio: 1 });
      await shot(page, `many-open-${width}-${language}`);
    });
}

test("the score doesn't wait for the skills, whose place is held", async ({ context, extensionId, job }) => {
  await signedIn(context, "en");
  const page = await openOn(context, extensionId, { ...job, description: `${job.description} [slow]` });
  await expect(page.getByRole("region", { name: /75\/100/ })).toBeVisible();
  await expect(page.locator("[aria-busy=true]")).toBeVisible();
  await expect(page.getByRole("list", { name: "On your resume" })).toHaveCount(0);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/loading.png` });
  await expect(list(page, "On your resume")).toHaveCount(2);
});

test("reduced motion shows the finished score at once", async ({ context, extensionId, job }) => {
  await signedIn(context, "en");
  const page = await openOn(context, extensionId, job);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const seen = await page.getByRole("img", { name: "75/100" }).textContent();
  expect(seen).toBe("75/100");
});
