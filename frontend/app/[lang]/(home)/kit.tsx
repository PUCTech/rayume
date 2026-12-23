"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, type Variants } from "motion/react";
import { Container, Reveal, ease, useStill } from "@/components/site";

export function Chapter({ id, labelledBy, className = "", children }: { id?: string; labelledBy: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`scroll-mt-28 py-14 lg:py-20 ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}

export function Statement({ id, children, rest, inline = false, className = "" }: { id: string; children: ReactNode; rest?: ReactNode; inline?: boolean; className?: string }) {
  return (
    <Reveal as="h2" id={id} className={`max-w-[26ch] font-heading text-[28px] leading-[1.14] tracking-[-0.03em] sm:max-w-[34ch] md:text-[40px] md:leading-[1.1] md:tracking-[-0.035em] ${className}`}>
      <span className={inline ? "" : "md:block"}>{children}</span> {rest && <span className="text-ink/60">{rest}</span>}
    </Reveal>
  );
}

export function Note({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <p className={`text-[16px] leading-6 text-ink/65 ${className}`}>
      <span className="font-medium text-ink">{title}</span> {children}
    </p>
  );
}

export function useSteps<T extends HTMLElement>(holds: number[], end = holds.length - 1) {
  const ref = useRef<T>(null);
  const still = useStill();
  const seen = useInView(ref, { amount: 0.3 });
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const running = seen && !still && !held;
  const wait = holds[step];
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % holds.length), wait);
    return () => window.clearTimeout(id);
  }, [running, step, wait, holds.length]);
  const pick = (i: number) => {
    setHeld(true);
    setStep(i);
  };
  return { ref, still, running, held, step: still && !held ? end : step, pick };
}

export function Typed({ text, on, still, ms = 34 }: { text: string; on: boolean; still: boolean; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const at = on ? Math.floor((performance.now() - start) / ms) : 0;
      setN(Math.min(text.length, at));
      if (!on || at >= text.length) window.clearInterval(id);
    }, ms);
    return () => window.clearInterval(id);
  }, [text, on, still, ms]);
  const at = still ? text.length : n;
  return (
    <>
      {text.slice(0, at)}
      {!still && on && <span aria-hidden className="-mr-[2px] inline-block h-[1.05em] w-[2px] translate-y-[0.18em] animate-pulse bg-accent-deep" />}
      <span className="opacity-0">{text.slice(at)}</span>
    </>
  );
}

const bare = (w: string) => w.replace(/[.,;:]+$/, "");

export function Morph({ text, keys = [], color, still, quick = false }: { text: string; keys?: readonly string[]; color?: string; still: boolean; quick?: boolean }) {
  const marks = new Set(keys.flatMap((k) => k.split(" ")));
  const words = text.split(" ");
  const gap = quick ? 0.008 : 0.026;
  const word: Variants = {
    out: { opacity: 0, filter: "blur(5px)" },
    in: (i: number) => ({ opacity: 1, filter: "blur(0px)", transition: still ? { duration: 0 } : { duration: 0.42, delay: 0.24 + i * gap, ease } }),
    gone: (i: number) => ({ opacity: 0, filter: "blur(5px)", transition: still ? { duration: 0 } : { duration: 0.2, delay: i * gap * 0.4 } }),
  };
  return (
    <span className="grid">
      <AnimatePresence initial={false}>
        <motion.span key={text} initial="out" animate="in" exit="gone" className="[grid-area:1/1]">
          {words.map((w, i) => (
            <motion.span key={i} custom={i} variants={word} style={marks.has(bare(w)) && color ? { color } : undefined} className="inline-block whitespace-pre">
              {w + (i < words.length - 1 ? " " : "")}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
