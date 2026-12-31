import { expect, test, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { chat, connect } from "./chat";
import { logIn, newUser, open } from "./helpers";
import { api } from "./stack";

// The views Claude and ChatGPT draw beside a tool call (backend/src/backend/mcp_views), in a stand-in for the app
const day = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA");

async function ana(language: "en" | "pt-BR" = "en") {
  const app = await connect({ name: "Ana Souza", language });
  const { experience_id } = await app.call<{ experience_id: string }>("add_experience", {
    type: "professional",
    data: { title: "Software engineering intern", organization: "Loja Verde", start: "2025-02", end: "2026-06", bullets: ["Helped move the Queue<string> service to Python", "Wrote automated tests"], hard_skills: ["Python"] },
  });
  const { job_id } = await app.call<{ job_id: string }>("save_job", { title: "Backend <b>Developer</b>", company: "Nubank", description: "Python and PostgreSQL" });
  const { resume_id } = await app.call<{ resume_id: string }>("save_tailored_resume", { job_id, entries: [{ experience_id, bullets: ["Moved the Queue<string> service to Python with the team", 1] }] });
  return { ...app, job_id, resume_id };
}

test("the resume in the chat: what changed, a new look, an older version", async ({ page }) => {
  const user = await ana();
  const app = await chat(page, user);
  const { view, answer } = await app.show("get_resume_pdf", { resume_id: user.resume_id }, { hold: true });
  await expect(view.getByRole("img", { name: "Typesetting" })).toBeVisible();
  await answer();
  await expect(view.getByRole("img", { name: "Page 1 of 1" })).toBeVisible();
  // other people's text stays text
  await expect(view.getByRole("heading", { name: "Nubank, Backend <b>Developer</b>" })).toBeVisible();
  await expect(view.getByText("1 line changed from your Master Resume")).toBeVisible();
  await view.getByRole("button", { name: "Download" }).click();
  await expect.poll(() => app.files).toMatchObject([{ mimeType: "application/pdf" }]);

  await view.getByRole("button", { name: "See changes and styles" }).click();
  await expect(view.locator("ins", { hasText: "Moved" })).toBeVisible();
  await expect(view.locator("del", { hasText: "Helped move" })).toBeVisible();
  // only our own bold, italic and underline tags go: what looks like another is the user's words
  await expect(view.locator(".change", { hasText: "Queue<string> service" })).toBeVisible();

  // a look is tried before it's kept
  await view.getByRole("tab", { name: "Look" }).click();
  await view.getByRole("button", { name: "11 pt" }).click();
  await view.getByRole("button", { name: "Keep this look" }).click();
  await expect(view.getByText("Version 2")).toBeVisible();

  await view.getByRole("tab", { name: "Changes" }).click();
  await view.getByRole("button", { name: "Undo" }).click();
  await expect(view.getByText("This resume says what your Master Resume says.")).toBeVisible();
  await expect(view.getByText("Version 3")).toBeVisible();
  await expect.poll(() => app.said.at(-1)).toMatchObject({ method: "ui/update-model-context", text: expect.stringContaining(user.resume_id) });

  await view.getByRole("tab", { name: "Versions" }).click();
  await view.getByRole("button", { name: /^Version 1/ }).click();
  await expect(view.getByText("You're looking at version 1")).toBeVisible();
  await view.getByRole("button", { name: "Bring this version back" }).click();
  await expect(view.getByText(/^Version 4/).first()).toBeVisible();
  await view.getByRole("tab", { name: "Changes" }).click();
  await expect(view.locator("ins", { hasText: "Moved" })).toBeVisible();

  await view.getByRole("button", { name: "Compare with Master Resume" }).click();
  await expect(view.getByRole("heading", { name: "Master Resume" })).toBeVisible();
});

test("the job search in the chat: a resume sent, news taken back, a date for the calendar", async ({ page }) => {
  const user = await ana();
  const app = await chat(page, user);
  const { view } = await app.show("show_job_search");
  await expect(view.getByRole("button", { name: "1 Ready to send" })).toBeVisible();
  await view.getByRole("button", { name: "Check my email" }).click();
  await expect.poll(() => app.said.at(-1)).toMatchObject({ method: "ui/message", text: expect.stringContaining("Check my email") });
  await view.getByRole("button", { name: "Open job search" }).click();

  await view.getByRole("button", { name: "I sent it" }).click();
  await expect(view.getByRole("button", { name: "1 Applied" })).toBeVisible();
  await view.getByRole("button", { name: "Undo" }).click();
  await expect(view.getByRole("button", { name: "1 Ready to send" })).toBeVisible();

  // what the user's own assistant read in their email
  const news = { job_id: user.job_id, kind: "interview", happened_on: day(0), summary: "Marina asked for a call", email_id: "m1", starts_at: `${day(3)}T17:00:00Z`, minutes: 45 };
  await user.call("record_news", { news: [news], checked_email: true });
  const again = await app.show("show_job", { job_id: user.job_id });
  await expect(again.view.getByText("They want an interview")).toBeVisible();
  await expect(again.view.getByText("Interviewing")).toBeVisible();
  await again.view.getByRole("button", { name: "Open", exact: true }).click();
  await again.view.getByRole("button", { name: "Add to my calendar" }).click();
  await expect.poll(() => app.files.at(-1)?.mimeType).toBe("text/calendar");
  await again.view.getByRole("tab", { name: "Calendar" }).click();
  if (day(3).slice(0, 7) !== day(0).slice(0, 7)) await again.view.getByRole("button", { name: "Next month" }).click(); // the month's last days
  await expect(again.view.getByRole("button", { name: /Interview, Nubank/ })).toBeVisible();
  await again.view.getByRole("tab", { name: "Applications" }).click();
  await again.view.getByRole("button", { name: "Undo" }).click();
  await expect(again.view.getByText("They want an interview")).toBeHidden();
  await expect(again.view.getByRole("button", { name: "Saved", pressed: true })).toBeVisible();
});

test("a button held down while an earlier change comes back still works", async ({ page }) => {
  const user = await ana();
  // the earlier change's answer is held until the button is down: any sooner and the redraw moves the button from under the mouse
  let gate = Promise.resolve(), searches = 0, down = () => {};
  const held = new Promise<void>((ok) => (down = ok));
  const app = await chat(page, { rpc: async (method, params) => {
    if (method === "tools/call") await gate;
    if ((params as { name?: string }).name === "show_job_search") {
      // a slow first answer has the new width ask for the search again, and that second one comes back mid-press too
      const nth = ++searches;
      if (nth === 1) await page.waitForTimeout(600);
      if (nth === 2) await held;
    }
    return user.rpc(method, params);
  } });
  const pressAfter = async (earlier: Locator, button: Locator) => {
    let answer = () => {};
    await expect(earlier).toBeVisible();
    gate = new Promise((ok) => (answer = ok));
    await earlier.click();
    await button.hover();
    await page.mouse.down();
    answer();
    down();
    await page.waitForTimeout(1000);
    await page.mouse.up();
  };
  const { view } = await app.show("show_job", { job_id: user.job_id });
  await view.getByRole("button", { name: "Open", exact: true }).click();
  await pressAfter(view.getByRole("button", { name: "Applied", exact: true }), view.getByRole("button", { name: "Interviewing", exact: true }));
  await expect(view.getByRole("button", { name: "Interviewing", exact: true, pressed: true })).toBeVisible();

  const resume = await app.show("get_resume_pdf", { resume_id: user.resume_id });
  await resume.view.getByRole("button", { name: "See changes and styles" }).click();
  await resume.view.getByRole("tab", { name: "Look" }).click();
  await pressAfter(resume.view.getByRole("button", { name: "11 pt" }), resume.view.getByRole("button", { name: "10 pt" }));
  await expect(resume.view.getByRole("button", { name: "10 pt", pressed: true })).toBeVisible();
});

test("in Portuguese, on a phone, in an app with no full screen", async ({ page }) => {
  const user = await ana("pt-BR");
  await page.setViewportSize({ width: 390, height: 844 });
  const app = await chat(page, user, { modes: ["inline"], theme: "dark", locale: "pt-BR" });
  const { view } = await app.show("get_resume_pdf", { resume_id: user.resume_id });
  await expect(view.getByText("1 linha mudou em relação ao currículo mestre")).toBeVisible();
  await view.getByRole("button", { name: "Abrir" }).click();
  await expect(view.getByRole("tab", { name: /Mudanças/, selected: true })).toBeVisible();
  await view.getByRole("button", { name: "Fechar" }).click();
  await expect(view.getByRole("button", { name: "Abrir" })).toBeVisible();

  const search = await app.show("show_job_search");
  await expect(search.view.getByRole("heading", { name: "Sua busca por emprego" })).toBeVisible();
  await search.view.getByRole("button", { name: /^Nubank/ }).click();
  await expect(search.view.getByRole("button", { name: "Já enviei" })).toBeVisible();
  await search.view.getByRole("button", { name: "Voltar" }).click();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => search.view.locator("html").evaluate((html) => html.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }

  const gone = await app.show("get_resume_pdf", { resume_id: "nada" });
  await expect(gone.view.getByRole("alert")).toHaveText("Este currículo não está mais na sua conta.");
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds nothing in the views, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const user = await ana();
    await user.call("record_news", { news: [{ job_id: user.job_id, kind: "interview", happened_on: day(0), summary: "Marina asked for a call", day: day(3) }] });
    const app = await chat(page, user, { theme });
    const check = async (where: string) => {
      const { violations } = await new AxeBuilder({ page }).include("iframe").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => `${where}: ${v.id} ${n.target.join(" ")} ${n.any[0]?.message ?? ""}`))).toEqual([]);
    };
    const resume = await app.show("get_resume_pdf", { resume_id: user.resume_id });
    await expect(resume.view.locator(".sheet canvas")).toBeVisible();
    await check("the resume");
    await resume.view.getByRole("button", { name: "See changes and styles" }).click();
    for (const tab of ["Changes", "Look", "Versions"]) {
      await resume.view.getByRole("tab", { name: tab }).click();
      await check(tab);
    }
    const search = await app.show("show_job_search");
    await expect(search.view.getByRole("button", { name: "Open job search" })).toBeVisible();
    await check("the job search");
    await search.view.getByRole("button", { name: "Open job search" }).click();
    for (const tab of ["Next", "Applications", "Calendar", "Resumes"]) {
      await search.view.getByRole("tab", { name: tab }).click();
      if (tab === "Applications") await expect(search.view.getByText("What happened")).toBeVisible();
      await check(tab);
    }
  });
}

