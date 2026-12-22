import { chromium, devices } from "@playwright/test";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ ...devices["Desktop Chrome"] });
await p.goto("http://localhost:3000" + (process.argv[2] || "/login"), { waitUntil: "load" });
console.log(await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl"); const i = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(i.UNMASKED_RENDERER_WEBGL); }));
const t = Date.now();
try { await p.getByRole("button", { name: /^(Sign in|Log in)$/ }).click({ trial: true, timeout: 15000 }); console.log("clickable after", Date.now() - t, "ms"); } catch { console.log("NOT clickable in 15s"); }
const lag = await p.evaluate(() => new Promise(r => { const s = performance.now(); setTimeout(() => r(performance.now() - s), 0); }));
console.log("setTimeout(0) lag", Math.round(lag), "ms");
await b.close();
