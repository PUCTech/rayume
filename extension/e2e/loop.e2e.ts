import type { BrowserContext, Page } from "@playwright/test";
import { account, api, expect, GREENHOUSE_URL, site, test } from "./fixtures";

test.use({ jobUrl: GREENHOUSE_URL });

const shot = async (page: Page, name: string) => {
  if (process.env.OUT) await page.waitForTimeout(900).then(() => page.screenshot({ path: `${process.env.OUT}/${name}.png` }));
};
async function signIn(context: BrowserContext, user: { email: string; password: string }) {
  const login = await context.newPage();
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: /Senha|Password/ }).fill(user.password);
  await login.getByRole("button", { name: /^(Entrar|Sign in)$/ }).click();
  await expect(login).not.toHaveURL(/\/login/);
  await login.close();
}

for (const pt of [false, true])
  test(`a job saved on the site is known here, tailored, then marked as applied (${pt ? "pt-BR" : "en"})`, async ({ context, job, popup }) => {
    test.slow();
    const user = await account();
    const call = (path: string, method = "GET", body?: unknown) =>
      fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
    if (pt) await call("/me", "PATCH", { language: "pt-BR" });
    const saved = await call("/job-postings", "POST", { title: job.title, company: job.company, url: job.url, description: job.description });
    await signIn(context, user);

    let page = await popup();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await expect(page.getByText(pt ? "Salva nas suas vagas" : "Saved to your jobs")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", pt ? "pt-BR" : "en");
    await expect(page.getByRole("button", { name: pt ? "Salvar" : "Save for later" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: /75\/100/ })).toBeVisible();
    await shot(page, `saved-${pt}`);

    await page.getByRole("button", { name: pt ? "Adaptar meu currículo" : "Tailor my resume" }).click();
    await expect(page.getByRole("status").filter({ hasText: /Writing|Compiling|Escrevendo|Gerando/ })).toBeVisible();
    await shot(page, `working-${pt}`);
    const apply = page.getByRole("button", { name: pt ? "Me candidatei" : "I applied" });
    await expect(apply).toBeVisible({ timeout: 30_000 });
    await shot(page, `result-${pt}`);

    await apply.click();
    await expect(page.getByText(pt ? /^Candidatura em/ : /^Applied on/)).toBeVisible();
    await shot(page, `applied-${pt}`);
    const [resume] = await call("/resumes");
    expect(await call(`/job-postings/${saved.public_id}`)).toMatchObject({ stage: "applied", sent_resume: { public_id: resume.public_id, version: resume.version } });

    const tab = await context.newPage();
    await tab.goto(GREENHOUSE_URL);
    await expect(tab.locator("rayume-pill")).toHaveCount(1);
    await expect
      .poll(async () => {
        const cdp = await context.newCDPSession(tab);
        const { nodes } = await cdp.send("Accessibility.getFullAXTree");
        await cdp.detach();
        return nodes.map((n) => n.name?.value);
      })
      .toContain(pt ? "Você já se candidatou" : "You applied");

    await page.getByRole("button", { name: pt ? "Desfazer" : "Undo", exact: true }).click();
    await expect(apply).toBeVisible();
    expect(await call(`/job-postings/${saved.public_id}`)).toMatchObject({ stage: "saved", applied_on: null });

    await page.evaluate(() => chrome.storage.local.clear());
    await page.close();
    page = await popup();
    await expect(page.getByRole("button", { name: pt ? "Baixar PDF" : "Download PDF" })).toBeVisible();
    expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true]);
    expect(errors).toEqual([]);
  });

