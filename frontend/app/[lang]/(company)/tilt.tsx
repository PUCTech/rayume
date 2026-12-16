"use client";

import { useRef, type ReactNode } from "react";
import { reducedMotion } from "@/lib/motion";

// The pile answers a fine pointer: the letter's shadow swings away from it and the sheets underneath drift, so the
// stack reads as layers.
// Touch and reduced motion get the sheet lying still (the CSS vars stay 0).
// The About page's team cards use it too: --tx/--ty lean each card and move its light (letter.css).
export function Tilt({ className = "", children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const set = (x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      ref.current?.style.setProperty("--tx", x.toFixed(3));
      ref.current?.style.setProperty("--ty", y.toFixed(3));
    });
  };

  return (
    <div
      ref={ref}
      className={`letter-tilt ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reducedMotion()) return;
        const r = e.currentTarget.getBoundingClientRect();
        // -1 to 1 from the sheet's centre; the height is long, so only the visible part of it counts
        const top = Math.max(r.top, 0);
        const bottom = Math.min(r.bottom, innerHeight);
        set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - top) / Math.max(bottom - top, 1)) * 2 - 1);
      }}
      onPointerLeave={() => set(0, 0)}
    >
      {children}
    </div>
  );
}
