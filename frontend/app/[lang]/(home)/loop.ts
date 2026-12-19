"use client";

import { useEffect, useState } from "react";

// How long a landing demo rests on its finished frame before it plays again (the user asked for 3 to 5 s).
export const REST = 4000;

// Replays a demo that otherwise plays once: `ms` after it starts (its length plus REST) the cycle goes up, and the
// demo restarts from the top, keyed on the cycle. It only counts while `on` (on screen, motion allowed, nobody
// has taken over), so a demo scrolled away holds its last frame and picks up again when it comes back.
export function useLoop(on: boolean, ms: number) {
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = window.setTimeout(() => setCycle((c) => c + 1), ms);
    return () => window.clearTimeout(id);
  }, [on, ms, cycle]);
  return cycle;
}
