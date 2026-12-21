"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

// Light through water, the Taste Skill "caustics" ground (public/fx, MIT, github.com/Leonxlnx/taste-skill): the band
// behind the signed-in home's greeting. It stops off screen, holds one still frame for reduced motion, and falls back
// to a flat colour without WebGL. softwareGL and useDark also serve the landing's world (hero/world-canvas.tsx).

// the effect reads a palette, not our CSS tokens: the pool's floor is a baby blue mixed from the accent's hue
const pool = { bg: "#DCEBFA", surface: "#FFFFFF", ink: "#161B22", muted: "#6B6F76", accent: "#4338F5", accentInk: "#FFFFFF" };
// dark mode: the pool at night, its floor the dark theme's --color-pool
const deepPool = { bg: "#16233A", surface: "#2A2927", ink: "#EDEBE8", muted: "#9BA1A9", accent: "#7FB8F0", accentInk: "#171615" };

type Palette = typeof pool;

// follows <html data-theme>, which the layout's theme script sets (and changes when Settings does)
const onTheme = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
export const useDark = () => useSyncExternalStore(onTheme, () => document.documentElement.dataset.theme === "dark", () => false);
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
