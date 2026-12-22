"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { reducedMotion } from "@/lib/motion";

// The landing's texture: ordered (Bayer) dithering, drawn as square cells on a canvas (docs/design/SYSTEM.md, Dither).
// It only paints the "on" cells, in `color`, so whatever is behind shows through and both themes work. The pattern
// swells under the pointer, and a new colour dissolves in cell by cell. The hero's 3D world (hero/world.ts) uses the
// same matrix in a shader.

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(
  (n) => (n + 0.5) / 64,
);

// how full the pattern is at a point (x and y from 0 to 1, a = width / height), 0 to 1
const shapes = {
  // thicker towards the bottom, and its mirror
  rise: (_x: number, y: number) => y,
  fall: (_x: number, y: number) => 1 - y,
  // the hero's hills, flattened
  hills: (x: number, y: number, a: number) => {
    let v = 0;
    for (let i = 0; i < 3; i++) {
      const ridge = 0.34 + i * 0.2 + 0.07 * Math.sin(x * a * (2.1 + i * 0.6) + i * 2.4) + 0.03 * Math.sin(x * a * 5.3 + i);
      if (y > ridge) v = 0.1 + i * 0.17 + (y - ridge) * 0.55;
    }
    return v;
  },
};

type Rgb = [number, number, number, number];
// any CSS colour, tokens and color-mix included, as bytes
export function bytes(canvas: HTMLCanvasElement): Rgb {
  const c = document.createElement("canvas").getContext("2d")!;
  c.fillStyle = getComputedStyle(canvas).color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data;
  return a ? [r, g, b, a] : [0, 0, 0, 0];
}

export function Dither({ shape = "hills", color, cell = 3, amount = 1, live = true, className = "" }: { shape?: keyof typeof shapes; color: string; cell?: number; amount?: number; live?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<(dissolve?: boolean) => void>(undefined);
  const value = useEffectEvent((x: number, y: number, a: number) => shapes[shape](x, y, a) * amount);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const ctx = canvas.getContext("2d")!;
    const still = reducedMotion();
    let [cols, rows, frame, mix] = [0, 0, 0, 1];
    let base = new Float32Array();
    let to = bytes(canvas);
    let from = to;
    // the swell: where it is, how strong it is and wants to be
    const at = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };

    const paint = () => {
      if (!cols || !rows) return;
      const img = ctx.createImageData(cols, rows);
      for (let y = 0, i = 0; y < rows; y++)
        for (let x = 0; x < cols; x++, i++) {
          const t = BAYER[(y & 7) * 8 + (x & 7)];
          let v = base[i];
          if (at.on > 0.01) {
            const d = Math.hypot(x - at.x, y - at.y) / 26;
            if (d < 1) v += at.on * 0.42 * (1 - d) * (1 - d);
          }
          // 1.02: a value of 1 is solid, 0 is empty
          if (v * 1.02 <= t) continue;
          img.data.set(mix < 1 && BAYER[(x & 7) * 8 + (y & 7)] > mix ? from : to, i * 4);
        }
      ctx.putImageData(img, 0, 0);
    };
    const step = () => {
      at.x += (at.tx - at.x) * 0.16;
      at.y += (at.ty - at.y) * 0.16;
      at.on += (at.want - at.on) * 0.1;
      mix = Math.min(1, mix + 1 / 34);
      paint();
      const moving = mix < 1 || Math.abs(at.want - at.on) > 0.01 || Math.abs(at.tx - at.x) + Math.abs(at.ty - at.y) > 0.5;
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => void (frame ||= requestAnimationFrame(step));

    const size = () => {
      [cols, rows] = [Math.ceil(host.clientWidth / cell), Math.ceil(host.clientHeight / cell)];
      if (!cols || !rows) return;
      Object.assign(canvas.style, { width: `${cols * cell}px`, height: `${rows * cell}px` });
      [canvas.width, canvas.height] = [cols, rows];
      base = Float32Array.from({ length: cols * rows }, (_, i) => value((i % cols) / cols, Math.floor(i / cols) / rows, cols / rows));
      paint();
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      [at.tx, at.ty] = [(e.clientX - r.left) / cell, (e.clientY - r.top) / cell];
      if (at.on < 0.02) [at.x, at.y] = [at.tx, at.ty];
      at.want = 1;
      wake();
    };
    const leave = () => ((at.want = 0), wake());

    redraw.current = (dissolve) => {
      [from, to] = [to, bytes(canvas)];
      if (dissolve && !still && String(from) !== String(to)) return ((mix = 0), wake());
      paint();
    };
    const sized = new ResizeObserver(size);
    sized.observe(host);
    const themed = new MutationObserver(() => redraw.current?.());
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (live && !still) {
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      themed.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [cell, live]);

  useEffect(() => redraw.current?.(true), [color]);
  return <canvas ref={ref} aria-hidden style={{ color, imageRendering: "pixelated" }} className={`pointer-events-none absolute left-0 top-0 size-full max-w-none ${className}`} />;
}

// A section band: the pool's blue, dithered into the paper at both ends (page.tsx)
export function Band({ children }: { children: ReactNode }) {
  const blue = "color-mix(in oklab, var(--color-pool) 72%, var(--color-paper))";
  return (
    <div className="relative isolate">
      <div aria-hidden className="absolute inset-0 -z-10 flex flex-col">
        <div className="relative h-20 lg:h-28">
          <Dither shape="rise" color={blue} cell={4} live={false} />
        </div>
        <div className="flex-1" style={{ background: blue }} />
        <div className="relative h-20 lg:h-28">
          <Dither shape="fall" color={blue} cell={4} live={false} />
        </div>
      </div>
      {children}
    </div>
  );
}

// The resumes' face (hero/world.ts), flat: two eyes and a smile in the current colour
export const Face = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 12 12" shapeRendering="crispEdges" className={`fill-current ${className}`}>
    <path d="M2 3h2v3H2zM8 3h2v3H8zM3 8h1v1H3zM8 8h1v1H8zM4 9h4v1H4z" />
  </svg>
);
