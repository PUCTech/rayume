"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { reducedMotion } from "@/lib/motion";
import { Container } from "@/components/site";
import { softwareGL } from "../(home)/backdrop";
import { HeroText } from "../(home)/hero/hero";
import { SheetsLook } from "../sheets";

import Link from "next/link";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

export type Look = "peel" | "dots" | "ring";
const pieces = {
  peel: () => import("./peel").then((m) => m.peel),
  dots: () => import("./dots").then((m) => m.dots),
  ring: () => import("./ring").then((m) => m.ring),
};

export function LookHero({ look, onSale }: { look: Look; onSale: boolean }) {
  const area = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    Promise.all([import("./stage"), pieces[look]()])
      .then(([m, piece]) => {
        if (gone) return;
        stop = m.stage(ref.current!, area.current!, reducedMotion() || softwareGL(), piece);
        setLive(true);
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop?.();
    };
  }, [look]);

  const side = look === "peel";
  const canvas = (
    <canvas
      ref={ref}
      aria-hidden
      className={`block w-full transition-opacity duration-700 motion-reduce:transition-none ${live ? "" : "opacity-0"} ${
        side ? "h-[26rem] md:absolute md:inset-0 md:-z-10 md:h-full" : look === "ring" ? "-mt-6 h-[22rem] md:-mt-14 md:h-[36rem]" : "absolute inset-x-0 bottom-0 -z-10 h-full"
      } ${look === "ring" ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
    />
  );
  return (
    <section ref={area} aria-labelledby="hero-title" className="relative isolate -mt-20 overflow-hidden pt-20 sm:-mt-24 sm:pt-24">
      <Container className={side ? "w-full pb-6 pt-12 md:pb-44 md:pt-24 lg:pt-32" : `w-full pt-10 md:pt-12 ${look === "dots" ? "pb-[24rem] md:pb-[41rem]" : ""}`}>
        <HeroText onSale={onSale} center={!side} />
      </Container>
      {canvas}
    </section>
  );
}

const styles = { peel: { night: false, dots: false }, dots: { night: false, dots: true }, ring: { night: true, dots: false } };
export const LookArt = ({ look, children }: { look: Look; children: ReactNode }) => <SheetsLook value={styles[look]}>{children}</SheetsLook>;

const names = copy({
  en: { label: "Versions of this page", sweep: "Sweep", peel: "Peel", dots: "Dots", ring: "Ring" },
  "pt-BR": { label: "Versões desta página", sweep: "Leque", peel: "Folha", dots: "Pontos", ring: "Anel" },
});
export function Switcher({ look }: { look: Look }) {
  const t = names[useLang()];
  return (
    <nav aria-label={t.label} data-theme="light" className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit gap-1 rounded-full bg-white p-1 text-[14px] text-ink shadow-float">
      {(["sweep", "peel", "dots", "ring"] as const).map((l) => (
        <Link key={l} href={l === "sweep" ? "/" : `/looks/${l}`} aria-current={l === look ? "page" : undefined} className={`rounded-full px-3.5 py-2 ${l === look ? "bg-ink text-white" : "hover:bg-ink/[0.06]"}`}>
          {t[l]}
        </Link>
      ))}
    </nav>
  );
}
