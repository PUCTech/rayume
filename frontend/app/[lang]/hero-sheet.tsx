"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Mark } from "./logo";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";
import { reducedMotion } from "@/lib/motion";

const text = copy({
  en: {
    alt: "Lucas Mendes's resume, with one bullet being rewritten",
    rewrite: "Made the main dashboard 3.5x faster (3.8 s to 1.1 s median) with cursor pagination and Redis caching.",
    replace: "Replace in resume",
  },
  "pt-BR": {
    alt: "O currículo de Lucas Mendes, com um tópico sendo reescrito",
    rewrite: "Deixou o painel principal 3,5x mais rápido (mediana de 3,8 s para 1,1 s) com paginação por cursor e cache no Redis.",
    replace: "Trocar no currículo",
  },
});

// The landing's one loud moment: a real render on the blue table, one bullet picked out, and Rayume's rewrite typed
// in once beside it. Placed in % of the render so it scales with the sheet. Reduced motion shows the finished line.
export function HeroSheet() {
  const t = text[useLang()];
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reducedMotion()) return setShown(t.rewrite.length);
    let i = 0;
    let id = 0;
    const start = window.setTimeout(function tick() {
      i += 2;
      setShown(i);
      if (i < t.rewrite.length) id = window.setTimeout(tick, 22);
    }, 900);
    return () => (window.clearTimeout(start), window.clearTimeout(id));
  }, [t.rewrite]);

  const done = shown >= t.rewrite.length;
  return (
    <figure className="relative mx-auto w-full max-w-[34rem]">
      <div className="relative aspect-[8.5/11] overflow-hidden rounded-xl bg-white shadow-[0_40px_80px_-40px_rgb(10_6_90/0.7)]">
        <Image src="/resumes/classic.png" alt={t.alt} fill priority sizes="(min-width: 1024px) 544px, 100vw" className="object-cover" />
        <span aria-hidden className="absolute left-[5%] top-[16.25%] h-[2%] w-[90%] rounded-[3px] bg-accent/10 ring-2 ring-accent/60" />
      </div>
      <figcaption
        aria-live="off"
        className="absolute -bottom-8 left-4 right-4 rounded-2xl bg-paper p-4 text-[14px] leading-relaxed text-navy shadow-float sm:left-auto sm:-right-8 sm:w-[80%] lg:-left-16 lg:right-auto"
      >
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-6 place-items-center rounded-full bg-accent-deep text-white">
            <Mark className="h-3.5 w-auto" />
          </span>
          Rayume
        </span>
        {/* the full line holds the space, so the card doesn't grow while it types */}
        <span className="relative mt-2 block">
          <span className="invisible">{t.rewrite}</span>
          <span className="absolute inset-0">
            {t.rewrite.slice(0, shown)}
            {!done && <span aria-hidden className="ml-px inline-block h-[1.1em] w-px translate-y-[0.2em] bg-navy" />}
          </span>
        </span>
        <span className={`mt-3 inline-block rounded-full bg-accent-deep px-3 py-1 text-[12px] font-medium text-white transition duration-300 ${done ? "opacity-100" : "translate-y-1 opacity-0"}`}>
          {t.replace}
        </span>
      </figcaption>
    </figure>
  );
}
