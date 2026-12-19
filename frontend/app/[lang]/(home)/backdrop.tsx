"use client";

import type { ReactNode } from "react";
import { Ribbon } from "./ribbon";

// The landing's one piece of background art (docs/design/SYSTEM.md, Colour): the ultramarine ribbon, behind the
// hero's resume and again under the close. No patterns, no page-wide texture.

// behind the hero: the ribbon sweeps down from the top right, behind the resume, and runs off the edge; a fade on
// its left keeps the headline on plain paper
export function HeroField({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_right,transparent_8%,black_55%)] max-lg:[mask-image:linear-gradient(to_bottom,transparent_35%,black_80%)]">
        <Ribbon angle={-0.55} x={0.42} y={0.02} />
      </div>
      {children}
    </div>
  );
}

// under the close: the same ribbon, low across the dark card, so the page ends where it began
export function CloseGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-80 [mask-image:linear-gradient(to_bottom,transparent_50%,black_90%)]">
      <Ribbon angle={-0.18} x={0} y={-0.46} pale="--ocean-light" />
    </div>
  );
}