for (const pt of [false, true])
  test(`with no job open, what to do next (${pt ? "pt-BR" : "en"})`, async ({ context, extensionId }) => {
    const user = await account();
    const call = (path: string, method: string, body: unknown) =>
      fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: JSON.stringify(body) }).then((r) => r.json());
    if (pt) await call("/me", "PATCH", { language: "pt-BR" });
    await signIn(context, user);
    const page = await context.newPage();
    await page.setViewportSize({ width: 400, height: 600 });
    await page.addInitScript(() => {
      chrome.tabs.query = (async () => []) as unknown as typeof chrome.tabs.query;
    });
    await page.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(page.getByRole("heading", { name: pt ? "Abra uma vaga" : "Open a job posting" })).toBeVisible();
    await shot(page, `nojob-${pt}`);

    const make = (company: string) => call("/job-postings", "POST", { title: "Backend Engineer", company, url: `https://jobs.lever.co/${company.toLowerCase()}/1`, description: "Python and Postgres." });
    const [met, ready] = [await make("Nubank"), await make("Stripe")];
    await make("Linear");
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    await call("/calendar/events", "POST", { job_posting_id: met.public_id, kind: "interview", day });
    await call("/resumes", "POST", { title: "Stripe", template: "classic", job_posting_id: ready.public_id });
    await page.reload();
    await expect(page.getByRole("heading", { name: pt ? "O que fazer agora" : "What to do next" })).toBeVisible();
    const rows = page.getByRole("listitem");
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText(pt ? /Nubank.*Entrevista/ : /Nubank.*Interview/);
    await expect(rows.nth(1)).toContainText(pt ? /Stripe.*Currículo pronto/ : /Stripe.*Resume ready/);
    await expect(rows.nth(2)).toContainText(pt ? /Linear.*sem currículo/ : /Linear.*no resume yet/);
    await shot(page, `next-${pt}`);
    const [prep] = await Promise.all([context.waitForEvent("page"), rows.nth(0).getByRole("button").click()]);
    await expect(prep).toHaveURL(new RegExp(`${site}/prep/${met.public_id}`));
  });

const inside = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll("header a, header button, main button, main a")].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth - 8 || e.getBoundingClientRect().left < 8)).map((e) => e.textContent));

for (const width of [320, 400])
  test(`a long Portuguese job and its buttons fit ${width} px`, async ({ context, extensionId, job }) => {
    const user = await account();
    await fetch(`${api}/me`, { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: JSON.stringify({ language: "pt-BR" }) });
    await signIn(context, user);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 600 });
    await page.addInitScript(
      (j) => {
        chrome.tabs.query = (async () => [{ id: 1, url: j.url }]) as unknown as typeof chrome.tabs.query;
        chrome.scripting.executeScript = (async () => [{ result: j }]) as unknown as typeof chrome.scripting.executeScript;
      },
      { ...job, title: "Pessoa Desenvolvedora Backend com Foco em Pagamentos Instantâneos e Plataformas", company: "Companhia Brasileira de Meios de Pagamento S.A.", description: `${job.description}\n`.repeat(40) },
    );
    await page.goto(`chrome-extension://${extensionId}/panel.html`);
    await expect(page.getByRole("button", { name: "Adaptar meu currículo" })).toBeVisible();
    await expect(page.getByRole("region", { name: /75\/100/ })).toBeVisible();
    await shot(page, `long-${width}`);
    expect(await inside(page)).toEqual([]);
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Salva nas suas vagas")).toBeVisible();
    await shot(page, `longsaved-${width}`);
    expect(await inside(page)).toEqual([]);
  });

