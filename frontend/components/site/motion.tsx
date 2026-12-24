"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { reducedMotion } from "@/lib/motion";

// One motion vocabulary for every page (docs/design/SYSTEM.md, Motion).
export const ease = [0.22, 1, 0.36, 1] as const;
const noop = () => () => {};

// The site's Reduce motion choice (or the device's); false while rendering on the server.
export const useStill = () => useSyncExternalStore(noop, reducedMotion, () => false);

type Tag = "div" | "li" | "section" | "article" | "p" | "span" | "h2" | "figure" | "ul" | "ol";

// Fades in with a 14px rise the first time it scrolls into view. Always the same element, so reduced motion and
// hydration land on the finished frame (never a stranded opacity 0).
export function Reveal({
  children,
  delay = 0,
  y = 14,
  as = "div",
  className = "",
  id,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  as?: Tag;
  className?: string;
  id?: string;
}) {
  const still = useStill();
  const M = motion[as];
  return (
    <M
      id={id}
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={still ? { duration: 0 } : { duration: 0.7, delay, ease }}
    >
      {children}
    </M>
  );
}

// A row or list whose items arrive 80ms apart; wrap each child in <StaggerItem>.
export function Stagger({ children, as = "div", className = "", gap = 0.08 }: { children: ReactNode; as?: Tag; className?: string; gap?: number }) {
  const still = useStill();
  const M = motion[as];
  return (
    <M
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.15 }}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: still ? 0 : gap } } }}
    >
      {children}
    </M>
  );
}

export function StaggerItem({ children, as = "div", className = "" }: { children: ReactNode; as?: Tag; className?: string }) {
  const still = useStill();
  const M = motion[as];
  return (
    <M
      className={className}
      variants={{ hidden: { opacity: 0, y: 14 }, shown: { opacity: 1, y: 0, transition: still ? { duration: 0 } : { duration: 0.6, ease } } }}
    >
      {children}
    </M>
  );
}

// A number that counts to its value when it first scrolls into view (and again when the value changes).
export function Counter({ to, from = 0, decimals = 0, suffix = "", prefix = "", lang, className = "" }: { to: number; from?: number; decimals?: number; suffix?: string; prefix?: string; lang?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const still = useStill();
  const [n, setN] = useState(from);
  useEffect(() => {
    if (!seen) return;
    if (still) {
      const id = requestAnimationFrame(() => setN(to));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1000);
      setN(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [seen, still, to, from]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {lang ? Number(n.toFixed(decimals)).toLocaleString(lang) : n.toFixed(decimals)}
      {suffix}
    </span>
  );
}
