// End to end: loads extension/dist (npm run build:local) in Chromium, signs in on the local site as the local test
// account, drives the popup and the worker against the local API, and runs capture() on a live LinkedIn job page.
// Needs the API on :8000 and the site on :3000. From extension/: OUT=<folder for screenshots> npm run e2e:live
// (CI runs the fixture-based e2e/*.e2e.ts instead; run this one by hand before a release, docs/extension/README.md)
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import ts from "typescript";

const OUT = process.env.OUT ?? tmpdir();
const dist = join(process.cwd(), "dist");
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "rayume-e2e-")), {
  channel: "chromium",
  headless: true,
  viewport: { width: 1280, height: 900 },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
const results = [];
const check = (name, ok, extra = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);

try {
  const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const id = new URL(worker.url()).host;
  const popupUrl = `chrome-extension://${id}/popup.html`;

  // 1. signed out: the banner's Sign in goes to the LOCAL site
  let popup = await ctx.newPage();
  await popup.setViewportSize({ width: 600, height: 600 });
  await popup.goto(popupUrl);
  const signIn = popup.getByRole("button", { name: "Sign in" }).first();
  await signIn.waitFor({ timeout: 15000 });
  await popup.screenshot({ path: `${OUT}/1-signed-out.png` });
  const [opened] = await Promise.all([ctx.waitForEvent("page"), signIn.click()]);
  await opened.waitForLoadState();
  check("Sign in opens the local site", opened.url().startsWith("http://localhost:3000/login"), opened.url());

  // 2. sign in on the site, like a user would
  await opened.waitForLoadState("networkidle"); // the form's handler is attached once React has loaded
  await opened.locator('input[autocomplete="email"]:visible').fill("marina@example.com");
  await opened.locator('input[autocomplete="current-password"]:visible').fill("mantaray-f407ee");
  await opened.locator('input[autocomplete="current-password"]:visible').press("Enter");
  await opened.waitForURL(/localhost:3000\/(resumes|onboarding|app)/, { timeout: 20000 }).catch(async (e) => {
    await opened.screenshot({ path: `${OUT}/0-login-stuck.png` });
    console.log("login url:", opened.url(), "| alerts:", await opened.locator('[role="alert"]').allInnerTexts());
    throw e;
  });
  check("site sign-in", true, opened.url());

  // 3. the popup now knows who you are; while it asks, My jobs must not move (the avatar's place is held)
  await popup.reload({ waitUntil: "commit" });
  const xs = await popup.evaluate(() => new Promise((done) => {
    const seen = [];
    const t0 = performance.now();
    const tick = () => {
      const a = [...document.querySelectorAll("a")].find((e) => e.textContent === "My jobs");
      if (a) seen.push(Math.round(a.getBoundingClientRect().x));
      performance.now() - t0 < 1500 ? requestAnimationFrame(tick) : done(seen);
    };
    requestAnimationFrame(tick);
  }));
  check("My jobs holds its place while the popup loads", xs.length > 0 && new Set(xs).size === 1, `x over ${xs.length} frames: ${[...new Set(xs)].join(", ")}`);
  const account = popup.getByRole("button", { name: /Your account, Marina Okabe/ });
  await account.waitFor({ timeout: 15000 });
  check("avatar shows when signed in", true);
  await account.click();
  await popup.getByText("marina@example.com").waitFor();
  await popup.screenshot({ path: `${OUT}/2-account-menu.png` });
  const menuOnTop = await popup.evaluate(() => {
    const out = [...document.querySelectorAll("button")].find((b) => b.textContent === "Sign out");
    const r = out.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === out;
  });
  check("account menu sits above the sheet", menuOnTop);

  // 4. capture() on a real LinkedIn job page (signed out: LinkedIn's public markup)
  const capture = ts.transpileModule(readFileSync("src/capture.ts", "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } })
    .outputText.replace(/^export /m, "").replace(/^Object\.defineProperty.*$/m, "").replace(/^exports\..*$/gm, "");
  const job = await ctx.newPage();
  const jobUrl = process.env.JOB_URL ?? "https://www.linkedin.com/jobs/view/4499789193/";
  // LinkedIn sometimes sends automated visits to its homepage: try a few times before calling it
  for (let i = 0; i < 3; i++) {
    await job.goto(jobUrl, { waitUntil: "domcontentloaded" });
    await job.waitForTimeout(4000);
    if (job.url().includes("/jobs/view/")) break;
  }
  await job.screenshot({ path: `${OUT}/3-linkedin.png` });
  const captured = job.url().includes("/jobs/view/") ? await job.evaluate(`(() => { ${capture}; const r = capture(); if (r) delete r.html; return r; })()`) : null;
  if (!job.url().includes("/jobs/view/")) results.push(`SKIP  capture on live LinkedIn  (redirected to ${job.url()})`);
  else check("capture reads the public LinkedIn job", !!captured?.title && !!captured?.description, JSON.stringify(captured && { ...captured, description: captured.description.slice(0, 60) }));

  // 5. the worker: save it, then save again (no duplicate), through the real API
  if (captured) {
    const key = `job:${captured.url.match(/\/jobs\/view\/(\d+)/)[1]}`;
    const send = (m) => popup.evaluate((m) => chrome.runtime.sendMessage(m), m);
    const entry = () => popup.evaluate((k) => chrome.storage.local.get(k).then((a) => a[k]), key);
    await send({ type: "save", key, job: captured });
    for (let i = 0; i < 40 && (await entry())?.phase !== "saved"; i++) await popup.waitForTimeout(500);
    const saved = await entry();
    check("save", saved?.phase === "saved" && !!saved.postingId, `phase ${saved?.phase}, error ${saved?.error}`);
    // forget it locally (a reinstall), save again: it must find the one already on the API
    await popup.evaluate((k) => chrome.storage.local.remove(k), key);
    await send({ type: "save", key, job: captured });
    for (let i = 0; i < 40 && (await entry())?.phase !== "saved"; i++) await popup.waitForTimeout(500);
    const again = await entry();
    check("no duplicate after reinstall", again?.postingId === saved?.postingId, `${saved?.postingId} vs ${again?.postingId}`);

    // tailor it: the AI writes the resume, the dispatcher compiles it, and the PDF downloads as a real PDF
    const started = Date.now();
    await send({ type: "tailor", key, job: captured, template: "classic" });
    let done;
    for (let i = 0; i < 150; i++) {
      done = await entry();
      if (done?.phase !== "tailoring") break;
      await popup.waitForTimeout(1000);
    }
    const took = ((Date.now() - started) / 1000).toFixed(1);
    const diff = done?.messages?.[0]?.changes;
    check("tailoring lists what it rewrote", Array.isArray(diff) && diff.length > 0 && diff.every((c) => c.lines.length), `${diff?.length ?? 0} entries, ${diff?.flatMap((c) => c.lines).length ?? 0} lines`);
    check("tailor reaches the result", done?.phase === "ready" && !!done.resumeId, `phase ${done?.phase}, ${took}s, error: ${done?.error ?? "none"}, step: ${done?.step ?? "-"}`);
    if (done?.phase === "ready") {
      const url = await send({ type: "pdf", key });
      const head = url && (await popup.evaluate(async (u) => {
        const r = await fetch(u);
        return `${r.status} ${new TextDecoder().decode((await r.arrayBuffer()).slice(0, 5))}`;
      }, url));
      check("the PDF downloads", head === "200 %PDF-", `${head ?? "no url"}`);

      // the popup as you'd see it on that LinkedIn tab. Chromium can't click the toolbar icon, so only the tab lookup
      // is stubbed (it answers with the job captured above); storage, the worker, the API and the PDF are real
      const shown = await ctx.newPage();
      await shown.setViewportSize({ width: 600, height: 600 });
      await shown.addInitScript((job) => {
        chrome.tabs.query = async () => [{ id: 1, url: job.url }];
        chrome.scripting.executeScript = async () => [{ result: { ...job, html: "" } }];
      }, captured);
      await shown.goto(popupUrl);
      await shown.getByRole("button", { name: "Download PDF" }).waitFor({ timeout: 15000 });
      const drawn = await shown.waitForFunction(() => {
        const c = document.querySelector("canvas");
        return c && c.width > 0 && c.getContext("2d").getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 !== 3 && v < 200);
      }, null, { timeout: 20000 }).then(() => true, () => false);
      await shown.waitForTimeout(1500); // the thumbnail eases from blurred to sharp
      await shown.screenshot({ path: `${OUT}/5-result.png` });
      check("result screen shows the PDF's first page", drawn);
      await shown.close();
    }
  }

  // 6. sign out: back to the Sign in pill, and local jobs forgotten
  await popup.reload();
  await popup.getByRole("button", { name: /Your account/ }).click();
  await popup.getByRole("button", { name: "Sign out" }).click();
  await popup.getByRole("button", { name: "Sign in" }).first().waitFor({ timeout: 10000 });
  const left = await popup.evaluate(() => chrome.storage.local.get(null).then((a) => Object.keys(a).filter((k) => k.startsWith("job:")).length));
  check("sign out forgets local jobs", left === 0, `${left} left`);
  await popup.screenshot({ path: `${OUT}/4-signed-out-again.png` });
} catch (e) {
  check("run", false, String(e).split("\n")[0]);
} finally {
  console.log(results.join("\n"));
  await ctx.close();
}
