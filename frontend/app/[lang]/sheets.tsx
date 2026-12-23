"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { softwareGL, useDark } from "./(home)/backdrop";
import type { Shape, Sheets as Live } from "./sheets-stage";

const spectrum = ["#ff8a3d", "#ff4f8b", "#8a4dff", "#2b3cff"];
const from = (tone: string) => [
  `color-mix(in oklab, ${tone} 55%, #ffd9b0)`,
  `color-mix(in oklab, ${tone} 82%, #ff8fb4)`,
  tone,
  `color-mix(in oklab, ${tone} 45%, #2b3cff)`,
];

function solid(colors: string[]) {
  const g = document.createElement("canvas").getContext("2d")!;
  const probe = document.body.appendChild(document.createElement("i"));
  const out = colors.map((c) => {
    probe.style.color = c;
    g.fillStyle = getComputedStyle(probe).color;
    g.fillRect(0, 0, 1, 1);
    return `rgb(${[...g.getImageData(0, 0, 1, 1).data].slice(0, 3).join(",")})`;
  });
  probe.remove();
  return out;
}

export const SheetsLook = createContext({ night: false, dots: false });

export function Sheets({ shape = "box", tone, night = false, count = 110, className = "" }: { shape?: Shape; tone?: string; night?: boolean; count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState<Live>();
  const dark = useDark() || night;
  const look = useContext(SheetsLook);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    let gone = false;
    let made: Live | undefined;
    const sized = new ResizeObserver(() => made?.resize());
    const seen = new IntersectionObserver(([e]) => made && (made.visible = e.isIntersecting));
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        import("./sheets-stage")
          .then((m) => {
            if (gone) return;
            made = m.mount(canvas, shape, reducedMotion() || softwareGL());
            setLive(made);
            sized.observe(host);
            seen.observe(canvas);
          })
          .catch(() => {});
      },
      { rootMargin: "500px" },
    );
    near.observe(host);
    return () => {
      gone = true;
      for (const o of [near, sized, seen]) o.disconnect();
      made?.destroy();
    };
  }, [shape]);

  useEffect(() => live?.paint({ colors: solid(tone ? from(tone) : spectrum), night: dark || look.night, dots: look.dots, count }), [live, tone, dark, count, look]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 size-full max-w-none transition-opacity duration-700 motion-reduce:transition-none ${live ? "" : "opacity-0"} ${className}`} />;
}
