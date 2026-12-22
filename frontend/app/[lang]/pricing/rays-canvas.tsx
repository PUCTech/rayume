"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { softwareGL, useDark } from "../(home)/backdrop";
import type { Rays as Live, Stage } from "./rays";

// The plush rays (rays.ts) behind the whole hero. It measures the month labels inside its parent, so each ray sits over
// its own month. It loads after the page is up and stops off screen; reduced motion and computers without a graphics
// card get one still frame per choice. Without WebGL the hero keeps its plain sky.
export function Rays({ months, over }: { months: number; over: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef<Live>(undefined);
  const dark = useDark();
  const [ready, setReady] = useState(false);
  const now = useRef({ months, over });

  useEffect(() => {
    now.current = { months, over };
    live.current?.set(now.current);
  }, [months, over]);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const still = reducedMotion() || softwareGL();
    let gone = false;

    const measure = (): Stage => {
      const box = host.getBoundingClientRect();
      const spots = [...host.querySelectorAll("[data-month]")].map((e) => e.getBoundingClientRect());
      const wide = box.width >= 640;
      return { at: spots.map((r) => r.left + r.width / 2 - box.left), ground: spots[0].top - box.top - (wide ? 34 : 22), small: spots[0].width * (wide ? 0.42 : 0.46), big: wide ? 98 : 64 };
    };
    const colors = () => {
      const css = getComputedStyle(document.documentElement);
      const [top, paper, accent] = ["--color-water-top", "--color-paper", "--color-accent"].map((v) => css.getPropertyValue(v).trim());
      return { top, paper, accent };
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (e.pointerType === "mouse") live.current?.point(e.clientX - r.left, e.clientY - r.top, true);
    };
    const leave = () => live.current?.point(0, 0, false);
    const sized = new ResizeObserver(() => live.current?.resize(measure(), colors()));
    const inView = new IntersectionObserver(([e]) => live.current?.run(e.isIntersecting));

    import("./rays")
      .then(({ mount }) => {
        if (gone) return;
        live.current = mount(canvas, measure(), colors(), still, () => setReady(false));
        live.current.set(now.current);
        sized.observe(host);
        inView.observe(canvas);
        if (!still) {
          host.addEventListener("pointermove", move);
          host.addEventListener("pointerleave", leave);
        }
        setReady(true);
      })
      .catch(() => {}); // no rays is still a page
    return () => {
      gone = true;
      sized.disconnect();
      inView.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      live.current?.destroy();
      live.current = undefined;
    };
  }, [dark]);

  return <canvas key={String(dark)} ref={ref} aria-hidden style={{ imageRendering: "pixelated" }} className={`pointer-events-none absolute left-0 top-0 -z-10 size-full max-w-none transition-opacity duration-700 motion-reduce:transition-none ${ready ? "" : "opacity-0"}`} />;
}
