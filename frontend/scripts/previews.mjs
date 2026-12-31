import { chromium } from "playwright";

const site = process.argv[2] ?? "http://localhost:3000";
const css = `
  *, ::before, ::after { transition: none !important; }
  [role="region"], header ul, header nav > div { display: none !important; }
  header { position: absolute !important; inset: 0 0 auto !important; margin: 0 !important; padding: 48px 0 0 64px !important; background: none !important; border: 0 !important; }
  header nav { margin: 0 !important; height: auto !important; }
  header a[href="/"] svg { height: 42px !important; }
  header a[href="/"] span { font-size: 38px !important; }
  section[aria-labelledby="hero-title"] { height: 630px !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; justify-content: flex-start !important; }
  section[aria-labelledby="hero-title"] > div:first-child { max-width: none !important; margin: 0 !important; padding: 168px 0 0 64px !important; }
  #hero-title { font-size: 86px !important; }
  #hero-title ~ p { font-size: 25px !important; line-height: 1.42 !important; max-width: 540px !important; margin-top: 30px !important; }
  section[aria-labelledby="hero-title"] > :last-child { mask-image: none !important; }
  #hero-title ~ div, #hero-title ~ div ~ p { display: none !important; }
`;

const sky = `
  [role="region"], header, main ~ *, h1, h1 ~ * { display: none !important; }
  main canvas { mask-image: none !important; }
  main div:has(> canvas) { mask-image: none !important; top: 0 !important; height: 630px !important; }
`;

const shots = [
  ["/?lang=en", css, "public/og/en.jpg"],
  ["/?lang=pt-br", css, "public/og/pt-br.jpg"],
  ["/resources?lang=en", sky, "assets/sky.jpg"],
];

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM });
await Promise.all(
  shots.map(async ([path, content, file]) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.goto(site + path, { waitUntil: "load" });
    await page.addStyleTag({ content });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  }),
);
await browser.close();
