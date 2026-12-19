"use client";

import { useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { REST, useLoop } from "../loop";
import { copy } from "@/lib/i18n";
import {
  Section,
  SectionHead,
  keepLast,
  useStill,
  ease,
} from "@/components/site";
import { useLang } from "../../lang";
import { Marked } from "../hero/demo";
import { job, otherJobs, person, story } from "../story";
import { BrandLogo } from "../brand-logo";

const text = copy({
  en: {
    title: "Then one Master\u00a0Resume becomes a version for every job.",
    lead: "Each version keeps the same facts and changes the words, so the post's own terms come first. Your Master Resume never changes.",
    master: "Master Resume",
    versions: "Versions",
    // the same three facts as story.master, reworded for each post; Nubank's are story.tailored
    others: {
      iFood: {
        role: "Backend Engineer",
        keys: ["event-driven", "reliability", "code review"],
        bullets: [
          "Built Go and PostgreSQL backend services for a scheduling platform",
          "Cut failed syncs by 40% by moving service messaging to event-driven Kafka",
          "Kept reliability up with tests and code review across the backend team",
        ],
      },
      Stripe: {
        role: "Software Engineer, API",
        keys: ["APIs", "reliability", "testing"],
        bullets: [
          "Built the backend APIs of a scheduling platform in Go and PostgreSQL",
          "Improved reliability by moving service messaging to Kafka, with 40% fewer failed syncs",
          "Owned testing and code review for the backend team",
        ],
      },
      VTEX: {
        role: "Backend Developer",
        keys: ["distributed", "messaging", "tests"],
        bullets: [
          "Developed distributed backend services in Go and PostgreSQL for a scheduling platform",
          "Moved inter-service messaging to Kafka, reducing failed syncs by 40%",
          "Wrote tests and reviewed code for the backend team",
        ],
      },
    },
  },
  "pt-BR": {
    title: "Então um currículo mestre vira uma versão para cada vaga.",
    lead: "Cada versão mantém os mesmos fatos e muda as palavras, para os termos da vaga virem primeiro. O seu currículo mestre não muda.",
    master: "Currículo mestre",
    versions: "Versões",
    others: {
      iFood: {
        role: "Engenheiro de Backend",
        keys: ["orientada a eventos", "confiabilidade", "revisão de código"],
        bullets: [
          "Construiu serviços de backend em Go e PostgreSQL para uma plataforma de agendamento",
          "Reduziu em 40% as falhas de sincronização com mensageria orientada a eventos no Kafka",
          "Manteve a confiabilidade com testes e revisão de código no time de backend",
        ],
      },
      Stripe: {
        role: "Engenheiro de Software, API",
        keys: ["APIs", "confiabilidade", "testes"],
        bullets: [
          "Construiu as APIs de backend de uma plataforma de agendamento em Go e PostgreSQL",
          "Aumentou a confiabilidade levando as mensagens entre serviços para o Kafka, com 40% menos falhas de sincronização",
          "Cuidou dos testes e da revisão de código do time de backend",
        ],
      },
      VTEX: {
        role: "Desenvolvedor Backend",
        keys: ["distribuídos", "mensageria", "testes"],
        bullets: [
          "Desenvolveu serviços de backend distribuídos em Go e PostgreSQL para uma plataforma de agendamento",
          "Levou a mensageria entre serviços para o Kafka, reduzindo as falhas de sincronização em 40%",
          "Escreveu testes e revisou código do time de backend",
        ],
      },
    },
  },
});

type Company = "Nubank" | "iFood" | "Stripe" | "VTEX";
const companies = [
  { company: job.company as Company, logo: job.logo, brand: job.brand },
  ...(otherJobs as { company: Company; logo: string; brand: string }[]),
];
// which reworded bullet each version shows: the one that moved furthest from the master's wording
const shown: Record<Company, number> = {
  Nubank: 0,
  iFood: 1,
  Stripe: 0,
  VTEX: 0,
};

// "One master, a version for every job". The hero already flips one sheet between jobs, so this section shows the
// other half of the idea: all the versions at once, branching from the one Master Resume that never changes. Lines
// draw out from the master to each version in view, and again after a rest; hovering a version lights its branch in the brand colour.
export function Versions() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, margin: "0px 0px -20% 0px" });
  const onScreen = useInView(box, { amount: 0.2 });
  // the branches draw in about 1.5 s; they rest, then draw again (everything below is keyed on the cycle)
  const cycle = useLoop(seen && onScreen && !still, 1500 + REST);
  const [hot, setHot] = useState<Company | null>(null);

  const version = (c: Company) =>
    c === "Nubank"
      ? {
          role: s.role,
          keys: job.keywords as readonly string[],
          bullets: s.tailored,
        }
      : t.others[c];
  const draw = (i: number) =>
    still ? { duration: 0 } : { duration: 0.7, delay: 0.15 + i * 0.12, ease };

  return (
    <Section id="tailoring" labelledBy="versions-title">
      <SectionHead
        id="versions-title"
        title={keepLast(t.title)}
        lead={keepLast(t.lead)}
        titleWidth="max-w-[21ch]"
      />

      <div
        ref={box}
        className="mt-10 grid grid-cols-1 lg:mt-12 lg:grid-cols-12 lg:items-center"
      >
        {/* the master: the source every version is made from */}
        <div className="relative z-10 rounded-2xl bg-surface p-5 shadow-float sm:p-7 lg:col-span-4">
          <p className="text-[13px] text-ink/70">{t.master}</p>
          <p className="mt-3 font-heading text-[22px] leading-tight tracking-[-0.01em]">
            {person.name}
          </p>
          <p className="mt-1 text-[13px] text-ink/70">{s.degree}</p>
          <p className="mt-5 border-b border-ink/10 pb-2 text-[13px] text-ink/70">
            {s.employer}
          </p>
          <ul className="mt-4 space-y-2.5">
            {s.master.map((b) => (
              <li key={b} className="flex gap-3 text-[13.5px] leading-snug sm:text-[14px] sm:leading-relaxed">
                <span
                  aria-hidden
                  className="mt-[9px] size-1 shrink-0 rounded-full bg-ink/40"
                />
                {b}
              </li>
            ))}
          </ul>
        </div>

        {/* the branches, from the master's edge to the middle of each version (rows are equal, so 12.5%, 37.5%...) */}
        <div
          aria-hidden
          className="relative hidden self-stretch lg:col-span-2 lg:block"
        >
          <svg
            viewBox="0 0 100 400"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            {companies.map((c, i) => {
              const y = 50 + i * 100;
              return (
                <motion.path
                  key={`${c.company}-${cycle}`}
                  d={`M0 200 C 55 200, 45 ${y}, 100 ${y}`}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={hot === c.company ? 2 : 1.25}
                  stroke={
                    hot === c.company
                      ? c.brand
                      : "color-mix(in oklab, var(--color-ink) 22%, transparent)"
                  }
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: seen ? 1 : 0 }}
                  transition={draw(i)}
                  style={{ transition: "stroke 200ms, stroke-width 200ms" }}
                />
              );
            })}
          </svg>
        </div>

        {/* the versions, one per post; on phones they hang off a spine under the master */}
        {/* phones: the same branches, turned down: they leave the master's foot and curve into each version */}
        <div className="relative pl-9 pt-3 lg:col-span-6 lg:pl-0 lg:pt-0">
          <svg aria-hidden viewBox="0 0 100 400" preserveAspectRatio="none" className="absolute inset-y-0 left-0 w-9 overflow-visible lg:hidden">
            {companies.map((c, i) => {
              const y = 12 + (i + 0.5) * 97;
              return (
                <motion.path
                  key={`${c.company}-${cycle}`}
                  d={`M40 0 C 40 ${y * 0.75}, 50 ${y}, 100 ${y}`}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={1.25}
                  stroke="color-mix(in oklab, var(--color-ink) 22%, transparent)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: seen ? 1 : 0 }}
                  transition={draw(i)}
                />
              );
            })}
          </svg>
          <ul aria-label={t.versions} className="grid auto-rows-fr">
            {companies.map((c, i) => {
              const v = version(c.company);
              return (
                <motion.li
                  key={`${c.company}-${cycle}`}
                  className="relative py-1.5"
                  initial={{ opacity: 0, x: -10 }}
                  animate={seen ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
                  transition={
                    still
                      ? { duration: 0 }
                      : { duration: 0.6, delay: 0.45 + i * 0.12, ease }
                  }
                  onMouseEnter={() => setHot(c.company)}
                  onMouseLeave={() => setHot(null)}
                >
                  <div className="flex h-full gap-3 rounded-2xl bg-surface p-3.5 shadow-card transition duration-200 hover:-translate-y-px hover:shadow-float sm:gap-4 sm:p-5">
                    <BrandLogo src={c.logo} color={c.brand} size={18} tile />
                    <div className="min-w-0">
                      <p className="text-[14px] leading-snug">
                        <span className="font-medium">{c.company}</span>
                        <span className="text-ink/70">, {v.role}</span>
                      </p>
                      <p className="mt-1 max-w-[52ch] text-[13.5px] leading-snug text-ink/85 sm:mt-1.5 sm:text-[14px] sm:leading-relaxed">
                        <Marked
                          line={v.bullets[shown[c.company]]}
                          on
                          keys={v.keys}
                        />
                      </p>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </Section>
  );
}
