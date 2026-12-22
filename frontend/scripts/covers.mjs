// Draws the guides' covers as images: `node scripts/covers.mjs` (needs `npx playwright install chromium`).
// For each guide below it writes public/covers/metal/<slug>.webp (the shape above the middle, room for a title under it)
// and <slug>-wide.webp (the shape on the right, room for a title on the left). They're liquid metal and smoke from
// Paper Shaders (Apache 2.0), drawn at a fixed frame, so the site ships pictures and no WebGL. Posts have no cover.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public/covers/metal");
const lib = path.join(root, "node_modules/@paper-design/shaders/dist");

// ground: the flat colour behind the shape, which app/[lang]/resources/cover.tsx repeats
const metal = (shape, ground, tint, frame) => ({ kind: "liquidMetal", ground, frame, scale: 0.66, own: { u_colorTint: tint, u_contour: 0.6, u_distortion: 0.12, u_softness: 0.3, u_repetition: 3, u_shiftRed: 0.3, u_shiftBlue: 0.4, u_angle: 70 }, shape });
const smoke = (shape, ground, colors, frame) => ({ kind: "gemSmoke", ground, frame, scale: 0.62, own: { u_colors: colors, u_colorInner: "#fafaf5", u_innerDistortion: 0.8, u_outerDistortion: 0.6, u_outerGlow: 0.55, u_innerGlow: 1, u_offset: 0, u_angle: 0, u_size: 0.8 }, shape });
const covers = {
  "resume-guide": metal("metaballs", "#0B0E2A", "#9CC8FF", 7000),
  "github-profile": smoke("diamond", "#2A0B33", ["#8B3DF0", "#F7B7D2", "#FFF1E6"], 20577),
  "ats-checklist": metal("daisy", "#0B6B50", "#9BE8CC", 34154),
  applications: smoke("metaballs", "#3A0D12", ["#F0502E", "#FFB48A", "#FFF0E2"], 47731),
  "interview-prep": metal("circle", "#2B1A05", "#FFD98A", 61308),
  "first-offer": smoke("daisy", "#33081F", ["#D9306F", "#FFB3C4", "#FFF0EE"], 74885),
};
// where the shape sits, as a share of the picture
const sizes = [["", 1600, 1600, 0, -0.17], ["-wide", 2400, 1200, 0.24, 0]];

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=default", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
await page.route("http://covers/**", (route) => {
  const file = new URL(route.request().url()).pathname;
  return file === "/" ? route.fulfill({ contentType: "text/html", body: '<body style="margin:0"><div id="art"></div>' }) : route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(lib, file)) });
});
await page.goto("http://covers/");
for (const [slug, c] of Object.entries(covers))
  for (const [suffix, w, h, x, y] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(
      async ({ c, w, h, x, y }) => {
        const s = await import("/index.js");
        const color = s.getShaderColorFromString;
        const own = Object.fromEntries(Object.entries(c.own).map(([k, v]) => [k, Array.isArray(v) ? v.map(color) : typeof v === "string" ? color(v) : v]));
        if (c.own.u_colors) own.u_colorsCount = c.own.u_colors.length;
        const blank = new Image();
        blank.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
        await blank.decode();
        const shapes = c.kind === "gemSmoke" ? s.GemSmokeShapes : s.LiquidMetalShapes;
        const sizing = { u_fit: s.ShaderFitOptions.contain, u_scale: x ? c.scale * 1.15 : c.scale, u_rotation: 0, u_offsetX: x, u_offsetY: y, u_originX: 0.5, u_originY: 0.5, u_worldWidth: 0, u_worldHeight: 0 };
        const art = document.getElementById("art");
        art.style.cssText = `width:${w}px;height:${h}px`;
        window.mount?.dispose();
        art.replaceChildren();
        window.mount = new s.ShaderMount(art, s[`${c.kind}FragmentShader`], { ...own, ...sizing, u_colorBack: color(c.ground), u_image: blank, u_isImage: false, u_shape: shapes[c.shape] }, { preserveDrawingBuffer: true }, 0, c.frame, 1);
      },
      { c, w, h, x: x && x + (c.shape === "metaballs" ? 0.17 : 0), y },
    );
    await page.waitForTimeout(400);
    await sharp(await page.screenshot({ type: "png" })).webp({ quality: 90 }).toFile(path.join(out, `${slug}${suffix}.webp`));
  }
await browser.close();
console.log(`${Object.keys(covers).length} covers in public/covers/metal`);
