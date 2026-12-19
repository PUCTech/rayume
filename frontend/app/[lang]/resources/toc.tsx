"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLang } from "../lang";
import { words } from "./words";

type Item = { id: string; title: string };

// px from the top of the viewport where a section counts as "being read": just under the sticky nav
const LINE = 140;

// The article's side contents (desktop) with the section being read marked, plus a thin reading progress bar
// across the top of the window. The bar follows the scroll directly; the marker springs from item to item
// (instant under reduced motion). Until it has been measured, the active link draws its own border instead.
// `minutes` (optional; /docs and /legal leave it out) adds how much reading is left under the heading.
export function Toc({ items, minutes }: { items: Item[]; minutes?: number }) {
  const w = words[useLang()];
  const onPage = w.onPage;
  const [left, setLeft] = useState(minutes);
  const [active, setActive] = useState(items[0]?.id);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [mark, setMark] = useState<{ top: number; height: number }>();

  // the active link's box, read again when the active section or the layout (wrapping titles) changes
  useLayoutEffect(() => {
    const measure = () => {
      const a = list.current?.querySelector<HTMLElement>("[aria-current]");
      if (a) setMark({ top: a.offsetTop, height: a.offsetHeight });
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [active]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const els = items.map((s) => document.getElementById(s.id)).filter((el) => el !== null);
      if (!els.length) return;
      let current = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= LINE) current = el.id;
      setActive(current);
      const top = els[0].getBoundingClientRect().top;
      const bottom = els[els.length - 1].getBoundingClientRect().bottom;
      const p = Math.min(1, Math.max(0, (window.innerHeight / 2 - top) / (bottom - top)));
      if (minutes) setLeft(Math.ceil(minutes * (1 - p)));
      if (bar.current) {
        bar.current.style.transform = `translateX(${(p - 1) * 100}%)`;
        bar.current.style.opacity = p > 0 ? "1" : "0";
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items, minutes]);

  return (
    <>
      <div aria-hidden className="fixed inset-x-0 top-0 z-50 h-0.5 print:hidden">
        {/* slid in rather than scaled, so its leading edge stays crisp */}
        <div
          ref={bar}
          className="relative h-full -translate-x-full bg-accent opacity-0"
        />
      </div>
      <nav aria-label={onPage} className="hidden lg:block print:hidden">
        <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto">
          <p className="text-[13px] font-medium text-ink">{onPage}</p>
          {left !== undefined && <p className="mt-1 text-[13px] tabular-nums text-ink/70">{w.minLeft(left)}</p>}
          <ol ref={list} className="relative mt-4 space-y-1 border-l border-ink/10 text-[13px] leading-snug">
            {mark && (
              <li
                aria-hidden
                className="absolute -left-px top-0 w-0.5 rounded-full bg-accent-text transition-[translate,height] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
                style={{ translate: `0 ${mark.top}px`, height: mark.height }}
              />
            )}
            {items.map((s) => {
              const on = s.id === active;
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    aria-current={on ? "location" : undefined}
                    className={`-ml-px block border-l py-1 pl-4 transition duration-200 hover:text-ink ${on ? `text-ink ${mark ? "border-transparent" : "border-accent-text"}` : "border-transparent text-ink/70"}`}
                  >
                    {s.title}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
    </>
  );
}
