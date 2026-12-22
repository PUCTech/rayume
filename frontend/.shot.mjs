import { chromium } from "@playwright/test";
const [url, out, w = "1440", h = "900", theme = ""] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
if (theme) await p.addInitScript((t) => { try { localStorage.setItem("theme", t); } catch {} ; new MutationObserver(() => { if (document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t; }).observe(document, { subtree: true, childList: true, attributes: true }); }, theme);
await p.goto(url, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(2500);
await p.screenshot({ path: out }); await b.close();
