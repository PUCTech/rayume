"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { softwareGL, useDark } from "../(home)/backdrop";
import { bytes } from "../(home)/sewn";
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
      const lift = box.width >= 640 ? 26 : 16;
      // the picked ray floats about 2.65 of its half wingspans high, inside the empty top of its label
      const label = host.querySelector("label")!.getBoundingClientRect();
      const big = Math.min(98, (spots[0].top - label.top - lift) / 2.65);
      return { at: spots.map((r) => r.left + r.width / 2 - box.left), ground: spots[0].top - box.top - lift, small: Math.min(spots[0].width * 0.44, big * 0.66), big };
    };
    // the canvas's own text colour is the ground, so the browser resolves the token
    const colors = () => ({ dark, ground: `rgb(${bytes(canvas).slice(0, 3).join(",")})` });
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

  return <canvas key={String(dark)} ref={ref} aria-hidden style={{ color: "var(--color-paper)", imageRendering: "pixelated" }} className={`pointer-events-none absolute left-0 top-0 -z-10 size-full max-w-none transition-opacity duration-700 motion-reduce:transition-none ${ready ? "" : "opacity-0"}`} />;
}
