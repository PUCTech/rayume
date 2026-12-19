"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { Section, SectionHead, keepLast, useStill, ease } from "@/components/site";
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
    forJob: (c: string) => `For ${c}`,
    experience: "Experience",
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
    forJob: (c: string) => `Para ${c}`,
    experience: "Experiência",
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
const companies = [{ company: job.company as Company, logo: job.logo, brand: job.brand }, ...(otherJobs as { company: Company; logo: string; brand: string }[])];

// "One master, a version for every job": Lucas's Master Resume on the left, and the versions it fans into on the
// right, one per post (Nubank, iFood, Stripe, VTEX). Pick a company to bring its sheet to the front; the post's
// terms are marked. The Nubank sheet is the hero's tailored one.
export function Versions() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const still = useStill();
  const [pick, setPick] = useState<Company>("Nubank");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const version = (c: Company) =>
    c === "Nubank" ? { role: s.role, keys: job.keywords as readonly string[], bullets: s.tailored } : t.others[c];
  const v = version(pick);
  const index = companies.findIndex((c) => c.company === pick);

  // arrow keys move between the tabs (the WAI-ARIA tabs pattern)
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (index + d + companies.length) % companies.length;
    setPick(companies[next].company);
    tabs.current[next]?.focus();
  };

  return (
    <Section id="tailoring" labelledBy="versions-title">
      <SectionHead id="versions-title" title={keepLast(t.title)} lead={keepLast(t.lead)} titleWidth="max-w-[21ch]" />

      <div className="mt-12 grid grid-cols-1 gap-6 lg:mt-16 lg:grid-cols-12 lg:gap-8">
        {/* the master: the source every version is made from */}
        <div className="flex flex-col lg:col-span-5">
          <p className="flex h-11 items-center text-[13px] text-ink/70 sm:h-9 lg:mb-3">{t.master}</p>
          <div className="flex-1 rounded-2xl bg-surface p-6 shadow-card sm:p-7">
            <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{person.name}</p>
            <p className="mt-1 text-[13px] text-ink/70">{s.degree}</p>
            <p className="mt-6 border-b border-ink/10 pb-2 text-[13px] text-ink/70">{s.employer}</p>
            <ul className="mt-4 space-y-3">
              {s.master.map((b) => (
                <li key={b} className="flex gap-3 text-[15px] leading-relaxed">
                  <span aria-hidden className="mt-[10px] size-1 shrink-0 rounded-full bg-ink/40" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* the versions: a tab per post, and its sheet in front of the others */}
        <div className="flex flex-col lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 max-lg:mt-4">
            <p className="text-[13px] text-ink/70">{t.versions}</p>
            <div role="tablist" aria-label={t.versions} onKeyDown={onKey} className="flex flex-wrap gap-1">
              {companies.map((c, i) => {
                const on = c.company === pick;
                return (
                  <button
                    key={c.company}
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`version-tab-${c.company}`}
                    aria-selected={on}
                    aria-controls="version-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setPick(c.company)}
                    className={`relative inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[14px] transition-colors sm:h-9 ${
                      on ? "text-ink" : "text-ink/70 hover:bg-ink/[0.04] hover:text-ink"
                    }`}
                  >
                    {on && (
                      <motion.span
                        layoutId="version-pill"
                        transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-surface shadow-card"
                      />
                    )}
                    <BrandLogo src={c.logo} color={c.brand} size={16} className="relative" />
                    <span className="relative">{c.company}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* the other versions sit behind, a sheet's edge each, so the master reads as fanning out */}
          <div className="relative flex flex-1 flex-col pb-4 pr-4 sm:pb-5 sm:pr-5">
            <span aria-hidden className="absolute inset-0 left-4 top-4 rounded-2xl bg-surface/60 shadow-card sm:left-5 sm:top-5" />
            <span aria-hidden className="absolute inset-0 bottom-2 left-2 right-2 top-2 rounded-2xl bg-surface/80 shadow-card sm:bottom-2.5 sm:left-2.5 sm:right-2.5 sm:top-2.5" />
            <div
              id="version-panel"
              role="tabpanel"
              aria-labelledby={`version-tab-${pick}`}
              className="relative flex-1 overflow-hidden rounded-2xl bg-surface p-6 shadow-card sm:p-7"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={pick}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: still ? 0 : 0.3, ease }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{person.name}</p>
                    <p className="text-[13px] text-ink/70">
                      {t.forJob(pick)} <span className="px-0.5 text-ink/30">·</span> {v.role}
                    </p>
                  </div>
                  <p className="mt-1 text-[13px] text-ink/70">{s.degree}</p>
                  <p className="mt-6 border-b border-ink/10 pb-2 text-[13px] text-ink/70">{s.employer}</p>
                  <ul className="mt-4 space-y-3">
                    {v.bullets.map((b) => (
                      <li key={b} className="flex gap-3 text-[15px] leading-relaxed">
                        <span aria-hidden className="mt-[10px] size-1 shrink-0 rounded-full bg-ink/40" />
                        <span>
                          <Marked line={b} on keys={v.keys} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
