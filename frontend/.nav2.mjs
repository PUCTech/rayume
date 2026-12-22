import { webkit, devices } from "@playwright/test";
const [from, to, fix] = process.argv.slice(2);
const b = await webkit.launch(); const p = await (await b.newContext({ ...devices["iPhone 15"] })).newPage();
await p.goto(`http://localhost:3000/resources/${from}`, { waitUntil: "networkidle" });
const link = p.locator(`a[href$="/resources/${to}"]`).last();
await p.route(/_rsc=/, (r) => setTimeout(() => r.continue(), 1500));
await link.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
await p.evaluate(() => {
  window.__log = []; const t0 = performance.now(); let start = location.pathname;
  const tick = () => {
    const fs = document.querySelectorAll("footer"); const f = fs[fs.length - 1];
    const sk = !!document.querySelector('[aria-busy="true"]');
    window.__log.push([Math.round(performance.now() - t0), location.pathname !== start, Math.round(scrollY), f ? Math.round(f.getBoundingClientRect().top) : null, sk]);
    if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
await link.click();
await p.waitForTimeout(4200);
const log = await p.evaluate(() => window.__log);
// print transitions only
let last = "";
for (const [t, moved, y, ft, sk] of log) { const k = `${moved}|${y}|${ft < 700}|${sk}`; if (k !== last) { console.log(`${t}ms url-changed=${moved} scrollY=${y} footerTop=${ft} footerVisible=${ft < 700} skeleton=${sk}`); last = k; } }
await b.close();
