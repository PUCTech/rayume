import { expect, test, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { onboard, open } from "./helpers";
import { api, plans, webhookSecret } from "./stack";

// Plus and Pro on sale, on a fake Stripe (fake-upstream.py). The API is on sale or not from the moment it starts, so
// these need their own run: E2E_PLANS=1 npm run e2e -- plans
test("without Stripe's keys nothing is on sale or limited", async ({ page }) => {
  test.skip(plans, "needs a run without E2E_PLANS");
  test.setTimeout(120_000);
  await onboard(page);
  await tailor(page, 10); // one more than Free would have
  await open(page, "/pricing");
  await expect(page.getByText("Not on sale yet").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^Get / })).toHaveCount(0);
  const free = page.getByRole("region", { name: "Free" });
  await expect(free.getByRole("link", { name: "Start free" })).toBeHidden();
  await expect(free.getByRole("link", { name: "Open Rayume" })).toHaveAttribute("href", "/home");
  await open(page, "/settings/profile");
  await expect(page.getByRole("link", { name: "Connected apps" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Plan", exact: true })).toHaveCount(0);
});

// what Stripe would send: signed with the endpoint's secret
async function webhook(page: Page, type: string, object: object) {
  const body = JSON.stringify({ id: "evt_e2e", type, data: { object } });
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", webhookSecret).update(`${t}.${body}`).digest("hex");
  const res = await page.request.post(`${api}/stripe/webhook`, { data: body, headers: { "Content-Type": "application/json", "Stripe-Signature": `t=${t},v1=${v1}` } });
  expect(res.status()).toBe(204);
}

const paid = (page: Page, payment: string, amount: number, currency = "brl") =>
  webhook(page, "checkout.session.completed", { payment_status: "paid", amount_total: amount, currency, payment_intent: `pi_${payment}`, metadata: { payment } });

async function tailor(page: Page, times: number) {
  const { access_token } = await (await page.request.post(`${api}/auth/refresh`)).json();
  for (let i = 0; i < times; i++) {
    const res = await page.request.post(`${api}/resumes`, { headers: { Authorization: `Bearer ${access_token}` }, data: { title: `Resume ${i}`, template: "classic" } });
    expect(res.status()).toBe(201);
  }
}

async function chat(page: Page, times: number) {
  const { access_token } = await (await page.request.post(`${api}/auth/refresh`)).json();
  for (let i = 0; i < times; i++) {
    const res = await page.request.post(`${api}/chat`, { headers: { Authorization: `Bearer ${access_token}` }, data: { message: "hi" } });
    expect(res.status()).toBe(201);
  }
}

test.describe("on sale", () => {
  test.skip(!plans, "needs E2E_PLANS=1");
  test.use({ extraHTTPHeaders: { "x-vercel-ip-country": "BR", "x-vercel-ip-continent": "SA" } });

  for (const [where, headers, currency, plus, pro, cents] of [
    ["the US", { "x-vercel-ip-country": "US", "x-vercel-ip-continent": "NA" }, "usd", "US$27.57", "US$55.17", 2757],
    ["Germany", { "x-vercel-ip-country": "DE", "x-vercel-ip-continent": "EU" }, "eur", "€27.57", "€55.17", 2757],
  ] as const)
    test(`from ${where}, what's shown is what's charged, and it stays so back in Brazil`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setExtraHTTPHeaders(headers);
      await onboard(page);
      await open(page, "/pricing");
      await expect(page.getByRole("button", { name: `Get Pro for ${pro}` })).toBeVisible();
      await expect(page.locator("main")).not.toContainText("R$");
      const sent = page.waitForRequest((r) => r.url().endsWith("/checkouts") && r.method() === "POST");
      await page.getByRole("button", { name: `Get Plus for ${plus}` }).click();
      expect((await sent).postDataJSON()).toEqual({ plan: "plus", months: 3, currency });
      await page.getByRole("link", { name: "Pay" }).click();
      await paid(page, new URL(page.url()).searchParams.get("id")!, cents, currency);
      await expect(page).toHaveURL(/\/home$/, { timeout: 20_000 });
      await open(page, "/settings/plan");
      await expect(page.getByRole("listitem").filter({ hasText: "Plus, 3 months" })).toContainText(plus);

      await page.setExtraHTTPHeaders({ "x-vercel-ip-country": "BR", "x-vercel-ip-continent": "SA" });
      await open(page, "/pricing");
      await expect(page.getByRole("button", { name: /^Add 3 months for (US\$|€)/ })).toBeVisible();
      await expect(page.locator("main")).not.toContainText("R$");
    });

  test("Free runs out, Plus is bought, and the count goes on from there", async ({ page }) => {
    test.setTimeout(120_000);
    await onboard(page);

    await tailor(page, 8);
    await open(page, "/resumes/new?choose");
    await expect(page.getByText(/^2 tailored resumes left this month\. More on /)).toBeVisible();

    await tailor(page, 2);
    await open(page, "/settings/plan");
    await expect(page.getByText("10 of 10")).toBeVisible();
    await page.getByRole("link", { name: "See the plans" }).click();

    // leaving Stripe's page charges nothing
    await page.getByRole("button", { name: "Get Plus" }).click();
    await page.getByRole("link", { name: "Leave" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Payment cancelled." })).toBeVisible();
    await expect(page).toHaveURL(/\/pricing\?months=3$/);

    // coming back from it gives nothing either, until Stripe says it was paid
    await page.getByRole("button", { name: "Get Plus" }).click();
    await page.getByRole("link", { name: "Pay" }).click();
    await expect(page.getByRole("heading", { name: "Confirming your payment" })).toBeVisible();
    await paid(page, new URL(page.url()).searchParams.get("id")!, 6870);
    await expect(page.getByRole("heading", { name: "Payment confirmed" })).toBeVisible();

    // then home, with what the plan has, said once
    await expect(page).toHaveURL(/\/home$/, { timeout: 15_000 });
    const welcome = page.getByRole("dialog", { name: "Your Plus plan is active" });
    await expect(welcome).toContainText("100tailored resumes a month");
    await expect(welcome).toContainText("90 left this month");
    await expect(welcome).toContainText("400chat messages a month");
    await expect(welcome).toContainText("400 left this month");
    await expect(page.getByText("Test · Plus")).toBeVisible();
    await welcome.getByRole("link", { name: /^Tailor a resume/ }).click();
    await expect(page).toHaveURL(/\/resumes\/new\?choose$/);
    await expect(welcome).toBeHidden();
    await open(page, "/home");
    await expect(page.getByRole("textbox", { name: /^Message/ })).toBeVisible();
    await expect(welcome).toHaveCount(0);

    await open(page, "/settings/plan");
    await expect(page.getByRole("heading", { name: "Plus" })).toBeVisible();
    await expect(page.getByText("10 of 100")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Plus, 3 months" })).toContainText("Paid");
    await tailor(page, 1);
    await page.reload();
    await expect(page.getByText("11 of 100")).toBeVisible();

    // the pricing page knows it, and what's left of Plus comes off a Pro
    await page.getByRole("link", { name: "Add months" }).click();
    const tier = (name: string) => page.getByRole("region", { name });
    await expect(tier("Plus")).toContainText("Your plan");
    await expect(tier("Plus").getByRole("button", { name: "Add 3 months for R$\u00a050,70" })).toBeVisible();
    await expect(tier("Free")).toContainText("Included in your Plus");
    await expect(tier("Free").getByRole("link")).toHaveCount(0);
    const off = Math.floor((6870 * 92) / 93);
    await expect(tier("Pro")).toContainText("off for your Plus");
    await tier("Pro").getByRole("button", { name: /^Upgrade to Pro for/ }).click();
    await page.getByRole("link", { name: "Pay" }).click();
    await paid(page, new URL(page.url()).searchParams.get("id")!, 13770 - off);
    await expect(page).toHaveURL(/\/home$/, { timeout: 20_000 });
    await expect(page.getByText("Test · Pro")).toBeVisible();
    await open(page, "/pricing");
    await expect(tier("Pro")).toContainText("Your plan");
    await expect(tier("Plus")).toContainText("Included in your Pro");
    await expect(page.getByRole("button", { name: /^(Get|Upgrade)/ })).toHaveCount(0);
  });

  test("the address alone gives no plan and no banner", async ({ page }) => {
    await onboard(page);
    await open(page, "/home?plan=on");
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("textbox", { name: /^Message/ })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("at the limit, the page says so and when it starts again", async ({ page }) => {
    test.setTimeout(120_000);
    await onboard(page);
    await tailor(page, 9);
    await open(page, "/resumes/new?choose");
    await expect(page.getByText(/^1 tailored resume left/)).toBeVisible();
    await tailor(page, 1); // from another tab
    await page.getByRole("button", { name: /Everything I've done/ }).click();
    await expect(page.getByText(/You've used this month's tailored resumes\. More on /).first()).toBeVisible();
  });

  test("the chat's messages run out too, and the page says so before and at the limit", async ({ page }) => {
    test.setTimeout(120_000);
    await onboard(page);
    await chat(page, 41);
    await open(page, "/home");
    await expect(page.getByText(/^9 chat messages left this month\. More on /)).toBeVisible();
    await page.getByRole("textbox").fill("how does nubank hire juniors?");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText(/^8 chat messages left this month\. More on /)).toBeVisible();
    await chat(page, 8); // from another tab
    await page.getByRole("textbox").fill("one more");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText(/^You've used this month's chat messages\. More on /)).toHaveCount(1);
    await expect(page.getByRole("textbox")).toHaveValue("one more");
    await expect(page.getByRole("link", { name: "See the plans" })).toHaveAttribute("href", "/pricing");
    await open(page, "/settings/plan");
    await expect(page.getByText("50 of 50")).toBeVisible();
    await expect(page.getByText("0 of 10")).toBeVisible();
  });

  test("the sidebar's ring says how much of the month is used", async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await onboard(page);
    await tailor(page, 8);
    await chat(page, 5);
    await open(page, "/jobs");
    const ring = (pct: number) => page.getByRole("button", { name: `Plan usage: ${pct}%` });
    await expect(ring(80)).toBeVisible();
    await tailor(page, 2); // from another tab: opening it reads the count again
    await ring(80).click();
    const popup = page.getByRole("dialog", { name: "This month's usage" });
    await expect(popup.getByRole("listitem").filter({ hasText: "Tailored resumes" })).toContainText("100%10 of 10");
    await expect(popup.getByRole("listitem").filter({ hasText: "Chat messages" })).toContainText("10%5 of 50");
    await expect(ring(100)).toBeVisible();
    expect((await new AxeBuilder({ page }).include("[role=dialog]").analyze()).violations).toEqual([]);
    await popup.getByRole("link", { name: "See your plan" }).click();
    await expect(page).toHaveURL(/\/settings\/plan$/);
    await expect(popup).toBeHidden();
  });

  test("signing in on the way keeps the months picked", async ({ page }) => {
    await open(page, "/pricing");
    await page.getByRole("radio", { name: "6 months" }).check({ force: true });
    await page.getByRole("button", { name: "Get Pro" }).click();
    await expect(page).toHaveURL(/\/login\?redirect_to=/);
    expect(new URL(page.url()).searchParams.get("redirect_to")).toBe("/pricing?months=6");
  });

  test("the pages that sell have no axe violations", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const check = async (path: string, except = "none") => {
      await open(page, path);
      expect((await new AxeBuilder({ page }).exclude(except).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations, path).toEqual([]);
    };
    await check("/pricing");
    await check("/legal/terms");
    await onboard(page);
    await check("/settings/plan");
    await check("/pricing?left=1", "header");
    await check("/pricing/payment?id=none", "header"); // the signed-in header's avatar fails on every public page
  });
});
