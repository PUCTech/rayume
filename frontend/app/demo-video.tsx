"use client";

import { useEffect, useRef } from "react";

// A muted product demo that plays only while on screen. With reduced motion it stays on the poster, with controls.
export function DemoVideo({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.controls = true;
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      aria-label={label}
      poster={`/demos/${name}-poster.jpg`}
      muted
      loop
      playsInline
      preload="metadata"
      className="aspect-[1440/900] w-full rounded-[28px] bg-surface object-cover shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/5"
    >
      <source src={`/demos/${name}.webm`} type="video/webm" />
      <source src={`/demos/${name}.mp4`} type="video/mp4" />
    </video>
  );
}
