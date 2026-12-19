"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useStill } from "@/components/site";

// The landing's backdrops: texture that sits under the content and never competes with it. Everything here is
// aria-hidden, pointer-events-none and drawn with the accent and ink tokens.

// a baseline grid, like the lines a LaTeX page is set on: 28px rows, 112px columns
const grid = (c: string) =>
  `repeating-linear-gradient(to bottom, ${c} 0 1px, transparent 1px 28px), repeating-linear-gradient(to right, ${c} 0 1px, transparent 1px 112px)`;

// The hero's field: the faint grid (fading out to the edges), a slow ultramarine light drifting behind the resume,
// and a spotlight that follows the pointer and lights the grid under it. Wrap the hero in it.
export function HeroField({ children }: { children: ReactNode }) {
  const still = useStill();
  const spot = useRef<HTMLDivElement>(null);
  // CSS variables, not state: the pointer moves without re-rendering the hero
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse" || !spot.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    spot.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
    spot.current.style.setProperty("--my", `${e.clientY - r.top}px`);
    spot.current.style.opacity = "1";
  };
  const leave = () => {
    if (spot.current) spot.current.style.opacity = "0";
  };

  return (
    <div onPointerMove={move} onPointerLeave={leave} className="relative isolate">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: grid("color-mix(in oklab, var(--color-ink) 6%, transparent)"),
            maskImage: "radial-gradient(ellipse 60% 75% at 78% 45%, black 15%, transparent 72%)",
          }}
        />
        {/* the light: one soft ultramarine field and a paler one, drifting slowly behind the page */}
        <div className="absolute -right-[10%] top-[8%] h-[85%] w-[70%] animate-drift motion-reduce:animate-none">
          <div className="absolute inset-0 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-accent)_14%,transparent),transparent)]" />
          <div className="absolute -left-[25%] top-[30%] size-[70%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-sky)_90%,transparent),transparent)]" />
        </div>
        <div
          ref={spot}
          className="absolute inset-0 opacity-0 transition-opacity duration-500"
          style={{
            backgroundImage: `radial-gradient(circle 260px at var(--mx,50%) var(--my,50%), color-mix(in oklab, var(--color-accent) 7%, transparent), transparent), ${grid("color-mix(in oklab, var(--color-accent) 22%, transparent)")}`,
            maskImage: "radial-gradient(circle 220px at var(--mx,50%) var(--my,50%), black, transparent)",
          }}
        />
      </div>
      {children}
    </div>
  );
}

// Paper grain over the whole landing, as if it were printed: SVG noise at a few percent, multiplied in.
const noise =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
export function Grain() {
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] opacity-[0.07] mix-blend-multiply" style={{ backgroundImage: noise }} />;
}

// The close's night sky: a fine dot field fading up from the bottom, and ultramarine light rising under the words.
export function CloseGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(color-mix(in oklab, white 16%, transparent) 1px, transparent 1.5px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 100%, black, transparent 75%)",
        }}
      />
      <div className="absolute -bottom-[45%] left-1/2 h-[90%] w-[85%] -translate-x-1/2 animate-breathe bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-accent)_55%,transparent),transparent)] motion-reduce:animate-none" />
    </div>
  );
}
