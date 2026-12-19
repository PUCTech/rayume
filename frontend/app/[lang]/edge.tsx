"use client";

import { useEffect } from "react";

// Safari 26 on iPhone paints the bars around the page (the status bar by the island, the toolbar at the bottom) in
// the page's background colour, read live from <html>/<body>, not from theme-color. A page whose top isn't paper
// (the landing's water, sign in on the pool) names its edge colour here so the bars continue the page instead of
// cutting it with a strip of paper. An effect, not a stylesheet: a route Next keeps hidden in the background must
// stop colouring the bars, and an effect's cleanup runs when it hides.
export function Edge({ color }: { color: string }) {
  useEffect(() => {
    const els = [document.documentElement, document.body];
    els.forEach((el) => el.style.setProperty("background-color", color));
    return () => els.forEach((el) => el.style.removeProperty("background-color"));
  }, [color]);
  return null;
}
