import { webkit, devices } from "@playwright/test";
const [url, out, theme = "", y = "0", full = ""] = process.argv.slice(2);
const b = await webkit.launch();
const p = await (await b.newContext({ ...devices["iPhone 15"] })).newPage();
await p.goto(url, { waitUntil: "networkidle" }).catch(() => {});
if (theme) await p.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
await p.evaluate((y) => scrollTo(0, y), +y); await p.waitForTimeout(2500);
await p.screenshot({ path: out, scale: "css", fullPage: !!full }); await b.close();
