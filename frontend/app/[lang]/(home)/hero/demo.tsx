"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { REST } from "../loop";
import { copy } from "@/lib/i18n";
import { useStill, ease } from "@/components/site";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { job, person, story } from "../story";
import { BrandLogo } from "../brand-logo";
import type { InStage } from "./hero";
import { latex } from "./latex-font";
import { versions } from "./versions";

export const pageWords = copy({
  en: {
    group: "Tailor Lucas's resume to a job",
    master: "Master",
    masterLong: "Master Resume",
    experience: "Experience",
    skills: "Skills",
    education: "Education",
    city: "São Paulo, Brazil",
  },
  "pt-BR": {
    group: "Adaptar o currículo do Lucas a uma vaga",
    master: "Mestre",
    masterLong: "Currículo mestre",
    experience: "Experiência",
    skills: "Habilidades",
    education: "Formação",
    city: "São Paulo, Brasil",
  },
});

// marks the given keywords inside a line of text (also used by sections/versions.tsx)
export function Marked({ line, on, keys = job.keywords }: { line: string; on: boolean; keys?: readonly string[] }) {
  const parts = line.split(new RegExp(`(${keys.join("|")})`));
  return (
    <>
      {parts.map((p, i) =>
        keys.includes(p) ? (
          <span key={i} className={`-mx-[2px] whitespace-nowrap rounded-[3px] px-[2px] transition-colors duration-500 ${on ? "bg-tint text-accent-text" : ""}`}>
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

// The tour it plays on its own: the Master Resume, then Nubank (the landing's story), iFood, Stripe, and back to
// Nubank, which rests REST before the tour starts over. How long each stop holds, ms; the first lets the hero's
// entrance land.
const TOUR = [0, 1, 2, 3, 1];
const HOLD = [1900, 3300, 3300, 3300, REST];
const LATEX = latex.className;

// The hero's product moment (docs/design/references/hero.md): Lucas's resume as a typeset page, and a switcher of
// jobs floating on its top edge. Picking a job rewrites the same facts for it in place: bullets reword, reorder and
// reflow, and the job's words are marked. It tours the jobs while in view, rests on Nubank and loops; a click takes
// over. Reduced motion shows the Nubank version and switches without motion.
export function Demo({ stage }: { stage?: InStage }) {
  const lang = useLang();
  const t = pageWords[lang];
  const s = story[lang];
  const all = versions[lang];
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.2 });
  const still = useStill();
  const { away = false, onShow } = stage ?? {};
  const [stop, setStop] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const touring = picked === null && !still;
  const at = picked ?? (still ? 1 : TOUR[stop]);
  const v = all[at];
  const marked = at > 0;

  useEffect(() => {
    if (!touring || !seen || away) return;
    const id = window.setTimeout(() => setStop((n) => (n + 1) % TOUR.length), HOLD[stop]);
    return () => window.clearTimeout(id);
  }, [touring, seen, away, stop]);
  useEffect(() => onShow?.(at), [at, onShow]);

  // the job's own skills first, marked
  const skills = marked ? [...v.keys.filter((k) => job.keywords.includes(k)), ...job.keywords.filter((k) => !v.keys.includes(k))] : job.keywords;

  return (
    <div ref={root} className="relative">
      {/* the switcher floats on the page's top edge */}
      <div className="relative z-10 flex justify-center px-2">
        <div role="group" aria-label={t.group} data-theme="light" className="glass flex [html[data-theme=dark]_&]:bg-white/80 items-center gap-0.5 rounded-full p-1 shadow-float">
          {all.map((ver, i) => {
            const on = i === at;
            return (
              <button
                key={ver.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(i)}
                className={`relative inline-flex h-11 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent-text sm:px-3.5 sm:text-[14px] ${
                  on ? "text-ink" : "text-ink/70 hover:text-ink active:scale-[0.97]"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="hero-job"
                    transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                    className="absolute inset-0 overflow-hidden rounded-full bg-surface shadow-card"
                  >
                    {/* how long until the tour moves on */}
                    {touring && (
                      <motion.span
                        key={`${stop}-${seen}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: seen ? 1 : 0 }}
                        transition={{ duration: HOLD[stop] / 1000, ease: "linear" }}
                        className="absolute inset-x-3 bottom-1 h-[2px] origin-left rounded-full bg-accent/40"
                      />
                    )}
                  </motion.span>
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {ver.company ? (
                    <BrandLogo src={ver.company.logo} color={ver.company.brand} size={14} />
                  ) : (
                    <Mark className="h-3.5 w-auto text-accent-deep" />
                  )}
                  {ver.company?.name ?? (
                    <>
                      {/* the short label where the page is narrow: phones, and beside the headline below xl */}
                      <span className="sm:max-lg:hidden xl:hidden">{t.master}</span>
                      <span className="max-sm:hidden lg:max-xl:hidden">{t.masterLong}</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* the page itself: always paper-white, like the PDF */}
      <div ref={stage?.page} data-theme="light" className={`-mt-[26px] transition-opacity duration-300 ${stage?.ready ? "opacity-0" : ""} rounded-[6px] bg-white px-6 pb-10 pt-12 text-ink shadow-float sm:px-9 sm:pt-14 lg:aspect-[1/1.25]`}>
        <p className={`${LATEX} text-center text-[22px] leading-none tracking-[0.08em] sm:text-[26px]`}>LUCAS MENDES</p>
        <p className="mt-2 text-center text-[11px] text-ink/70 sm:text-[12px]">
          <span className="max-sm:hidden lg:max-xl:hidden">{t.city} · </span>{person.email} · {person.github}
        </p>

        <p className={`${LATEX} mt-5 border-b border-ink/20 pb-1 text-[14px] tracking-[0.04em]`}>{t.experience}</p>
        <p className="mt-2.5 text-[12.5px] font-medium sm:text-[13px]">{s.employer}</p>
        <ul className="mt-2 space-y-1.5">
          {v.bullets.map((b, i) => (
            <motion.li
              key={b.id}
              layout={still ? false : "position"}
              transition={{ duration: 0.6, ease }}
              className="flex gap-2.5 text-[12.5px] leading-[1.5] sm:text-[13px]"
            >
              <span aria-hidden className="mt-[8px] size-[3px] shrink-0 rounded-full bg-ink/60" />
              <span className="grid min-w-0 flex-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={b.text}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3, transition: { duration: still ? 0 : 0.16, delay: still ? 0 : i * 0.09 } }}
                    transition={still ? { duration: 0 } : { duration: 0.45, delay: 0.2 + i * 0.09, ease }}
                    className="[grid-area:1/1]"
                  >
                    <Marked line={b.text} on={marked} keys={v.keys} />
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.li>
          ))}
        </ul>

        <p className={`${LATEX} mt-5 border-b border-ink/20 pb-1 text-[14px] tracking-[0.04em]`}>{t.skills}</p>
        <p className="mt-2.5 flex flex-wrap gap-x-1 text-[12.5px] sm:text-[13px]">
          {skills.map((k, i) => (
            <motion.span key={k} layout={still ? false : "position"} transition={{ duration: 0.6, ease }} className="inline-block">
              <span className={`-mx-[2px] whitespace-nowrap rounded-[3px] px-[2px] transition-colors duration-500 ${marked && v.keys.includes(k) ? "bg-tint text-accent-text" : ""}`}>{k}</span>
              {i < skills.length - 1 ? "," : ""}
            </motion.span>
          ))}
        </p>

        <p className={`${LATEX} mt-5 border-b border-ink/20 pb-1 text-[14px] tracking-[0.04em]`}>{t.education}</p>
        <p className="mt-2.5 text-[12.5px] sm:text-[13px]">{s.degree}</p>
      </div>
    </div>
  );
}
