// Draws every resources cover as images: `node scripts/covers.mjs` (needs `npx playwright install chromium`).
// For each guide and post it writes public/covers/<slug>.webp (card, 32:22), <slug>-wide.webp (article header) and
// the same two with -dark. The drawings are SVG from a random source seeded by the slug, mixing flow fields,
// contour maps, harmonographs and warped rings over soft gradients; rasterised because a dense field is megabytes
// of SVG. A slug in `pick` gets that recipe and palette; a new one is picked by its hash. Rerun it after adding a
// post (docs/resources/README.md).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { contours } from "d3-contour";
import { createNoise2D } from "simplex-noise";
import chroma from "chroma-js";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public/covers");
const slugs = ["posts", "articles"].flatMap((d) =>
  fs.readdirSync(path.join(root, "app/[lang]/resources", d)).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)),
);

// each palette in a light and a dark version; the page's theme picks the image
const palettes = {
  ultramarine: [
    { ground: "#F4F0EA", soft: ["#DCEBFA", "#D3D4F5"], ink: "#161B22", ink2: "#4338F5", accent: "#4338F5" },
    { ground: "#141A26", soft: ["#1E2A44", "#2B2258"], ink: "#E9E6F5", ink2: "#7FB8F0", accent: "#9C8CFF" },
  ],
  sage: [
    { ground: "#F1EFE6", soft: ["#D3DFCF", "#E8DDB8"], ink: "#1F3A2E", ink2: "#5C8A63", accent: "#D9962B" },
    { ground: "#10201A", soft: ["#1B3A2C", "#26403F"], ink: "#E3EFE6", ink2: "#9FD3B0", accent: "#F2C14E" },
  ],
  rose: [
    { ground: "#F6EEEA", soft: ["#F0D3CC", "#E7D9F0"], ink: "#4A1F2B", ink2: "#B44B5E", accent: "#2E3BD6" },
    { ground: "#1D1426", soft: ["#3A2150", "#40202E"], ink: "#F3E7F7", ink2: "#E59CC3", accent: "#FFC857" },
  ],
  teal: [
    { ground: "#EEF3F1", soft: ["#C6E3DF", "#F3E1B0"], ink: "#0E3B40", ink2: "#1F7A80", accent: "#E8A317" },
    { ground: "#0F1F22", soft: ["#163A3D", "#2E2A1A"], ink: "#E3F1EF", ink2: "#6CC3C0", accent: "#F2B134" },
  ],
  ochre: [
    { ground: "#F5EFE2", soft: ["#F1DDA6", "#E6CFC0"], ink: "#2B2116", ink2: "#9A6A16", accent: "#3A3FD9" },
    { ground: "#1E1810", soft: ["#3A2C12", "#3A2322"], ink: "#F5ECD9", ink2: "#E0B45A", accent: "#8C90FF" },
  ],
  sky: [
    { ground: "#EAF2FB", soft: ["#C9DDF6", "#F6E3EE"], ink: "#132447", ink2: "#3D6FD1", accent: "#F26B3A" },
    { ground: "#0F1A2E", soft: ["#1D3157", "#3A2440"], ink: "#E6EEFA", ink2: "#7FA8F0", accent: "#FF8A5C" },
  ],
};

// chosen by eye for the posts that exist; anything new falls back to its hash
const pick = {
  "why-we-write-resumes-in-latex": ["flow on gradient", "ultramarine"],
  "resume-verbs": ["flow in a disc", "teal"],
  "junior-resume-mistakes": ["map and currents", "sky"],
  "what-tailoring-should-change": ["pendulums", "rose"],
  "first-resume-no-experience": ["ripples", "ochre"],
  "english-resume-brazilian-applicants": ["ripples", "sage"],
  "resume-guide": ["flow on gradient", "sage"],
  "ats-checklist": ["pendulums", "teal"],
  "first-offer": ["flow in a disc", "rose"],
  "github-profile": ["map and currents", "ultramarine"],
  "interview-prep": ["pendulums", "ochre"],
  applications: ["flow on gradient", "sky"],
};

