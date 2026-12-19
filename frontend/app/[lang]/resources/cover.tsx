import type { CSSProperties } from "react";
import "./cover.css";

// A post's cover: water drawn as a pen plotter would, in code. Level lines run across the sheet, bend around one
// to three stones and ring them, a band of the pool's blue sits in the current, and the main stone holds the one
// accent dot. Everything comes from the slug through a seeded random source, so a cover is the same on every
// render (server and browser) and differs from post to post. Decorative: the title says it all.

// a small seeded random source (FNV-1a into a 32-bit mix)
function random(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

type Stone = { x: number; y: number; r: number; rings: number; out: number };
type Art = { w: number; h: number; lines: string[]; rings: string[]; band: string; dot: { x: number; y: number; r: number }; pond: { x: number; y: number; r: number } };

const f = (n: number) => Math.round(n * 10) / 10;
// a pen line through the points; where a line splits around a stone the pen lifts instead of crossing it
const path = (pts: [number, number][], lift = Infinity) =>
  pts.map(([x, y], k) => `${k && Math.hypot(x - pts[k - 1][0], y - pts[k - 1][1]) < lift ? "L" : "M"}${f(x)} ${f(y)}`).join("");

// `gap` is the distance between lines; `zone` the share of the width the stones may sit in (the header keeps them
// off the text on the left)
export function draw(slug: string, w: number, h: number, gap: number, zone: [number, number] = [0.12, 0.88], high: [number, number] = [0.3, 0.7]): Art {
  const r = random(slug);
  const between = (a: number, b: number) => a + r() * (b - a);
  const u = gap / 7;

  // the stones: one main, up to two smaller, never overlapping their rings
  const stones: Stone[] = [];
  const n = 1 + Math.floor(r() * 3);
  for (let tries = 0; stones.length < n && tries < 60; tries++) {
    const main = stones.length === 0;
    const sr = (main ? between(9, 18) : between(4, 9)) * u;
    const rings = main ? 3 + Math.floor(r() * 4) : 2 + Math.floor(r() * 3);
    const out = sr + (rings + 1.5) * gap;
    // the main stone's rings stay whole inside the frame
    const keep = main ? Math.min(out, w * 0.45) : 0;
    const s = { x: Math.min(w - keep, Math.max(keep, between(zone[0], zone[1]) * w)), y: Math.min(h - keep, Math.max(keep, between(high[0], high[1]) * h)), r: sr, rings, out: out + gap * 2.5 };
    if (stones.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > o.out + s.out * 0.8)) stones.push(s);
  }

  // the current: one swell shared by every line (so they never cross) plus each line's own small tremor, the hand
  const swell = between(0.4, 2.2) * gap;
  const fx = between(1.2, 3.4) / w;
  const tilt = between(-0.06, 0.06) * h;
  const phase = between(0, Math.PI * 2);

  // a point pushed out of a stone's ring zone, so the lines wrap around it like water around a pebble
  const push = (x: number, y: number): [number, number] => {
    for (const s of stones) {
      const dx = x - s.x;
      const dy = y - s.y;
      const d = Math.hypot(dx, dy);
      if (d >= s.out || d === 0) continue;
      const inner = s.r + (s.rings + 0.9) * gap;
      const k = (inner + (d / s.out) * (s.out - inner)) / d;
      x = s.x + dx * k;
      y = s.y + dy * k;
    }
    return [x, y];
  };

  const step = 4 * u;
  const rows: [number, number][][] = [];
  for (let y0 = -gap * 3; y0 < h + gap * 3; y0 += gap) {
    const a1 = between(0.15, 0.5) * u;
    const p1 = between(0, 6.3);
    const f1 = between(8, 20) / w;
    const pts: [number, number][] = [];
    for (let x = -step; x <= w + step; x += step) {
      const y = y0 + swell * Math.sin(x * fx * Math.PI + phase + y0 * 0.004) + tilt * (x / w - 0.5) + a1 * Math.sin(x * f1 * Math.PI + p1);
      pts.push(push(x, y));
    }
    rows.push(pts);
  }

  // the pool: a band a few lines deep, following the current, through a stretch of water no stone stands in (the
  // stones keep their own ring of it)
  const deep = 3 + Math.floor(r() * 5);
  const y0 = (k: number) => -gap * 3 + k * gap;
  const clear = (k: number) => stones.every((s) => y0(k) > s.y + s.out + swell || y0(k + deep) < s.y - s.out - swell);
  const open = rows.map((_, k) => k).filter((k) => k + deep < rows.length - 3 && k > 2 && clear(k));
  const top = open.length ? open[Math.floor(r() * open.length)] : Math.floor(rows.length * between(0.3, 0.55));
  const lo = rows[Math.min(rows.length - 1, top + deep)];
  const band = path(rows[top]) + "L" + [...lo].reverse().map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + "Z";

  // the rings, drawn by hand: each a little out of round and opened where the pen lifted
  const rings: string[] = [];
  for (const s of stones)
    for (let i = 1; i <= s.rings; i++) {
      const rad = s.r + i * gap * 0.92;
      const wob = between(0.2, 0.6) * u;
      const wp = between(0, 6.3);
      const start = between(0, Math.PI * 2);
      const sweep = Math.PI * 2 - between(0.05, 0.35);
      const pts: [number, number][] = [];
      for (let t = 0; t <= 48; t++) {
        const a = start + (t / 48) * sweep;
        const rr = rad + wob * Math.sin(a * 3 + wp);
        pts.push([s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr]);
      }
      rings.push(path(pts));
    }

  const m = stones[0];
  return { w, h, lines: rows.map((p) => path(p, step * 4)), rings, band, dot: { x: m.x, y: m.y, r: Math.max(2.2 * u, m.r * 0.3) }, pond: { x: m.x, y: m.y, r: m.r + (m.rings + 0.6) * gap } };
}

