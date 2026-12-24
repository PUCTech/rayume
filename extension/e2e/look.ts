import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { account, api, expect, GREENHOUSE_URL, site, test } from "./fixtures";

// Every screen of the extension, in one picture a language: npm run look
const out = process.env.OUT ?? ".look";
const popupSize = { width: 400, height: 600 };
const panelSize = { width: 360, height: 760 };

test.use({ jobUrl: GREENHOUSE_URL });

for (const pt of [false, true])
  test(`every screen (${pt ? "pt-BR" : "en"})`, async ({ context, extensionId, job }) => {
    const lang = pt ? "pt-br" : "en";
    mkdirSync(out, { recursive: true });
    const screens: { name: string; src: string; width: number }[] = [];
    const problems: string[] = [];
    const shot = async (page: Page, name: string) => {
      await page.waitForTimeout(900); // the entrance animations
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (extra > 0) problems.push(`${name}: scrolls sideways by ${extra}px`);
      const image = await page.screenshot({ path: `${out}/${name}-${lang}.png` });
      screens.push({ name, src: `data:image/png;base64,${image.toString("base64")}`, width: page.viewportSize()!.width });
    };
    const show = async (at: typeof job | null, size = popupSize) => {
      const page = await context.newPage();
      page.on("pageerror", (e) => problems.push(e.message));
      await page.setViewportSize(size);
      await page.addInitScript((language) => Object.defineProperty(navigator, "language", { get: () => language }), pt ? "pt-BR" : "en-US");
      await page.addInitScript((j) => {
        if (!globalThis.chrome?.tabs) return;
        chrome.tabs.query = (async () => (j ? [{ id: 1, url: j.url, active: true }] : [])) as unknown as typeof chrome.tabs.query;
        chrome.scripting.executeScript = (async () => [{ result: j }]) as unknown as typeof chrome.scripting.executeScript;
      }, at);
      await page.goto(`chrome-extension://${extensionId}/${size === panelSize ? "panel" : "popup"}.html`);
      return page;
    };

    const user = await account();
    const call = async (path: string, method = "GET", body?: unknown) => {
      const res = await fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: body ? JSON.stringify(body) : undefined });
      if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
      return res.json();
    };
    if (pt) await call("/me", "PATCH", { language: "pt-BR" });

    const tab = await context.newPage();
    await tab.setViewportSize({ width: 640, height: 220 });
    await tab.goto(GREENHOUSE_URL);
    await expect(tab.locator("rayume-pill")).toHaveCount(1);
    let page = await show(job);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await shot(page, "signed-out");
    await page.close();

    const login = await context.newPage();
    await login.goto(`${site}/login`, { waitUntil: "networkidle" });
    await login.getByRole("textbox", { name: "Email" }).fill(user.email);
    await login.getByRole("textbox", { name: /Senha|Password/ }).fill(user.password);
    await login.getByRole("button", { name: /^(Entrar|Sign in)$/ }).click();
    await expect(login).not.toHaveURL(/\/login/);
    await login.close();

    page = await show(null);
    await expect(page.getByRole("heading", { name: pt ? "Abra uma vaga" : "Open a job posting" })).toBeVisible();
    await shot(page, "no-job");
    const make = (company: string) => call("/job-postings", "POST", { title: "Backend Engineer", company, url: `https://jobs.lever.co/${company.toLowerCase()}/1`, description: "Python and Postgres." });
    const [met, ready] = [await make("Nubank"), await make("Stripe")];
    await make("Linear");
    await call("/calendar/events", "POST", { job_posting_id: met.public_id, kind: "interview", day: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10) });
    await call("/resumes", "POST", { title: "Stripe", template: "classic", job_posting_id: ready.public_id });
    await page.reload();
    await expect(page.getByRole("listitem")).toHaveCount(3);
    await shot(page, "next");
    await page.close();

    page = await show(job);
    const tailor = page.getByRole("button", { name: pt ? "Adaptar meu currículo" : "Tailor my resume" });
    await expect(page.getByRole("region", { name: /75/ })).toBeVisible();
    await shot(page, "job");
    await page.getByRole("button", { name: /^(Your account|Sua conta)/ }).click();
    await shot(page, "account-menu");
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByRole("button", { name: pt ? "Salvar" : "Save for later", exact: true }).click();
    await expect(page.getByText(pt ? "Salva nas suas vagas" : "Saved to your jobs")).toBeVisible();
    await shot(page, "saved");
    await tailor.click();
    await expect(page.getByRole("status").filter({ hasText: /Writing|Compiling|Escrevendo|Gerando/ })).toBeVisible();
    await shot(page, "working");
    const apply = page.getByRole("button", { name: pt ? "Me candidatei" : "I applied" });
    await expect(apply).toBeVisible({ timeout: 30_000 });

    // the fake AI changes one line: write a fuller result, as a real job gives
    const { public_id: id } = (await call("/resumes")).find((r: { title: string }) => r.title !== "Stripe");
    const { version, content } = await call(`/resumes/${id}`);
    const [first] = content.entries;
    const now = pt ? "Desenvolvi APIs REST em Python que registram os pedidos de 40 restaurantes" : "Built REST APIs in Python that record orders from 40 restaurants";
    await call(`/resumes/${id}/versions`, "POST", {
      base_version: version,
      content: {
        ...content,
        entries: [{ ...first, bullets: [now] }],
        rewrites: [...content.rewrites.filter((r: { now: string[] }) => r.now[0] === content.profile.summary), { now: [now], was: [pt ? "Fiz o backend em Python dos pedidos de 40 restaurantes" : "Made the Python backend for orders from 40 restaurants"], why: pt ? "Experiência com APIs REST" : "Experience with REST APIs" }],
        left_out: [{ ...first, bullets: [pt ? "Atendi clientes no balcão e organizei o estoque" : "Served customers at the counter and organised stock"] }],
      },
    });
    await page.evaluate(() => chrome.storage.local.clear());
    await page.reload();
    await expect(page.getByRole("button", { name: now, exact: true })).toBeVisible();
    await expect(page.locator("canvas, img").first()).toBeVisible();
    await shot(page, "result");
    await page.getByRole("button", { name: now, exact: true }).click();
    await page.getByRole("button", { name: /^(Left out|Ficou de fora)/ }).click();
    await shot(page, "result-open");
    await apply.click();
    await expect(page.getByText(/^(Applied on|Candidatura em)/)).toBeVisible();
    await shot(page, "applied");
    await page.evaluate(async (error) => {
      const [key, entry] = Object.entries(await chrome.storage.local.get()).find(([k]) => k.startsWith("job:"))!;
      await chrome.storage.local.set({ [key]: { ...(entry as object), error } });
    }, pt ? "Muitos pedidos. Espere um minuto e tente de novo." : "Too many requests. Wait a minute and try again.");
    await expect(page.getByRole("alert")).toBeVisible();
    await shot(page, "error");
    await page.close();

    page = await show({ ...job, title: "Data Intern", company: "Acme", url: "https://jobs.lever.co/acme/1" }, panelSize);
    await expect(page.getByRole("button", { name: /^(Tailor my resume|Adaptar meu currículo)$/ })).toBeVisible();
    await expect(page.getByRole("region", { name: /75/ })).toBeVisible();
    await shot(page, "panel");
    await page.close();
    await tab.reload();
    await expect(tab.locator("rayume-pill")).toHaveCount(1);
    await shot(tab, "pill-on-the-job-page");

    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 1320, height: 900 });
    await sheet.setContent(
      `<style>body{margin:0;padding:32px;background:#e9e9ee;font:600 22px system-ui;display:flex;flex-wrap:wrap;gap:32px 28px;align-items:flex-start}figure{margin:0}figcaption{margin-bottom:10px}img{display:block;border-radius:14px}</style>` +
        screens.map((s) => `<figure><figcaption>${s.name.replaceAll("-", " ")}</figcaption><img width="${s.width}" src="${s.src}"></figure>`).join(""),
      { waitUntil: "load" },
    );
    await sheet.screenshot({ path: `${out}/all-${lang}.png`, fullPage: true });
    expect(problems).toEqual([]);
  });