function rng(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const f1 = (n) => n.toFixed(1);

// soft gradient ground: three to five big blurred discs (the mesh-gradient look, in plain SVG)
function blobs(r, w, h, P, id, strength = 1) {
  const cols = [...P.soft, P.soft[0], chroma.mix(P.soft[1], P.ink2, 0.25).hex()];
  const n = 3 + Math.floor(r() * 3);
  let s = `<filter id="b${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f1(Math.max(w, h) * 0.09)}"/></filter><g filter="url(#b${id})" opacity="${strength}">`;
  for (let i = 0; i < n; i++) s += `<ellipse cx="${f1(r() * w)}" cy="${f1(r() * h)}" rx="${f1(w * (0.2 + r() * 0.35))}" ry="${f1(h * (0.3 + r() * 0.5))}" fill="${cols[i % cols.length]}"/>`;
  return s + "</g>";
}

// flow field: long strokes that follow noise, each coloured on a ramp between two inks, a few heavier
function flow(r, w, h, P, o = {}) {
  const n = createNoise2D(r);
  const sc = (0.0018 + r() * 0.004) * (320 / Math.min(w, 700)) * (o.scale ?? 1);
  const turn = 1 + r() * 2.2;
  const count = Math.round(((w * h) / 520) * (o.density ?? 1));
  const steps = Math.round((o.len ?? 60) * (w > 600 ? 1.8 : 1));
  const ramp = chroma.scale([P.ink, P.ink2]).mode("oklab");
  const clip = o.clip; // keep only points inside/outside a circle
  let out = "";
  for (let k = 0; k < count; k++) {
    let x = r() * w, y = r() * h;
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const inside = clip ? Math.hypot(x - clip.x, y - clip.y) < clip.r : true;
      if (clip && inside !== clip.in) break;
      pts.push(`${f1(x)} ${f1(y)}`);
      const a = n(x * sc, y * sc) * Math.PI * turn + (o.bias ?? 0);
      x += Math.cos(a) * 2.6; y += Math.sin(a) * 2.6;
      if (x < -20 || y < -20 || x > w + 20 || y > h + 20) break;
    }
    if (pts.length < 4) continue;
    const t = o.colorBy === "x" ? x / w : o.colorBy === "y" ? y / h : r();
    const wgt = (r() < 0.06 ? 1.8 : 0.5 + r() * 0.5) * (w > 600 ? 1.3 : 1) * (o.weight ?? 1);
    out += `<path d="M${pts.join("L")}" stroke="${ramp(Math.min(1, Math.max(0, t))).hex()}" stroke-width="${f1(wgt)}" stroke-opacity="${f1(0.35 + r() * 0.45)}"/>`;
  }
  return `<g fill="none" stroke-linecap="round">${out}</g>`;
}

// topographic contours; `bands` fills alternate levels with tints for a hypsometric map
function topo(r, w, h, P, o = {}) {
  const n = createNoise2D(r);
  const cell = 4, gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 1;
  const sc = (1.2 + r() * 2) * (o.scale ?? 1);
  const asp = w / h;
  const vals = new Float64Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const u = (x / gw) * sc * Math.min(asp, 2.4), v = (y / gh) * sc * 0.8;
    vals[y * gw + x] = n(u, v) + 0.45 * n(u * 2.1 + 9, v * 2.1) + 0.2 * n(u * 4.3, v * 4.3 + 3);
  }
  const levels = o.levels ?? 22;
  const th = Array.from({ length: levels }, (_, i) => -1.5 + (i * 3) / levels);
  const cs = contours().size([gw, gh]).thresholds(th)(vals);
  const d = (geo) => geo.coordinates.map((poly) => poly.map((ring) => "M" + ring.map(([x, y]) => `${f1(x * cell)} ${f1(y * cell)}`).join("L") + "Z").join("")).join("");
  let s = "";
  if (o.bands) {
    const ramp = chroma.scale([P.ground, P.soft[0], P.soft[1], P.ink2]).mode("oklab");
    cs.forEach((c, i) => { if (c.coordinates.length) s += `<path d="${d(c)}" fill="${ramp(i / levels).hex()}" fill-opacity="${o.bands}"/>`; });
  }
  s += `<g fill="none" stroke="${P.ink}" stroke-opacity="${o.alpha ?? 0.45}" stroke-width="${w > 600 ? 0.9 : 0.55}">${cs.map((c) => `<path d="${d(c)}"/>`).join("")}</g>`;
  return s;
}

// harmonograph: a decaying pendulum trace
function harmono(r, w, h, P, o = {}) {
  const f = [2 + Math.floor(r() * 3), 3 + Math.floor(r() * 2), 2 + Math.floor(r() * 3), 1 + Math.floor(r() * 4)].map((v) => v + (r() - 0.5) * 0.03);
  const p = [0, 1, 2, 3].map(() => r() * Math.PI * 2);
  const dmp = 0.0004 + r() * 0.0012;
  const A = (o.size ?? 0.42) * Math.min(w, h);
  const { x: cx, y: cy } = o.at;
  const pts = [];
  for (let t = 0; t < 1600; t += 0.1) {
    const e = Math.exp(-dmp * t * 6);
    pts.push(`${f1(cx + A * e * (Math.sin(t * f[0] + p[0]) * 0.6 + Math.sin(t * f[1] + p[1]) * 0.4) * (o.stretch ?? 1))} ${f1(cy + A * e * (Math.sin(t * f[2] + p[2]) * 0.6 + Math.sin(t * f[3] + p[3]) * 0.4))}`);
  }
  return `<path d="M${pts.join("L")}" fill="none" stroke="${o.color ?? P.ink}" stroke-opacity="${o.alpha ?? 0.5}" stroke-width="${w > 600 ? 0.6 : 0.32}"/>`;
}

