"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { reducedMotion } from "@/lib/motion";
import { softwareGL, useDark } from "../backdrop";
import type { WorldOptions, World as Live } from "./world";

const PHONE = "(max-width: 767px)";
const onPhone = (cb: () => void) => {
  const q = matchMedia(PHONE);
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};

type Scene = Pick<WorldOptions, "cast" | "tall" | "floor">;

// The dithered world (world.ts) as a background: it fills its positioned parent and listens to it, so the whole
// section is the playground while links and buttons keep working. It loads after the page is up, stops off screen, and
// holds one still frame for reduced motion or a computer without a graphics card. Without WebGL the sky's colour stays.
export function World({ desktop, phone, night = false, melt = false }: { desktop: Scene; phone: Scene; night?: boolean; melt?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const small = useSyncExternalStore(onPhone, () => matchMedia(PHONE).matches, () => false);
  const dark = useDark() || night;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const still = reducedMotion() || softwareGL();
    let world: Live | undefined;
    let gone = false;

    const local = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const busy = (e: Event) => !!(e.target as Element).closest("a, button, input");
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      host.style.cursor = world?.point(...local(e), !busy(e)) ? "pointer" : "";
    };
    const leave = () => world?.point(0, 0, false);
    const click = (e: MouseEvent) => {
      // not a click that was selecting text
      if (!busy(e) && !String(getSelection())) world?.click(...local(e));
    };
    const sized = new ResizeObserver(() => world?.resize());
    const inView = new IntersectionObserver(([e]) => world?.run(e.isIntersecting));

    // three.js and a WebGL context only when the section is about to show
    const load = () => import("./world")
      .then(({ mount }) => {
        if (gone) return;
        world = mount(canvas, { ...(small ? phone : desktop), cell: Math.max(1, Math.floor(devicePixelRatio * 1.5)) / devicePixelRatio, night: dark, melt, still }, () => setReady(false));
        sized.observe(host);
        inView.observe(canvas);
        if (!still) {
          host.addEventListener("pointermove", move);
          host.addEventListener("pointerleave", leave);
          host.addEventListener("click", click);
        }
        setReady(true);
      })
      .catch(() => {}); // no world is still a page
    const near = new IntersectionObserver(([e]) => e.isIntersecting && (near.disconnect(), void load()), { rootMargin: "600px" });
    near.observe(host);
    return () => {
      gone = true;
      near.disconnect();
      sized.disconnect();
      inView.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("click", click);
      host.style.cursor = "";
      world?.destroy();
    };
  }, [small, dark, melt, desktop, phone]);

  return <canvas key={`${small}${dark}`} ref={ref} aria-hidden style={{ imageRendering: "pixelated" }} className={`pointer-events-none absolute left-0 top-0 -z-10 size-full max-w-none transition-opacity duration-700 motion-reduce:transition-none ${ready ? "" : "opacity-0"}`} />;
}
