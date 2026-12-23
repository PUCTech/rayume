"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import type { Who } from "../plush";
import { softwareGL, useDark } from "./backdrop";
import type { View } from "./sewn-stage";

// any CSS colour, tokens and color-mix included, as bytes
export function bytes(canvas: HTMLCanvasElement): [number, number, number, number] {
  const c = document.createElement("canvas").getContext("2d")!;
  c.fillStyle = getComputedStyle(canvas).color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data;
  return a ? [r, g, b, a] : [0, 0, 0, 0];
}

// The landing's boxes: each is a small sewn place in its own colours, with one ray living in it (sewn-stage.ts draws
// them, plush.ts makes them). They load as they come near and rest off screen; reduced motion and computers without a
// graphics card get a still picture, and without WebGL the box keeps its plain colour.
function useView(mount: (m: typeof import("./sewn-stage"), canvas: HTMLCanvasElement, still: boolean) => View, hills = "", sky = "") {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>();
  const make = useRef(mount);
  const dark = useDark();

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    let gone = false;
    let made: View | undefined;
    const sized = new ResizeObserver(() => made?.resize());
    const seen = new IntersectionObserver(([e]) => made && (made.visible = e.isIntersecting));
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      import("./sewn-stage")
        .then((m) => {
          if (gone) return;
          made = make.current(m, canvas, reducedMotion() || softwareGL());
          setView(made);
          sized.observe(host);
          seen.observe(canvas);
        })
        .catch(() => {}); // no rays is still a page
    }, { rootMargin: "500px" });
    near.observe(host);
    return () => {
      gone = true;
      for (const o of [near, sized, seen]) o.disconnect();
      made?.destroy();
    };
  }, []);

  // any CSS colour, tokens included, as the browser resolves it
  useEffect(() => {
    if (!view) return;
    const css = (color: string) => {
      ref.current!.style.color = color;
      return `rgb(${bytes(ref.current!).slice(0, 3).join(",")})`;
    };
    view.paint({ hills: css(hills), sky: css(sky), dark });
  }, [view, hills, sky, dark]);

  return { ref, ready: !!view };
}

const look = "pointer-events-none absolute left-0 top-0 max-w-none transition-opacity duration-700 motion-reduce:transition-none";

// words: the box has a title at its top left, so no cloud goes behind it, nor the sun on a phone
export function Place({ hills, sky, sun = [0.92, 0.84], words = false }: { hills: string; sky: string; sun?: [number, number]; words?: boolean }) {
  const { ref, ready } = useView((m, canvas, still) => m.mountPlace(canvas, sun, words, still), hills, sky);
  return <canvas ref={ref} aria-hidden style={{ imageRendering: "pixelated" }} className={`${look} -z-10 ${ready ? "" : "opacity-0"}`} />;
}

// give it a place and a width; it's as tall as it is wide
export function Plush({ who, className }: { who: Who; className: string }) {
  const { ref, ready } = useView((m, canvas, still) => m.mountRay(canvas, who, still));
  return (
    <div aria-hidden className={`pointer-events-none aspect-square ${className}`}>
      <canvas ref={ref} style={{ imageRendering: "pixelated" }} className={`${look} ${ready ? "" : "opacity-0"}`} />
    </div>
  );
}
