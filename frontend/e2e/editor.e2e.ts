import { expect, test } from "@playwright/test";
import { makeResume, onboard, open } from "./helpers";
import { api } from "./stack";

test("an edit saves a new version, previews live, and shows in Code mode", async ({ page }) => {
  await onboard(page);
  await makeResume(page);
  await open(page, "/resumes");
  await page.getByRole("link", { name: "Open My resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  const url = page.url();
  // the content form, the toolbar and Code are the advanced mode's, off until asked for and kept on the device
  await expect(page.getByRole("toolbar", { name: "Editing" })).toHaveCount(0);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("switch", { name: "Advanced mode" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("toolbar", { name: "Editing" })).toBeVisible();

  const title = page.getByRole("textbox", { name: "Job title" });
  await expect(title).toHaveValue("Software engineering intern");
  const saved = page.waitForResponse((r) => /\/resumes\/[\w-]+\/versions$/.test(r.url()) && r.request().method() === "POST");
  const preview = page.waitForResponse((r) => r.url().endsWith("/renders/live"));
  await title.fill("Senior software engineering intern");
  expect((await saved).status()).toBe(201);
  expect((await preview).status()).toBe(200);

  // Code mode shows the LaTeX with the edit in it
  await page.getByRole("button", { name: "Code", exact: true }).click();
  await expect(page.getByText("Senior software engineering intern").first()).toBeVisible();
  await page.getByRole("button", { name: "PDF", exact: true }).click();

  // the version is on the server, not just in the page
  await open(page, url);
  await expect(page.getByRole("textbox", { name: "Job title" })).toHaveValue("Senior software engineering intern");
});

test("a chat message changes the resume through the AI as a new version, and a failure changes nothing", async ({ page }) => {
  await onboard(page);
  await makeResume(page);
  await open(page, "/resumes");
  // a slow chat history: the box waits for it, so what's typed isn't lost when it arrives
  await page.route(/\/chat\?resume_id=/, async (route) => { await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
  const history = page.waitForResponse((r) => r.url().includes("/chat?resume_id="));
  await page.getByRole("link", { name: "Open My resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);
  const composer = page.getByRole("textbox", { name: /message|Say what to change/i }).last();

  // Gemini (faked) answers "Done."; the page opens on the version it wrote, the exchange kept in the chat
  const changed = page.waitForResponse((r) => r.url().endsWith("/changes"));
  await composer.fill("Make the summary shorter");
  await history;
  await page.waitForTimeout(300); // time for the page to show it
  await expect(composer).toHaveValue("Make the summary shorter");
  await composer.press("Enter");
  const res = await changed;
  expect(res.status()).toBe(201);
  const { version } = await res.json();
  expect(version).toBeGreaterThan(1);
  await expect(page.getByText("Make the summary shorter")).toBeVisible();
  await expect(page.getByText("Done.", { exact: true })).toBeVisible();

  // the AI failing: said in the chat, and no version made
  await page.route("**/changes", (route) => route.fulfill({ status: 502, contentType: "application/json", body: '{"detail":"tailor_failed"}' }));
  const versions = page.waitForResponse((r) => r.url().endsWith("/changes"));
  await composer.fill("Lead with my strongest project");
  await composer.press("Enter");
  await versions;
  await expect(page.getByText("Rayume's AI didn't answer. Try again. Nothing on your resume changed.")).toBeVisible();

  // the day's AI used up: says when it's back and what still works
  await page.route("**/changes", (route) => route.fulfill({ status: 429, contentType: "application/json", body: '{"detail":"daily_limit"}' }));
  await composer.fill("Shorter still");
  await composer.press("Enter");
  await expect(page.getByText(/You've used today's AI\. .* editing by hand still works\./)).toBeVisible();
});

test("the simple editor keeps the form and the versions in its menu, and Compare shows what changed from the master", async ({ page }) => {
  await onboard(page);
  await makeResume(page);
  await open(page, "/resumes");
  await page.getByRole("link", { name: "Open My resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/);

  const menu = page.getByRole("button", { name: "More options" });
  await menu.click();
  await page.getByRole("button", { name: "Edit as a form" }).click();
  const summary = page.getByRole("textbox", { name: "Job title" });
  const saved = page.waitForResponse((r) => /\/versions$/.test(r.url()) && r.request().method() === "POST");
  await summary.fill("Senior software engineering intern");
  expect((await saved).status()).toBe(201);
  await page.getByRole("button", { name: "Close the form" }).click();
  await expect(summary).toBeHidden();

  // the title edited here against the master's
  await page.getByRole("button", { name: "Compare with your master resume" }).click();
  await expect(page.getByRole("heading", { name: "Changes from your master resume" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^.*Removed: Software engineering intern/ }).last()).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /Added: Senior software engineering intern/ }).last()).toBeVisible();
  await page.getByRole("button", { name: "Back to the page" }).click();

  await menu.click();
  await page.getByRole("button", { name: /Version history/ }).click();
  await expect(page.getByRole("button", { name: "Restore version 1" })).toBeVisible();
});

test("the master keeps its margins and its skill lines, and a skill taken off one leaves the experience", async ({ page }) => {
  await onboard(page);
  const { access_token } = await (await page.request.post(`${api}/auth/refresh`)).json();
  const headers = { Authorization: `Bearer ${access_token}` };
  const lines = [{ label: "Frameworks", items: ["React"] }, { label: "Languages", items: ["TypeScript", "Go"] }];
  await page.request.patch(`${api}/me`, { headers, data: { skills: ["Go"], preferences: { skill_groups: lines } } });
  await open(page, "/resumes/master");
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("switch", { name: "Advanced mode" }).click();
  await page.keyboard.press("Escape");
  const patched = () => page.waitForResponse((r) => r.url() === `${api}/me` && r.request().method() === "PATCH");

  let saved = patched();
  const margins = page.getByRole("toolbar", { name: "Editing" }).getByRole("combobox", { name: "Margins" });
  await margins.click();
  await page.getByRole("option", { name: /^Narrow/ }).click();
  expect((await (await saved).json()).preferences.master_setup.margin).toBe("narrow");

  await page.getByRole("button", { name: "Languages: TypeScript, Go" }).click();
  saved = patched();
  await page.getByRole("region", { name: "Languages: TypeScript, Go" }).getByRole("textbox", { name: "Details" }).fill("Go, Rust");
  const me = await (await saved).json();
  expect(me.preferences.skill_groups).toEqual([lines[0], { label: "Languages", items: ["Go", "Rust"] }]);
  expect(me.skills).toEqual(["Go", "Rust"]);
  await expect.poll(async () => (await (await page.request.get(`${api}/experiences`, { headers })).json())[0].data.hard_skills).toEqual(["React"]);

  await open(page, "/resumes/master");
  await expect(page.getByRole("button", { name: "Languages: Go, Rust" })).toBeVisible();
  await expect(margins).toContainText("Narrow");
});

for (const width of [390, 1440]) {
  test(`a tailored resume opens on what changed, and a line can be put back, at ${width}px`, async ({ page }) => {
    await onboard(page);
    await page.setViewportSize({ width, height: 844 });
    // the fake model's own record is thin, so a fuller one is written into its answer: one line reworded, one entry left out
    const now = "Shipped the internal dashboard the support team opens every day, in Next.js";
    const club = { type: "volunteering", title: "Chess club organizer", organization: "Campus", start: "2022-03", end: "2023-01", location: null, bullets: ["Ran a weekly tournament"], hard_skills: [], soft_skills: [] };
    let was = "";
    await page.route(/:81\d\d\/resumes(\/[\w-]{12})?$/, async (route) => {
      const res = await route.fetch();
      const resume = await res.json();
      if (resume.version !== 1 || !resume.job_posting_id) return route.fulfill({ response: res });
      const entry = resume.content.entries.find((e: { bullets: string[] }) => e.bullets.length);
      was = entry.bullets[0];
      entry.bullets[0] = now;
      resume.content.rewrites = [{ now: [now], was: [was], why: "React in production", implied: ["Next.js"] }];
      resume.content.left_out = [club];
      return route.fulfill({ response: res, json: resume });
    });
    await open(page, "/jobs");
    await page.getByRole("button", { name: "Save a job" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Save a job" });
    await dialog.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
    await dialog.getByRole("textbox", { name: "Company" }).fill("Globex");
    await dialog.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript.");
    await dialog.getByRole("button", { name: "Save job" }).click();
    await page.getByRole("button", { name: "Tailor a resume" }).first().click();
    await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });

    const changes = page.getByRole("region", { name: "What changed for this job" });
    await expect(changes.getByText("React in production")).toBeVisible();
    await expect(changes.getByText(/You didn't write Next\.js/)).toBeVisible();
    const saved = () => page.waitForResponse((r) => /\/versions$/.test(r.url()) && r.request().method() === "POST");
    const said = async (action: Promise<void>, posted: ReturnType<typeof saved>) => {
      await action;
      const res = await posted;
      expect(res.status()).toBe(201);
      return res.request().postDataJSON().content.entries.flatMap((e: { title: string; bullets: string[] }) => [e.title, ...e.bullets]);
    };
    let posted = saved();
    const undone = await said(changes.getByRole("button", { name: `Undo: ${now}` }).click(), posted);
    expect(undone).toContain(was);
    expect(undone).not.toContain(now);
    await expect(changes.getByText("Your line is back")).toBeVisible();

    // what was left out comes back whole
    posted = saved();
    expect(await said(changes.getByRole("button", { name: "Add back: Chess club organizer" }).click(), posted)).toEqual(expect.arrayContaining([club.title, ...club.bullets]));
    await expect(changes.getByRole("button", { name: "Take out: Chess club organizer" })).toBeVisible();

    // each is a step in the editor's own undo
    posted = saved();
    expect(await said(page.keyboard.press("ControlOrMeta+z"), posted)).not.toContain(club.title);
    await expect(changes.getByRole("button", { name: "Add back: Chess club organizer" })).toBeVisible();

    await changes.getByRole("button", { name: "Compare with your whole master resume" }).click();
    await page.getByRole("button", { name: "Only what changed for this job" }).click();
    await changes.getByRole("button", { name: "See the resume" }).click();
    await expect(changes).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    // opened again it's the page, and the changes are where the button (on a phone, the menu) has them
    await page.reload();
    await expect(page.getByRole("button", { name: "More options" })).toBeVisible();
    await expect(changes).toBeHidden();
    if (width < 640) await page.getByRole("button", { name: "More options" }).click();
    await page.getByRole("button", { name: "What changed" }).click();
    await expect(changes.getByRole("button", { name: `Redo: ${was}` })).toBeVisible();
  });
}

test("after a tailoring, one answer about what the job asks for goes into the experience, and the resume is offered again", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs");
  await page.getByRole("button", { name: "Save a job" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Save a job" });
  await dialog.getByRole("textbox", { name: "Job title" }).fill("Backend intern");
  await dialog.getByRole("textbox", { name: "Company" }).fill("Globex");
  await dialog.getByRole("textbox", { name: "Description" }).fill("We want Python and Docker.");
  await dialog.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("button", { name: "Tailor a resume" }).first().click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });

  const hint = page.getByRole("complementary", { name: "Have you used Docker?" });
  await expect(hint).toBeVisible();
  await hint.getByRole("link", { name: "Tell Rayume" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText(/^Globex asks for Docker/)).toBeVisible();
  const box = page.getByRole("textbox", { name: "Reply" });
  await box.fill("I ran my class project in Docker");
  await box.press("Enter");
  const line = page.getByRole("region", { name: "Your line" });
  await line.getByRole("button", { name: "Add to resume" }).click();
  await page.getByRole("menuitemradio", { name: "Acme" }).click();
  await line.getByRole("button", { name: "Add to resume" }).click();
  await expect(page.getByText(/Write the Globex resume again/)).toBeVisible();
  await page.getByRole("region", { name: /^Globex/ }).getByRole("button").click();
  await expect(page).toHaveURL(/\/resumes\/(new\?job=|[\w-]{12}$)/, { timeout: 30_000 });
});
