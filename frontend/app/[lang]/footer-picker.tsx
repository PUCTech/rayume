"use client";

import { useEffect, useState } from "react";
import { Water, pool } from "./(home)/backdrop";

// shortcut: while a footer is chosen, ?footer=<id> shows one of the four (footer.tsx) and a picker floats at the
// bottom; the choice is a data attribute on <html> that globals.css ("Footer versions") reads. Remove once chosen.
const ids = ["wordmark", "water", "night", "letter"];

export function FooterPicker() {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("footer");
    // read after mount so the page stays static
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q !== null) setV(ids.includes(q) ? q : "wordmark");
  }, []);
  useEffect(() => {
    if (v) document.documentElement.dataset.footer = v;
  }, [v]);
  if (!v) return null;
  const pick = (next: string) => {
    setV(next);
    const u = new URL(location.href);
    u.searchParams.set("footer", next);
    history.replaceState(null, "", u);
  };
  return (
    <div className="glass fixed inset-x-3 bottom-4 z-[80] mx-auto flex max-w-max gap-1 rounded-full p-1.5 shadow-float">
      {ids.map((x) => (
        <button
          key={x}
          type="button"
          aria-pressed={v === x}
          onClick={() => pick(x)}
          className={`h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] capitalize transition-colors ${v === x ? "bg-ink text-white" : "text-ink/80 hover:bg-ink/5"}`}
        >
          {x}
        </button>
      ))}
    </div>
  );
}

// the hero's water, behind the "water" footer: drawn only when that version is the one on screen
export function FooterWater() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(document.documentElement.dataset.footer === "water");
    check();
    const o = new MutationObserver(check);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-footer"] });
    return () => o.disconnect();
  }, []);
  return on ? <Water palette={pool} params={{ calm: 0.7, calmX: 0.3, calmY: 0.35, intensity: 0.8, speed: 0.1, scale: 5 }} /> : null;
}
