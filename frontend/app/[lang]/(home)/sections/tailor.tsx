"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { CheckIcon } from "@phosphor-icons/react";
import { Container, ease, keepLast, useStill } from "@/components/site";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { Sheets } from "../../sheets";
import { BrandLogo } from "../brand-logo";
import { REST } from "../loop";
import { job, person, story } from "../story";
import { versions, vtex } from "../hero/versions";

const text = copy({
  en: {
    title: "One Master\u00a0Resume becomes a version for every job.",
    lead: "Each version keeps the same facts and changes the words, so the post's own terms come first. Your Master Resume never changes.",
    group: "Tailor Lucas's resume to a job",
    file: "Lucas Mendes",
    asks: "What the job asks for",
    base: "What every version starts from",
    master: "Master Resume",
    experience: "Experience",
    skills: "Skills",
    education: "Education",
  },
  "pt-BR": {
    title: "Um currículo mestre vira uma versão para cada vaga.",
    lead: "Cada versão mantém os mesmos fatos e muda as palavras, para os termos da vaga virem primeiro. O seu currículo mestre não muda.",
    group: "Adaptar o currículo do Lucas a uma vaga",
    file: "Lucas Mendes",
    asks: "O que a vaga pede",
    base: "De onde toda versão começa",
    master: "Currículo mestre",
    experience: "Experiência",
    skills: "Habilidades",
    education: "Formação",
  },
});

// It tours the jobs on its own (master, Nubank, iFood, Stripe, VTEX, back to Nubank), rests REST there and loops.
// How long each stop holds, ms.
const TOUR = [0, 1, 2, 3, 4, 1];
const HOLD = [2200, 3300, 3300, 3300, 3300, REST];
const RAYUME = "#4338f5";

