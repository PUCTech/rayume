"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

// The landing's one piece of background art (docs/design/SYSTEM.md, Colour): light through water, the
// Taste Skill "caustics" ground (public/fx, MIT, github.com/Leonxlnx/taste-skill). A pale baby-blue pool behind
// the hero, and the same water at night under the close (dark mode swaps them). No tiled patterns, no page-wide texture. It stops off
// screen, holds one still frame for reduced motion, and falls back to a CSS gradient without WebGL.

// the effect reads a palette, not our CSS tokens: the pool's floor is a baby blue mixed from the accent's hue
const pool = { bg: "#DCEBFA", surface: "#FFFFFF", ink: "#161B22", muted: "#6B6F76", accent: "#4338F5", accentInk: "#FFFFFF" };
// dark mode: the pool at night, its floor the dark theme's --color-pool
const deepPool = { bg: "#16233A", surface: "#2A2927", ink: "#EDEBE8", muted: "#9BA1A9", accent: "#7FB8F0", accentInk: "#171615" };
const night = { bg: "#161B22", surface: "#1F2630", ink: "#F4F0EA", muted: "#9BA1A9", accent: "#7FB8F0", accentInk: "#161B22" };

type Palette = typeof pool;

// follows <html data-theme>, which the layout's theme script sets (and changes when Settings does)
const onTheme = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
const useDark = () => useSyncExternalStore(onTheme, () => document.documentElement.dataset.theme === "dark", () => false);
type Params = Record<string, number>;

// WebGL drawn on the CPU (SwiftShader, llvmpipe: no graphics card, as on CI runners and some old laptops) can't keep
// the water moving without starving the page, so it holds the reduced-motion still frame there
let software: boolean | undefined;
export const softwareGL = () => {
  if (software === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      software = !!info && /swiftshader|llvmpipe|softpipe|software/i.test(String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      software = false;
    }
  }
  return software;
};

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
        if (softwareGL()) m.setClock(3);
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
  const dark = useDark();
  return (
    <div className="relative isolate">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
        <Water palette={dark ? deepPool : pool} params={{ calm: 0.55, calmX: 0.24, calmY: 0.5, intensity: 0.85, speed: 0.12, scale: 4.6 }} />
      </div>
      {children}
    </div>
  );
}

// under the close: the hero's water inverted, so the page ends where it began. The card is ink (dark in light
// mode, light in dark mode), so it takes the night water in light mode and the day pool in dark mode.
export function CloseGlow() {
  const dark = useDark();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <Water palette={dark ? pool : night} params={{ calm: 1, calmX: 0.5, calmY: 0.6, intensity: 0.55, speed: 0.1, scale: 5.2 }} />
    </div>
  );
}


// the water as a band inside a page (the signed-in home's greeting): fills its positioned parent, rounded with it,
// calm on the left where the words sit
export function Pool({ className = "" }: { className?: string }) {
  const dark = useDark();
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-(--color-pool) ${className}`}>
      <Water palette={dark ? deepPool : pool} params={{ calm: 1, calmX: 0.25, calmY: 0.6, intensity: 0.6, speed: 0.1, scale: 4 }} />
    </div>
  );
}
