import { chromium } from "@playwright/test";
const [url, out, w = "1440", theme = ""] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 900 } });
await p.goto(url, { waitUntil: "networkidle" }).catch(() => {});
if (theme) await p.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
for (let y = 0; y < 6000; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(200); }
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
await p.screenshot({ path: out, fullPage: true }); await b.close();
