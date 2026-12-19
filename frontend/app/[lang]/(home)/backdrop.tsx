"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ribbon } from "./ribbon";

// The landing's one piece of background art (docs/design/SYSTEM.md, Colour): behind the hero's resume and again
// under the close. No tiled patterns, no page-wide texture.
//
// shortcut: while the look is being chosen, `?bg=<id>` swaps the hero's ground for one of the Taste Skill effect
// grounds (public/fx, MIT, github.com/Leonxlnx/taste-skill) and a picker floats at the bottom of the page; drop the
// picker, the ids we don't keep and public/fx once one is chosen.
export const grounds = [
  { id: "ribbon", label: "Ribbon" },
  { id: "silk-folds", label: "Silk folds" },
  { id: "gradient-mesh", label: "Mesh" },
  { id: "grain-gradient", label: "Grain gradient" },
  { id: "soft-light-bars", label: "Light bars" },
  { id: "fluted-glass", label: "Fluted glass" },
  { id: "caustics", label: "Caustics" },
  { id: "halftone-screen", label: "Halftone" },
  { id: "line-engraving", label: "Engraving" },
  { id: "none", label: "None" },
] as const;
type Ground = (typeof grounds)[number]["id"];

// our tokens, as the effect library reads a palette
const palette = { bg: "#F4F0EA", surface: "#FFFFFF", ink: "#161B22", muted: "#6B6F76", accent: "#4338F5", accentInk: "#FFFFFF" };

function Fx({ id }: { id: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live: { destroy(): void } | undefined;
    let gone = false;
    const src = "/fx/fx.js";
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src).then(async (m) => {
      if (gone || !el.current) return;
      // calm where the headline sits, so the effect stays quiet under the words
      live = await m.mount(el.current, id, { palette, seed: 1219, params: { calmX: 0.25, calmY: 0.5 } });
      if (gone) live?.destroy();
    });
    return () => {
      gone = true;
      live?.destroy();
    };
  }, [id]);
  return <div ref={el} className="absolute inset-0 isolate" />;
}

function useGround(): [Ground, (g: Ground) => void, boolean] {
  const [g, setG] = useState<Ground>("ribbon");
  const [picking, setPicking] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("bg");
    // read after mount so the page stays static; the server renders the default ribbon
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q && grounds.some((x) => x.id === q)) setG(q as Ground);
    setPicking(q !== null);
  }, []);
  const set = (next: Ground) => {
    setG(next);
    const u = new URL(location.href);
    u.searchParams.set("bg", next);
    history.replaceState(null, "", u);
  };
  return [g, set, picking];
}

// behind the hero: the ground fades out on the left so the headline sits on plain paper
export function HeroField({ children }: { children: ReactNode }) {
  const [g, set, picking] = useGround();
  return (
    <div className="relative isolate">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_right,transparent_10%,black_60%)] max-lg:[mask-image:linear-gradient(to_bottom,transparent_35%,black_80%)]"
      >
        {g === "ribbon" ? <Ribbon angle={-0.55} x={0.42} y={0.02} className="opacity-45" /> : g === "none" ? null : <Fx key={g} id={g} />}
      </div>
      {children}
      {picking && (
        <div className="glass fixed inset-x-3 bottom-4 z-[80] mx-auto flex max-w-max flex-wrap justify-center gap-1 rounded-[22px] p-1.5 shadow-float">
          {grounds.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={g === x.id}
              onClick={() => set(x.id)}
              className={`h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] transition-colors ${g === x.id ? "bg-ink text-white" : "text-ink/80 hover:bg-ink/5"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// under the close: the same ribbon, low across the dark card, so the page ends where it began
export function CloseGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_bottom,transparent_50%,black_90%)]">
      <Ribbon angle={-0.18} x={0} y={-0.46} pale="--ocean-light" />
    </div>
  );
}
