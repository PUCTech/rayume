"use client";

import { useEffect, useRef } from "react";
import { getImageProps } from "next/image";
import { reducedMotion } from "@/lib/motion";

// A muted product demo that plays only while on screen. With reduced motion it stays on the poster, with controls.
export function DemoVideo({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reducedMotion()) {
      v.controls = true;
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, []);

  // the poster through the image optimizer: WebP at its own 1440 px is a fraction of the 200+ KB JPEG
  const poster = getImageProps({ src: `/demos/${name}-poster.jpg`, alt: "", width: 1440, height: 900 }).props.src;

  return (
    <video
      ref={ref}
      aria-label={label}
      poster={poster}
      muted
      loop
      playsInline
      // nothing until it's on screen: play() loads it then (the poster covers the wait)
      preload="none"
      className="aspect-[1440/900] w-full rounded-[28px] bg-surface object-cover shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/5"
    >
      <source src={`/demos/${name}.webm`} type="video/webm" />
      <source src={`/demos/${name}.mp4`} type="video/mp4" />
    </video>
  );
}
