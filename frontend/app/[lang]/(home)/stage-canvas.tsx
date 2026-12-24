"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { softwareGL } from "./backdrop";

const pieces = {
  peel: () => import("./hero/peel").then((m) => m.peel),
  sky: () => import("./hero/skies").then((m) => m.sky),
  skyWide: () => import("./hero/skies").then((m) => m.skyWide),
  skyPlain: () => import("./hero/skies").then((m) => m.skyPlain),
  field: () => import("./hero/field").then((m) => m.field),
  play: () => import("./hero/play").then((m) => m.play),
};

export function StageCanvas({ piece, mood, onLive, className = "" }: { piece: keyof typeof pieces; mood?: string; onLive?: () => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    let stop: (() => void) | undefined;
    let gone = false;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        Promise.all([import("./hero/stage"), pieces[piece]()])
          .then(([m, build]) => {
            if (gone) return;
            stop = m.stage(canvas, canvas.closest("section") ?? canvas, reducedMotion() || softwareGL(), build);
            setLive(true);
          })
          .catch(() => {});
      },
      { rootMargin: "500px" },
    );
    near.observe(canvas);
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
    };
  }, [piece]);
  useEffect(() => {
    if (live) ref.current?.dispatchEvent(new Event("mood"));
  }, [live, mood]);
  useEffect(() => {
    if (live) onLive?.();
  }, [live, onLive]);

  return <canvas ref={ref} aria-hidden data-mood={mood} data-live={live || undefined} className={`block transition-opacity duration-700 motion-reduce:transition-none ${live ? "" : "opacity-0"} ${className}`} />;
}
