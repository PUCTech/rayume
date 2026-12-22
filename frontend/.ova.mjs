import { chromium } from "@playwright/test";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
await p.fill('input[type=email]', "design-1797563861@example.com"); await p.fill('input[type=password]', "Design-pass-2026!");
await p.keyboard.press("Enter"); await p.waitForURL(/resumes/, { timeout: 20000 }).catch(() => console.log("login?", p.url()));
const px = async (buf) => p.evaluate(async (b64) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = new OffscreenCanvas(i.width, i.height); const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let r = 0, g = 0, bl = 0, n = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; bl += d[k + 2]; n++; } return `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(bl / n)})`; }, buf.toString("base64"));
for (const path of ["/resumes", "/jobs", "/settings", "/settings/experience"]) {
  await p.goto("http://localhost:3000" + path, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(1500);
  const html = await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const top = await px(await p.screenshot({ clip: { x: 300, y: 0, width: 1140, height: 6 } }));
  await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(500);
  const bot = await px(await p.screenshot({ clip: { x: 300, y: 894, width: 1140, height: 6 } }));
  console.log(path.padEnd(22), "html", html, "top", top, "bottom", bot);
}
await b.close();