const i = (n: number) => ({ "--i": n }) as CSSProperties;

function Drawing({ art, stroke, ink, draws = false }: { art: Art; stroke: number; ink: number; draws?: boolean }) {
  const cls = draws ? "cv-draw" : undefined;
  return (
    <>
      <g fill="var(--color-pool)" className={draws ? "cv-fade" : undefined}>
        <path d={art.band} />
        <circle cx={f(art.pond.x)} cy={f(art.pond.y)} r={f(art.pond.r)} />
      </g>
      <g fill="none" stroke="var(--color-ink)" strokeOpacity={ink} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
        {art.lines.map((d, n) => (
          <path key={n} d={d} pathLength={1} className={cls} style={draws ? i(n) : undefined} />
        ))}
        {art.rings.map((d, n) => (
          <path key={n} d={d} pathLength={1} className={cls} style={draws ? i(art.lines.length * 0.6 + n * 2) : undefined} />
        ))}
      </g>
      <circle cx={f(art.dot.x)} cy={f(art.dot.y)} r={f(art.dot.r)} fill="var(--color-accent)" className={draws ? "cv-pop" : undefined} />
    </>
  );
}

// the card and list cover: a 32:22 plate on paper, or a tall one (`tall`) that fills a column of any height
export function Cover({ slug, tall = false, className = "" }: { slug: string; tall?: boolean; className?: string }) {
  const h = tall ? 400 : 220;
  const art = draw(slug, 320, h, 7);
  return (
    <svg aria-hidden viewBox={`0 0 320 ${h}`} preserveAspectRatio="xMidYMid slice" className={`block w-full rounded-card bg-paper ${tall ? "" : "aspect-[32/22]"} ${className}`}>
      <Drawing art={art} stroke={0.6} ink={0.42} />
    </svg>
  );
}

// the article header's ground: the same water, wide, kept to the right of the text and faint behind it, drawn in
// once on load (CSS only, so reduced motion and no JS show the finished drawing) and fading into the page below
export function CoverGround({ slug }: { slug: string }) {
  const art = draw(slug, 1440, 640, 11, [0.62, 0.9], [0.32, 0.48]);
  return (
    <div aria-hidden className="cv-ground pointer-events-none absolute -top-32 left-1/2 -z-10 h-[calc(100%+8rem)] w-screen -translate-x-1/2 print:hidden">
      <svg viewBox="0 0 1440 640" preserveAspectRatio="xMaxYMin slice" className="size-full">
        <Drawing art={art} stroke={1} ink={0.2} draws />
      </svg>
    </div>
  );
}
