"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { Section, ease, keepLast, useStill } from "@/components/site";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { BrandLogo } from "../brand-logo";
import { Place, Plush } from "../sewn";
import { Face } from "../band";
import { REST } from "../loop";
import { job, person, story } from "../story";
import { versions, vtex } from "../hero/versions";

const text = copy({
  en: {
    title: "One Master\u00a0Resume becomes a version for every job.",
    lead: "Each version keeps the same facts and changes the words, so the post's own terms come first. Your Master Resume never changes.",
    group: "Tailor Lucas's resume to a job",
    master: "Master Resume",
    experience: "Experience",
    skills: "Skills",
    education: "Education",
  },
  "pt-BR": {
    title: "Um currículo mestre vira uma versão para cada vaga.",
    lead: "Cada versão mantém os mesmos fatos e muda as palavras, para os termos da vaga virem primeiro. O seu currículo mestre não muda.",
    group: "Adaptar o currículo do Lucas a uma vaga",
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

// The resume rewritten in place for each job: pick one and its bullets reword and reorder, its words light up, and
// the company's colour dissolves through the header. A pick stops the tour; reduced motion shows Nubank's version.
export function Tailor() {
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
    <Section id="tailoring" labelledBy="tailor-title">
      <div ref={root} className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <h2 id="tailor-title" className="max-w-[18ch] font-heading text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em]">
            {keepLast(t.title)}
          </h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.6] text-ink/70">{keepLast(t.lead)}</p>

          <div role="group" aria-label={t.group} className="mt-7 flex flex-wrap gap-2 lg:mt-9 lg:gap-2.5">
            {all.map((ver, i) => {
              const on = i === at;
              return (
                <button
                  key={ver.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(i)}
                  className={`relative inline-flex h-12 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-4 text-[14px] font-medium outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-[0.96] sm:px-5 sm:text-[15px] ${
                    on ? "bg-ink text-on-ink" : "bg-surface text-ink shadow-card hover:-translate-y-0.5"
                  }`}
                >
                  {/* how long until the tour moves on */}
                  {on && touring && (
                    <motion.span
                      key={`${stop}-${seen}`}
                      aria-hidden
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: seen ? 1 : 0 }}
                      transition={{ duration: HOLD[stop] / 1000, ease: "linear" }}
                      className="absolute inset-0 origin-left bg-on-ink/15"
                    />
                  )}
                  <span data-theme="light" className="relative grid size-6 place-items-center rounded-full bg-white">
                    {ver.company ? <BrandLogo src={ver.company.logo} color={ver.company.brand} size={14} /> : <Mark className="h-3 w-auto text-accent-deep" />}
                  </span>
                  <span className="relative">{ver.company?.name ?? t.master}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative isolate overflow-hidden rounded-[32px] bg-tint px-4 pb-24 pt-8 sm:px-12 sm:py-12 lg:col-span-7">
          <Place hills={color} sky="#ffe3c2" />
          {/* always light, like the PDF */}
          <article data-theme="light" className="relative mx-auto max-w-[520px] overflow-hidden rounded-[28px] bg-white pb-7 text-ink shadow-float sm:pb-9 lg:-rotate-1 lg:transition-transform lg:duration-500 lg:hover:rotate-0 motion-reduce:transform-none">
            {/* a felt label, hemmed */}
            <div style={{ backgroundColor: color }} className="relative h-20 transition-colors duration-500 sm:h-24">
              <span aria-hidden className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-white/50" />
            </div>
            <div className="relative px-6 sm:px-9">
              <span aria-hidden style={{ backgroundColor: color }} className="absolute -top-9 grid size-[72px] place-items-center rounded-[24px] ring-[5px] ring-white transition-colors duration-500">
                <Face className="size-11 text-white" />
              </span>
              <h3 className="pt-13 font-heading text-[30px] leading-none tracking-[-0.02em] sm:text-[36px]">{person.name}</h3>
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
            </div>
          </article>
          <Plush who="pipa" className="absolute -bottom-3 right-0 w-28 sm:bottom-1 sm:right-3 sm:w-40" />
        </div>
      </div>
    </Section>
  );
}

const Head = ({ color, children }: { color: string; children: ReactNode }) => (
  <p style={{ color: `color-mix(in oklab, ${color} 82%, black)` }} className="mt-6 font-heading text-[19px] leading-none tracking-[-0.01em] transition-colors duration-500">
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