for (const pt of [false, true])
  test(`what tailoring changed, why, and undoing one line (${pt ? "pt-BR" : "en"})`, async ({ context, job, popup }) => {
    test.slow();
    const user = await account();
    const call = (path: string, method = "GET", body?: unknown) =>
      fetch(`${api}${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
    if (pt) await call("/me", "PATCH", { language: "pt-BR" });
    await signIn(context, user);
    let page = await popup();
    await page.getByRole("button", { name: pt ? "Adaptar meu currículo" : "Tailor my resume" }).click();
    await expect(page.getByText(pt ? "A vaga pede: React" : "Job asks for: React")).toBeVisible({ timeout: 30_000 });

    const [{ public_id: id }] = await call("/resumes");
    const bullets = async (): Promise<string[]> => (await call(`/resumes/${id}`)).content.entries[0].bullets;
    const [line] = await bullets();
    const { rewrites } = (await call(`/resumes/${id}`)).content;
    const was = rewrites.find((r: { now: string[] }) => r.now[0] === line).was;
    const undo = page.getByRole("button", { name: `${pt ? "Desfazer" : "Undo"}: ${line}` });
    await undo.click();
    const redo = page.getByRole("button", { name: `${pt ? "Refazer" : "Redo"}: ${was[0]}` });
    await expect(redo).toBeVisible();
    await expect.poll(bullets).toEqual(was);
    await shot(page, `edits-undone-${pt}`);
    await redo.click();
    await expect.poll(bullets).toEqual([line]);
    await expect(undo).toBeVisible();

    const { version, content } = await call(`/resumes/${id}`);
    const [first] = content.entries;
    const text = pt
      ? { now: "Desenvolvi APIs REST em Python que registram os pedidos de 40 restaurantes parceiros", was: ["Fiz o backend em Python dos pedidos de 40 restaurantes"], why: "Experiência com APIs REST", kept: "Escrevi testes automatizados com pytest", gone: "Atendi clientes no balcão e organizei o estoque", club: "Clube de xadrez" }
      : { now: "Built REST APIs in Python that record orders from 40 partner restaurants", was: ["Made the Python backend for orders from 40 restaurants"], why: "Experience with REST APIs", kept: "Wrote automated tests with pytest", gone: "Served customers at the counter and organised stock", club: "Chess club" };
    await call(`/resumes/${id}/versions`, "POST", {
      base_version: version,
      content: {
        ...content,
        entries: [{ ...first, bullets: [text.now, text.kept] }],
        rewrites: [{ now: [text.now], was: text.was, why: text.why }, ...content.rewrites.filter((r: { now: string[] }) => r.now[0] === content.profile.summary)],
        left_out: [{ ...first, bullets: [text.gone] }, { ...first, type: "volunteering", title: text.club, organization: null, bullets: ["Ran it"] }],
      },
    });
    await page.evaluate(() => chrome.storage.local.clear());
    await page.close();
    page = await popup();
    await expect(page.getByText(`${pt ? "A vaga pede" : "Job asks for"}: ${text.why}`)).toBeVisible();
    const thumb = page.getByRole("button", { name: pt ? /^Abrir o currículo/ : "Open the resume in a new tab" });
    expect(await thumb.evaluate((e) => [...e.children].every((c) => (c as HTMLElement).offsetParent === e || getComputedStyle(c).position !== "absolute"))).toBe(true);
    await shot(page, `edits-${pt}`);
    await page.getByRole("button", { name: text.now, exact: true }).click();
    await expect(page.getByText(text.was[0])).toBeVisible();
    await shot(page, `edits-original-${pt}`);
    await page.getByRole("button", { name: pt ? "Ficou de fora (2)" : "Left out (2)" }).click();
    await page.getByRole("button", { name: `${pt ? "Pôr de volta" : "Put back"}: ${text.gone}` }).click();
    await expect.poll(bullets).toEqual([text.now, text.kept, text.gone]);
    await page.getByRole("button", { name: `${pt ? "Pôr de volta" : "Put back"}: ${text.club}` }).click();
    await expect.poll(async () => (await call(`/resumes/${id}`)).content.entries.length).toBe(2);
    await shot(page, `edits-left-${pt}`);

    const latest = await call(`/resumes/${id}`);
    await call(`/resumes/${id}/versions`, "POST", { base_version: latest.version, content: { ...latest.content, entries: [{ ...first, bullets: ["Mine now"] }] } });
    await page.getByRole("button", { name: `${pt ? "Desfazer" : "Undo"}: ${text.now}` }).click();
    await expect(page.getByRole("alert")).toContainText(pt ? "Mude no editor" : "Change it in the editor");
    expect(await bullets()).toEqual(["Mine now"]);
    expect(await inside(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(page.url().replace("popup.html", "panel.html"));
    await page.getByRole("button", { name: pt ? "Ficou de fora (2)" : "Left out (2)" }).click();
    await shot(page, `edits-320-${pt}`);
    expect(await inside(page)).toEqual([]);
  });
