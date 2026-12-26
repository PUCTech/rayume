import { account, api, expect, JOB_URL, site, test } from "./fixtures";

test("capture reads the job from the page", async ({ job }) => {
  expect(job).toMatchObject({ title: "Backend Developer Intern", company: "Lumen Labs", url: JOB_URL });
  expect(job.description).toContain("You will build APIs with Python and FastAPI.");
});

test("signed out, sign in on the site, then save, tailor and download", async ({ context, popup }) => {
  const user = await account();

  // signed out: Sign in opens the site's login
  let page = await popup();
  const [login] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Sign in" }).first().click()]);
  await expect(login).toHaveURL(new RegExp(`^${site}/login`));
  await login.waitForLoadState("networkidle");
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: "Password" }).fill(user.password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).not.toHaveURL(/\/login/);

  // the extension signs in with the site's refresh cookie
  await page.reload();
  await expect(page.getByRole("button", { name: `Your account, ${user.name}` })).toBeVisible();

  await page.getByRole("button", { name: "Save for later" }).click();
  await expect(page.getByText("Saved to your jobs")).toBeVisible();
  const saved = await fetch(`${api}/job-postings`, { headers: { Authorization: `Bearer ${user.token}` } }).then((r) => r.json());
  expect(saved).toHaveLength(1);

  // tailoring outlives the popup: close it mid-way (the fake answers "[slow]" jobs after 3 s), reopen, same job
  await page.getByRole("button", { name: /Tailor/ }).click();
  await expect(page.getByText("Writing your resume")).toBeVisible();
  await page.close();
  page = await popup();
  await expect(page.getByText(/Writing your resume|Compiling the PDF/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible({ timeout: 30_000 });

  const key = `job:${JOB_URL.match(/\/jobs\/view\/(\d+)/)![1]}`;
  const pdf = await page.evaluate((key) => chrome.runtime.sendMessage({ type: "pdf", key }), key);
  const head = await page.evaluate(async (u) => new TextDecoder().decode((await (await fetch(u)).arrayBuffer()).slice(0, 5)), pdf);
  expect(head).toBe("%PDF-");

  // a download is counted, with nothing about the job in it
  await page.getByRole("button", { name: "Download PDF" }).click();
  const mine = () => fetch(`${api}/events`, { headers: { Authorization: `Bearer ${user.token}` } }).then((r) => r.json());
  await expect.poll(async () => (await mine()).filter((e: { name: string }) => e.name === "resume.downloaded")).toEqual([
    { name: "resume.downloaded", source: "extension", props: {}, created_at: expect.any(String) },
  ]);
});

test("a lost session signs out cleanly, and sign-out forgets local jobs", async ({ context, popup }) => {
  const user = await account();
  const login = await context.newPage();
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: "Password" }).fill(user.password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).not.toHaveURL(/\/login/);

  const page = await popup();
  await page.getByRole("button", { name: "Save for later" }).click();
  await expect(page.getByText("Saved to your jobs")).toBeVisible();

  // the refresh cookie gone (expired, or signed out on the site) and the short-lived access token with it
  await context.clearCookies();
  await page.evaluate(() => chrome.storage.session.remove("token"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Sign in" }).first()).toBeVisible();

  // sign back in, then Sign out in the popup forgets this account's jobs on this browser
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: "Password" }).fill(user.password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).not.toHaveURL(/\/login/);
  await page.reload();
  await page.getByRole("button", { name: `Your account, ${user.name}` }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" }).first()).toBeVisible();
  const left = await page.evaluate(() => chrome.storage.local.get(null).then((all) => Object.keys(all).filter((k) => k.startsWith("job:")).length));
  expect(left).toBe(0);
});

test("with no experience, the popup says why it can't tailor and opens onboarding", async ({ context, popup }) => {
  const user = await account({ empty: true });
  const login = await context.newPage();
  await login.goto(`${site}/login`, { waitUntil: "networkidle" });
  await login.getByRole("textbox", { name: "Email" }).fill(user.email);
  await login.getByRole("textbox", { name: "Password" }).fill(user.password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).not.toHaveURL(/\/login/);

  const page = await popup();
  await expect(page.getByRole("button", { name: /Tailor/ })).toHaveCount(0);
  const [opened] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Add your experience" }).click()]);
  await expect(opened).toHaveURL(`${site}/onboarding`);
});
