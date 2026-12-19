"use client";

import { useEffect } from "react";

export type EdgeName = "water" | "signup" | "quiet";

// Safari 26 on iPhone paints the bars around the page (the status bar by the island, the toolbar at the bottom) in
// the root background, read live, not from theme-color; the overscroll bounce past either end shows it too. A page
// whose top isn't paper names its edge here and globals.css colours <html> for it, per breakpoint where it
// changes. An effect, not a :has() stylesheet: Next keeps a visited route mounted but hidden, and the effect's
// cleanup runs when it hides.
export function Edge({ name }: { name: EdgeName }) {
  useEffect(() => {
    document.documentElement.dataset.edge = name;
    return () => {
      if (document.documentElement.dataset.edge === name) delete document.documentElement.dataset.edge;
    };
  }, [name]);
  return null;
}
