"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The landing's one piece of background art (docs/design/SYSTEM.md, Colour): light through water, the
// Taste Skill "caustics" ground (public/fx, MIT, github.com/Leonxlnx/taste-skill). A pale baby-blue pool behind
// the hero, and the same water at night under the close. No tiled patterns, no page-wide texture. It stops off
// screen, holds one still frame for reduced motion, and falls back to a CSS gradient without WebGL.

// the effect reads a palette, not our CSS tokens: the pool's floor is a baby blue mixed from the accent's hue
const pool = { bg: "#DCEBFA", surface: "#FFFFFF", ink: "#161B22", muted: "#6B6F76", accent: "#4338F5", accentInk: "#FFFFFF" };
const night = { bg: "#161B22", surface: "#1F2630", ink: "#F4F0EA", muted: "#9BA1A9", accent: "#7FB8F0", accentInk: "#161B22" };

type Palette = typeof pool;
type Params = Record<string, number>;

function Water({ palette, params }: { palette: Palette; params: Params }) {
  const el = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(params);
  useEffect(() => {
    let live: { destroy(): void } | undefined;
    let gone = false;
    const src = "/fx/fx.js";
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src)
      .then(async (m) => {
        if (gone || !el.current) return;
        live = await m.mount(el.current, "caustics", { palette, seed: 1219, params: JSON.parse(key) });
        if (gone) live?.destroy();
      })
      .catch(() => {}); // no water is still a page
    return () => {
      gone = true;
      live?.destroy();
    };
  }, [palette, key]);
  return <div ref={el} className="absolute inset-0 isolate" />;
}

// behind the hero: the pool fills it, kept calm under the headline, and fades into the paper at the bottom
export function HeroField({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
        <Water palette={pool} params={{ calm: 0.55, calmX: 0.24, calmY: 0.5, intensity: 0.85, speed: 0.12, scale: 4.6 }} />
      </div>
      {children}
    </div>
  );
}

// under the close: the same water at night, so the page ends where it began
export function CloseGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <Water palette={night} params={{ calm: 1, calmX: 0.5, calmY: 0.6, intensity: 0.55, speed: 0.1, scale: 5.2 }} />
    </div>
  );
}
