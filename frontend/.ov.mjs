import { chromium } from "@playwright/test";
const paths = process.argv.slice(2);
const W = +(process.env.W || 1440), H = +(process.env.H || 900);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
for (const path of paths) for (const theme of ["light", "dark"]) {
  await p.goto("http://localhost:3000" + path, { waitUntil: "networkidle" }).catch(() => {});
  await p.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor }));
  const top = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: 6 } });
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(800);
  const bot = await p.screenshot({ clip: { x: 0, y: H - 6, width: W, height: 6 } });
  const px = async (buf) => p.evaluate(async (b64) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = new OffscreenCanvas(i.width, i.height); const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let r = 0, g = 0, bl = 0, n = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; bl += d[k + 2]; n++; } return `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(bl / n)})`; }, buf.toString("base64"));
  console.log(path.padEnd(34), theme.padEnd(5), "html", r.html.padEnd(22), "body", r.body.padEnd(22), "top px", await px(top), " bottom px", await px(bot));
}
await b.close();
