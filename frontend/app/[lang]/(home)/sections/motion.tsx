"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { reducedMotion } from "@/lib/motion";

const noop = () => () => {};
const ease = [0.22, 1, 0.36, 1] as const;

// The site's Reduce motion choice (or the device's); false on the server.
export const useStill = () => useSyncExternalStore(noop, reducedMotion, () => false);

// Rises into place the first time it scrolls into view; `delay` staggers siblings. Reduced motion: no movement.
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useStill();
  // one element either way, so hydration never strands the server's hidden first frame
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={still ? { duration: 0 } : { duration: 0.8, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

// A muted product clip that plays only while it's on screen, and not at all under reduced motion (its poster shows).
export function LoopVideo({ name, label, className = "" }: { name: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const seen = useInView(ref, { amount: 0.4 });
  const still = useStill();
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (seen && !still) v.play().catch(() => {});
    else v.pause();
  }, [seen, still]);
  return (
    <video ref={ref} aria-label={label} muted loop playsInline preload="metadata" poster={`/demos/${name}-poster.jpg`} className={className}>
      <source src={`/demos/${name}.webm`} type="video/webm" />
      <source src={`/demos/${name}.mp4`} type="video/mp4" />
    </video>
  );
}