// The app's window over the hero: the resume rewritten in place for each job. Pick one and its bullets reword and reorder,
// and its words light up in the company's colour. A pick stops the tour; reduced motion shows Nubank's version.
export function Tailor({ lift = true }: { lift?: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const all = [...versions[lang], vtex[lang]];
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.25 });
  const still = useStill();
  const [stop, setStop] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const touring = picked === null && !still;
  const at = picked ?? (still ? 1 : TOUR[stop]);
  const v = all[at];
  const marked = at > 0;
  const color = v.company?.brand ?? RAYUME;

  useEffect(() => {
    if (!touring || !seen) return;
    const id = window.setTimeout(() => setStop((n) => (n + 1) % TOUR.length), HOLD[stop]);
    return () => window.clearTimeout(id);
  }, [touring, seen, stop]);

  // the job's own skills first
  const skills = marked ? [...v.keys.filter((k) => job.keywords.includes(k)), ...job.keywords.filter((k) => !v.keys.includes(k))] : job.keywords;
  const move = still ? { duration: 0 } : { duration: 0.6, ease };

  return (
    <section id="tailoring" aria-labelledby="tailor-title" className={`relative z-10 scroll-mt-24 pb-16 lg:pb-24 ${lift ? "md:-mt-[19rem]" : "-mt-8 md:-mt-20"}`}>
      {lift && (
        <div aria-hidden className="absolute inset-x-0 -top-24 isolate -z-10 h-[30rem] md:hidden">
          <Sheets shape="low" />
        </div>
      )}
      <Container>
        <div ref={root} className="overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_10%,transparent),0_40px_80px_-32px_rgb(12_14_20/0.35)]">
          <div className="grid grid-cols-1 lg:grid-cols-[15.5rem_minmax(0,1fr)_15.5rem]">
            <div className="border-ink/10 max-lg:border-b lg:border-r">
              <p className="flex h-12 items-center gap-2.5 border-b border-ink/10 px-4 text-[14px] font-medium">
                <Mark className="h-4 w-auto" />
                {t.file}
              </p>
              <div role="group" aria-label={t.group} className="flex gap-1 overflow-x-auto p-2 [scrollbar-width:none] lg:flex-col">
                {all.map((ver, i) => {
                  const on = i === at;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPicked(i)}
                      className={`relative inline-flex h-11 shrink-0 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-lg px-3 text-[14px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent-text ${
                        on ? "bg-ink/[0.06] font-medium text-ink" : "text-ink/70 hover:bg-ink/[0.03] hover:text-ink"
                      }`}
                    >
                      {on && touring && (
                        <motion.span
                          key={`${stop}-${seen}`}
                          aria-hidden
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: seen ? 1 : 0 }}
                          transition={{ duration: HOLD[stop] / 1000, ease: "linear" }}
                          className="absolute inset-0 origin-left bg-ink/[0.04]"
                        />
                      )}
                      <span data-theme="light" className="relative grid size-6 place-items-center rounded-md bg-white shadow-card">
                        {ver.company ? <BrandLogo src={ver.company.logo} color={ver.company.brand} size={14} /> : <Mark className="h-3 w-auto text-accent-deep" />}
                      </span>
                      <span className="relative">{ver.company?.name ?? t.master}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-mist px-4 pt-5 sm:px-10 sm:pt-10">
              {/* always light, like the PDF */}
              <article data-theme="light" className="mx-auto h-full max-w-[560px] rounded-t-md bg-white px-6 pb-10 pt-8 text-ink shadow-float sm:px-10 sm:pt-10">
              <h3 className="font-heading text-[30px] leading-none tracking-[-0.02em] sm:text-[36px]">{person.name}</h3>
              <p className="mt-2 text-[13px] text-ink/70">
                {person.email} · {person.github}
              </p>

              <Head color={color}>{t.experience}</Head>
              <p className="mt-2 text-[14px] font-medium">{s.employer}</p>
              <ul className="mt-2 space-y-2">
                {v.bullets.map((b, i) => (
                  <motion.li key={b.id} layout={still ? false : "position"} transition={move} className="flex gap-2.5 text-[14px] leading-[1.5]">
                    <span aria-hidden style={{ backgroundColor: color }} className="mt-[7px] size-[7px] shrink-0 rounded-[2px] transition-colors duration-500" />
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
                          <Marked line={b.text} on={marked} keys={v.keys} color={color} />
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </motion.li>
                ))}
              </ul>

              <Head color={color}>{t.skills}</Head>
              <p className="mt-2.5 flex flex-wrap gap-1.5">
                {skills.map((k) => (
                  <motion.span
                    key={k}
                    layout={still ? false : "position"}
                    transition={move}
                    style={marked && v.keys.includes(k) ? { backgroundColor: color, color: "#fff" } : undefined}
                    className="rounded-full bg-ink/[0.06] px-3 py-1 text-[13px] font-medium transition-colors duration-500"
                  >
                    {k}
                  </motion.span>
                ))}
              </p>

              <Head color={color}>{t.education}</Head>
              <p className="mt-2 text-[14px]">{s.degree}</p>
              </article>
            </div>

            <div className="border-ink/10 p-5 max-lg:hidden lg:border-l">
              <p className="text-[13px] font-medium">{marked ? t.asks : t.base}</p>
              <ul className="mt-4 space-y-3 text-[14px]">
                {(marked ? v.keys : job.keywords).map((k, i) => (
                  <motion.li key={`${v.id}-${k}`} initial={still ? false : { opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.25 + i * 0.07, ease }} className="flex items-center gap-2.5">
                    <CheckIcon aria-hidden weight="bold" className={`size-3.5 ${marked ? "text-success" : "text-ink/40"}`} />
                    {k}
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-3 lg:mt-20">
          <h2 id="tailor-title" className="max-w-[34ch] font-heading text-[clamp(1.6rem,2.5vw,2.25rem)] leading-[1.16] tracking-[-0.035em]">
            {keepLast(t.title)} <span className="text-ink/60">{keepLast(t.lead)}</span>
          </h2>
        </div>
      </Container>
    </section>
  );
}

const Head = ({ color, children }: { color: string; children: ReactNode }) => (
  <p style={{ color: `color-mix(in oklab, ${color} 82%, black)` }} className="mt-6 text-[15px] font-semibold leading-none transition-colors duration-500">
    {children}
  </p>
);

// lights the job's words inside a line, in the job's colour
function Marked({ line, on, keys, color }: { line: string; on: boolean; keys: readonly string[]; color: string }) {
  return line.split(new RegExp(`(${keys.join("|")})`)).map((p, i) =>
    keys.includes(p) ? (
      <span
        key={i}
        style={on ? { backgroundColor: `color-mix(in oklab, ${color} 14%, white)`, color: `color-mix(in oklab, ${color} 80%, black)` } : undefined}
        className="-mx-[2px] rounded-[6px] px-[4px] font-medium transition-colors duration-500 [box-decoration-break:clone]"
      >
        {p}
      </span>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}
