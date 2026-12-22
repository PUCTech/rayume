import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3000/resources/resume-guide", { waitUntil: "networkidle" });
const link = p.locator('a[href$="/resources/github-profile"]').last();
await link.scrollIntoViewIfNeeded();
let seen = 0;
await link.click();
for (let i = 0; i < 40; i++) {
  const on = await p.evaluate(() => { const fs = document.querySelectorAll("footer"); const f = fs[fs.length - 1]; return !!f && f.getBoundingClientRect().top < innerHeight; });
  if (on) { seen++; if (seen === 1) await p.screenshot({ path: out }); }
  await p.waitForTimeout(50);
}
console.log("frames with footer on screen:", seen, "url:", p.url());
await b.close();