// warped rings: concentric circles pushed by noise, moiré where they bunch
function rings(r, w, h, P, o) {
  const n = createNoise2D(r);
  const { x: cx, y: cy } = o.at;
  const R = Math.max(w, h) * (o.reach ?? 0.9);
  const k = o.count ?? 46;
  let s = "";
  for (let i = 1; i <= k; i++) {
    const rad = (R * i) / k;
    const pts = [];
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.04) {
      const q = rad + n(Math.cos(a) * 1.4 + i * 0.03, Math.sin(a) * 1.4) * rad * 0.18;
      pts.push(`${f1(cx + Math.cos(a) * q)} ${f1(cy + Math.sin(a) * q)}`);
    }
    s += `<path d="M${pts.join("L")}Z"/>`;
  }
  return `<g fill="none" stroke="${o.color ?? P.ink}" stroke-opacity="${o.alpha ?? 0.42}" stroke-width="${w > 600 ? 0.8 : 0.5}">${s}</g>`;
}

const dot = (x, y, w, P) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${w > 600 ? 7 : 4}" fill="${P.accent}"/>`;

// the recipes: each mashes two or three of the above
const recipes = {
  // gradient ground, a dense flow field coloured across the sheet
  "flow on gradient": (r, w, h, P, id) => blobs(r, w, h, P, id) + flow(r, w, h, P, { colorBy: "x", density: 1.3 }),
  // a big disc: flow lines inside run one way, faint contours outside
  "flow in a disc": (r, w, h, P, id) => {
    const c = { x: w * (0.35 + r() * 0.35), y: h * (0.3 + r() * 0.4), r: Math.min(w, h) * (0.32 + r() * 0.12) };
    return blobs(r, w, h, P, id, 0.6) + topo(r, w, h, P, { alpha: 0.22, levels: 16 }) + `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="${f1(c.r)}" fill="${P.soft[0]}"/>` + flow(r, w, h, P, { clip: { ...c, in: true }, density: 2.4, colorBy: "y", len: 90 });
  },
  // hypsometric map: tinted contour bands, flow strokes drifting over them
  "map and currents": (r, w, h, P) => topo(r, w, h, P, { bands: 0.55, levels: 14, alpha: 0.35 }) + flow(r, w, h, P, { density: 0.45, weight: 0.8, len: 80 }),
  // two pendulum traces crossing over a soft gradient, with warped rings behind
  "pendulums": (r, w, h, P, id) => {
    const at = { x: w > 600 ? w * 0.7 : w * (0.4 + r() * 0.2), y: h / 2 };
    return blobs(r, w, h, P, id) + rings(r, w, h, P, { at, count: 26, alpha: 0.16, reach: 0.6 }) + harmono(r, w, h, P, { at, stretch: 1.3 }) + harmono(r, w, h, P, { at, color: P.ink2, alpha: 0.55, size: 0.33 }) + dot(at.x, at.y, w, P);
  },
  // warped rings around a point, the flow field cutting through the rest
  "ripples": (r, w, h, P, id) => {
    const at = { x: w * (0.25 + r() * 0.5), y: h * (0.3 + r() * 0.4) };
    return blobs(r, w, h, P, id, 0.7) + flow(r, w, h, P, { clip: { ...at, r: Math.min(w, h) * 0.42, in: false }, density: 1.1, colorBy: "x" }) + rings(r, w, h, P, { at, count: 34, reach: 0.24 }) + dot(at.x, at.y, w, P);
  },
};


function plan(slug) {
  if (pick[slug]) return pick[slug];
  const r = rng(slug);
  const names = Object.keys(recipes), pals = Object.keys(palettes);
  return [names[Math.floor(r() * names.length)], pals[Math.floor(r() * pals.length)]];
}

function svg(slug, w, h, dark) {
  const [recipe, palette] = plan(slug);
  const P = { ...palettes[palette][dark ? 1 : 0], dark };
  const id = slug.replace(/[^a-z]/g, "").slice(0, 10) + w;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="${w}" height="${h}" fill="${P.ground}"/>${recipes[recipe](rng(slug + recipe), w, h, P, id)}</svg>`;
}

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
// card at 720x495 (the lead card crops it tall, up to ~730 wide), header at 1440x640 behind the title, both at 2x
const sizes = [["", 720, 495], ["-wide", 1440, 640]];
for (const slug of slugs)
  for (const [suffix, w, h] of sizes)
    for (const dark of [false, true]) {
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(`<body style="margin:0">${svg(slug, w, h, dark)}</body>`);
      const png = await page.screenshot({ type: "png" });
      await sharp(png).webp({ quality: 76 }).toFile(path.join(out, `${slug}${suffix}${dark ? "-dark" : ""}.webp`));
    }
await browser.close();
console.log(`${slugs.length} covers in public/covers`);
