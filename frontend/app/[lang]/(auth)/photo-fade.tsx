"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";

// The auth photo, eased in over its own blurred preview once it has loaded. next/image's blur placeholder
// swaps to the sharp photo in one frame, which flashes on a slow load; here the preview stays put under the
// photo and the photo fades in on top. The server renders it visible, so a slow script never holds a loaded
// photo back: it's hidden only once React runs and finds it still loading, before that frame is painted.
export function PhotoFade({ src, alt, sizes, className }: { src: StaticImageData; alt: string; sizes: string; className: string }) {
  const ref = useRef<HTMLImageElement>(null);
  // idle: as rendered (visible); hidden: still loading when React ran, cut to clear; shown: loaded, fading in
  const [phase, setPhase] = useState<"idle" | "hidden" | "shown">("idle");

  useLayoutEffect(() => {
    if (!ref.current?.complete) setPhase("hidden");
  }, []);

  return (
    <>
      {/* the preview: Next's tiny blurred copy, scaled up so the blur's soft edge stays outside the frame */}
      <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center blur-2xl" style={{ backgroundImage: `url(${src.blurDataURL})` }} />
      <Image
        ref={ref}
        src={src}
        alt={alt}
        fill
        priority
        sizes={sizes}
        onLoad={() => setPhase((p) => (p === "hidden" ? "shown" : p))}
        className={`object-cover ${className} ${phase === "hidden" ? "opacity-0" : "opacity-100"} ${phase === "shown" ? "transition-opacity duration-700 ease-out motion-reduce:transition-none" : ""}`}
      />
    </>
  );
}
