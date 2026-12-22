import { chromium } from "@playwright/test";
import { readFileSync } from "fs";
const [out, ...files] = process.argv.slice(2);
const imgs = files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString("base64")}">`).join("");
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<body style="margin:0;display:flex;gap:6px;background:#f0f;align-items:flex-start">${imgs}<style>img{width:${Math.floor(1600 / files.length) - 6}px}</style></body>`);
await p.screenshot({ path: out, fullPage: true }); await b.close();
