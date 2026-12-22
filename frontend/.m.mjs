import { chromium, devices } from "@playwright/test";
const b = await chromium.launch(); const p = await b.newPage({ ...devices["Desktop Chrome"] });
await p.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
const btn = p.getByRole("button", { name: /^(Sign in|Log in)$/ });
console.log("count", await btn.count(), "viewport", p.viewportSize());
console.log(await btn.first().evaluate(el => { const out=[]; for (let e=el; e; e=e.parentElement) { const s=getComputedStyle(e); if (s.animationName!=="none"||s.opacity!=="1"||s.transform!=="none"||s.visibility!=="visible"||s.display==="none") out.push(`${e.tagName}.${(e.className+"").slice(0,60)} anim=${s.animationName} ${s.animationIterationCount} op=${s.opacity} tf=${s.transform} vis=${s.visibility}`);} return out.join("\n"); }));
try { await btn.click({ trial: true, timeout: 5000 }); console.log("clickable"); } catch (e) { console.log("NOT clickable", e.message.split("\n").slice(0,8).join("\n")); }
await b.close();
