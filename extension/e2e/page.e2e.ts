import { account, api, expect, GREENHOUSE_URL, site, test } from "./fixtures";

// The pill on a job site (src/page.ts), its switch and the side panel's, both from Settings → Extension
test.use({ jobUrl: GREENHOUSE_URL });

test("the pill on a job page, the panel, and both switched by the account's settings", async ({ context, extensionId, job, popup }) => {
  test.slow(); // the whole flow (pill, panel, sign-in, both switches, async jobs) runs past the 30 s default on CI
  // signed out, the defaults: the pill shows on the job page (the content script asks the worker, which reads the page)
  const jobTab = await context.newPage();
  await jobTab.goto(GREENHOUSE_URL);
  await expect(jobTab.locator("rayume-pill")).toHaveCount(1);
  if (process.env.OUT) await jobTab.screenshot({ path: `${process.env.OUT}/pill.png` });

  // the side panel's page: the popup's screens at the panel's size
  const panel = await context.newPage();
  await panel.setViewportSize({ width: 360, height: 760 });
  await panel.addInitScript((job) => {
    chrome.tabs.query = (async () => [{ id: 1, url: job.url, active: true }]) as unknown as typeof chrome.tabs.query;
    chrome.scripting.executeScript = (async () => [{ result: job }]) as unknown as typeof chrome.scripting.executeScript;
  }, job);
  await panel.goto(`chrome-extension://${extensionId}/panel.html`);
  await expect(panel.getByRole("heading", { name: "Sign in to tailor this job" })).toBeVisible();
  expect(await panel.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); // nothing sideways at 360 px
  await panel.close();

  // the account turns the pill off and the side panel on; signing in on the site, the popup's session reads them
  const user = await account();
  const patch = await fetch(`${api}/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` },
    body: JSON.stringify({ preferences: { page_button: false, side_panel: true } }),
  });
  expect(patch.ok).toBe(true);
  let page = await popup();
  const [login] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Sign in" }).first().click()]);
  // as the site's own logIn (frontend/e2e/helpers.ts): typing before it hydrates is lost and Sign in sends an empty form
  await login.waitForLoadState("networkidle");
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: /Senha|Password/ }).fill(user.password);
  await login.getByRole("button", { name: /^(Entrar|Sign in)$/ }).click();
  await login.waitForURL(new RegExp(`${site}/(resumes|onboarding)`));
  await page.close();
  page = await popup();
  await expect(page.getByRole("button", { name: "Tailor my resume" })).toBeVisible();

  // the toolbar icon now opens the side panel instead of the popup
  expect(await page.evaluate(() => chrome.action.getPopup({}))).toBe("");
  expect(await page.evaluate(() => chrome.sidePanel.getPanelBehavior().then((b) => b.openPanelOnActionClick))).toBe(true);
  // the icon opens the panel on the job sites, the popup on any other site
  await expect(async () => {
    const tabs = await context.serviceWorkers()[0].evaluate(async () => // the popup page stubs chrome.tabs
      Promise.all(
        (await chrome.tabs.query({})).map(async (t) => ({
          url: t.url ?? "",
          popup: await chrome.action.getPopup({ tabId: t.id! }),
        })),
      ),
    );
    expect(tabs.find((t) => t.url.startsWith(GREENHOUSE_URL))).toMatchObject({ popup: "" });
    const others = tabs.filter((t) => !t.url); // the site's login tab: no access, so another site
    expect(others.length).toBeGreaterThan(0);
    for (const t of others) expect(t).toMatchObject({ popup: expect.stringMatching(/popup\.html$/) });
  }).toPass({ timeout: 5000 });
  // and the job page has no pill
  await jobTab.reload();
  await jobTab.waitForTimeout(2500); // the pill's checks run at 0.3 s and 1.8 s
  await expect(jobTab.locator("rayume-pill")).toHaveCount(0);

  // signed in, the panel at its narrowest usual width: the job card and its button fit
  const signedIn = await context.newPage();
  await signedIn.setViewportSize({ width: 360, height: 760 });
  await signedIn.addInitScript((job) => {
    chrome.tabs.query = (async () => [{ id: 1, url: job.url, active: true }]) as unknown as typeof chrome.tabs.query;
    chrome.scripting.executeScript = (async () => [{ result: job }]) as unknown as typeof chrome.scripting.executeScript;
  }, job);
  await signedIn.goto(`chrome-extension://${extensionId}/panel.html`);
  await expect(signedIn.getByRole("button", { name: "Tailor my resume" })).toBeVisible();
  expect(await signedIn.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.OUT) await signedIn.screenshot({ path: `${process.env.OUT}/panel.png` });

  // async mode: two jobs from this session, one still being written; This session lists both and opens either
  const me = await (await fetch(`${api}/me`, { headers: { Authorization: `Bearer ${user.token}` } })).json();
  const other = { ...job, title: "Data Intern", company: "Acme", url: "https://jobs.lever.co/acme/1" };
  await signedIn.evaluate(
    ({ user, job, other }) =>
      chrome.storage.local.set({
        [`job:${other.url}`]: { user, job: other, phase: "tailoring", step: "Writing your resume", startedAt: Date.now(), messages: [] },
        [`job:${job.url}`]: { user, job, phase: "saved", postingId: "p1", startedAt: Date.now() - 1000, messages: [] },
      }),
    { user: me.public_id, job, other },
  );
  await signedIn.getByRole("button", { name: /This session/ }).click();
  await expect(signedIn.getByRole("heading", { name: "This session" })).toBeVisible();
  await expect(signedIn.getByRole("button", { name: /Data Intern.*Writing/ })).toBeVisible();
  await expect(signedIn.getByRole("button", { name: /Software Engineer Intern.*This page.*Saved/ })).toBeVisible();
  if (process.env.OUT) await signedIn.waitForTimeout(700).then(() => signedIn.screenshot({ path: `${process.env.OUT}/session.png` }));
  await signedIn.getByRole("button", { name: /Data Intern/ }).click();
  await expect(signedIn.getByText("Writing your resume")).toBeVisible();
  if (process.env.OUT) await signedIn.waitForTimeout(700).then(() => signedIn.screenshot({ path: `${process.env.OUT}/working.png` }));

  // a failed step: the site's error callout, its icon and its words
  await signedIn.evaluate(({ key }) => chrome.storage.local.get(key).then((a) => chrome.storage.local.set({ [key]: { ...a[key], phase: "idle", step: undefined, error: "Too many requests. Wait a minute and try again." } })), { key: `job:${other.url}` });
  await expect(signedIn.getByRole("alert")).toHaveText("Too many requests. Wait a minute and try again.");
  if (process.env.OUT) await signedIn.waitForTimeout(500).then(() => signedIn.screenshot({ path: `${process.env.OUT}/error.png` }));

  // the saved one, from the list
  await signedIn.getByRole("button", { name: /This session/ }).click();
  await signedIn.getByRole("button", { name: /Software Engineer Intern/ }).click();
  await expect(signedIn.getByRole("heading", { name: "Saved to your jobs" })).toBeVisible();
  if (process.env.OUT) await signedIn.waitForTimeout(500).then(() => signedIn.screenshot({ path: `${process.env.OUT}/saved.png` }));

  // the footer's report link: the issue form, with what the extension can tell and nothing about the person
  const report = new URL((await signedIn.getByRole("link", { name: "Report it" }).getAttribute("href"))!);
  expect(report.pathname).toBe("/PUCTech/rayume/issues/new");
  expect(report.searchParams.get("template")).toBe("extension-bug.yml");
  expect(report.searchParams.get("environment")).toContain("Site: job-boards.greenhouse.io");
  expect(report.searchParams.get("environment")).not.toContain("/lumenlabs/");
});