test("on the site: the app shows as connected, and its news on the job can be taken back", async ({ page }) => {
  const user = await ana();
  await user.call("record_news", { news: [{ job_id: user.job_id, kind: "interview", happened_on: day(-1), summary: "Marina asked for <b>a call</b>", day: day(3) }] });
  await logIn(page, user.account);
  await expect(page).not.toHaveURL(/login/);

  await open(page, "/jobs");
  await page.getByRole("region", { name: "Interviewing" }).getByRole("button", { name: "Backend <b>Developer</b>", exact: true }).click();
  const job = page.getByRole("dialog");
  await expect(job.getByText("They want an interview")).toBeVisible();
  await expect(job.getByText("Marina asked for <b>a call</b>")).toBeVisible();
  await expect(job.getByRole("combobox", { name: "Where it stands" })).toHaveValue("interviewing");
  await job.getByRole("button", { name: "Undo: They want an interview" }).click();
  await expect(job.getByText("They want an interview")).toBeHidden();
  await expect(job.getByRole("button", { name: "Mark as applied" })).toBeVisible();
  await expect(job.getByRole("link", { name: /Interview/ })).toBeHidden();

  await open(page, "/settings/apps");
  await expect(page.getByRole("heading", { name: "Claude is connected" })).toBeVisible();
  await page.getByRole("button", { name: "Connect it again" }).click();
  await expect(page.getByRole("link", { name: "Open Claude" })).toHaveAttribute("href", /claude\.ai/);
  // allowed in another tab: the page catches up when the user comes back to it
  await page.getByRole("radio", { name: /ChatGPT/ }).click();
  await expect(page.getByText("Copy this address.")).toBeVisible();
  const made = await fetch(`${api}/me/tokens`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.session}` }, body: JSON.stringify({ name: "ChatGPT" }) });
  expect(made.status).toBe(201);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("heading", { name: "ChatGPT is connected" })).toBeVisible();

  // a revoked connection folds away, and the app is no longer connected
  await page.getByRole("button", { name: "Revoke ChatGPT" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByRole("heading", { name: "Connect ChatGPT" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Revoke ChatGPT" })).toBeHidden();
  const fold = page.getByRole("button", { name: "1 revoked" });
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await fold.click();
  await expect(page.getByText(/^Revoked /)).toBeVisible();
});

for (const lang of ["en", "pt-BR"] as const)
  test(`signing up on the way from an AI app goes back to connecting it (${lang})`, async ({ page, request }) => {
    const redirect_uri = "https://claude.ai/api/mcp/auth_callback";
    const { client_id } = await (await request.post(`${api}/oauth/register`, { data: { client_name: "Claude", redirect_uris: [redirect_uri] } })).json();
    const pt = lang === "pt-BR";
    await open(page, `/connect?${new URLSearchParams({ client_id, redirect_uri, code_challenge: "a".repeat(43), state: "s" })}${pt ? "&lang=pt-br" : ""}`);
    await page.getByRole("link", { name: pt ? "Criar uma conta" : "Create an account" }).click();
    await expect(page).toHaveURL(/\/signup\?redirect_to=/);
    // a provider's button goes back there too, and says which app
    const google = page.getByRole("link", { name: /Google/ });
    await google.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
    await google.click();
    const to = new URL((await google.getAttribute("href"))!).searchParams;
    expect(to.get("redirect_to")).toMatch(/^\/connect\?/);
    expect(to.get("came_from")).toBe("claude.ai");

    const user = newUser();
    const sent = page.waitForRequest(/\/auth\/register$/);
    const next = page.locator("button[type=submit]");
    await page.locator("[name=email]").fill(user.email);
    await page.locator("[name=username]").fill(user.username);
    await next.click();
    await page.locator("[name=password]").fill(user.password);
    await page.locator("[name=confirm]").fill(user.password);
    await next.click();
    await page.locator("[name=name]").fill(user.name);
    await next.click();
    expect((await sent).postDataJSON()).toMatchObject({ came_from: "claude.ai" });
    await expect(page).toHaveURL(/\/connect\?/);
    await expect(page.getByRole("heading", { name: /Claude/ })).toBeVisible();
  });
