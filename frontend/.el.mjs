import { chromium, webkit, devices } from "@playwright/test";
const [url, sel, out, w = "1440", h = "900"] = process.argv.slice(2);
const phone = +w < 600;
const b = await (phone ? webkit : chromium).launch();
const ctx = await b.newContext(phone ? { ...devices["iPhone 15"] } : { viewport: { width: +w, height: +h } });
const p = await ctx.newPage();
await p.goto(url, { waitUntil: "networkidle" }).catch(() => {});
const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(4500);
await el.screenshot({ path: out }); await b.close();
