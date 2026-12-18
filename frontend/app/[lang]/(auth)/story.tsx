"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ease, useStill } from "@/components/site";
import { Check } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { job, person, story } from "../(home)/story";

const text = copy({
  en: {
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    master: "Master Resume",
    tailored: "Tailored to Nubank",
    caption: "One Master Resume, rewritten for every job you save.",
  },
  "pt-BR": {
    experience: "Experiência",
    education: "Formação",
    skills: "Habilidades",
    master: "Currículo mestre",
    tailored: "Ajustado para a Nubank",
    caption: "Um currículo mestre, reescrito para cada vaga que você salva.",
  },
});

// the job's keywords, marked in the tailored bullets
const marked = new RegExp(`\\b(${job.keywords.join("|")})\\b`);
const mark = (line: string, on: boolean): ReactNode[] =>
  line.split(marked).map((part, i) =>
    i % 2 ? (
      <span key={i} className={`rounded-[3px] transition-colors duration-700 ${on ? "bg-accent/12 text-accent-text" : ""}`}>
        {part}
      </span>
    ) : (
      part
    ),
  );

// The visual side of sign in and sign up: Lucas's resume (docs/design/SYSTEM.md, Continuity) as the Nubank job
// rewrites it. It opens as his Master Resume, then each bullet turns into its Nubank wording and the job's keywords
// light up, once. Reduced motion shows the tailored version. Decorative: the form is the page.
export function Story() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const still = useStill();
  const [tailored, setTailored] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setTailored(true), still ? 0 : 1600);
    return () => clearTimeout(id);
  }, [still]);
  const on = tailored || still;
  const settle = still ? { duration: 0 } : { duration: 0.9, ease };

  return (
    <aside aria-hidden className="hidden p-3 lg:block">
      <div className="sticky top-3 flex h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[20px] bg-mist">
        <div className="relative flex flex-1 items-center justify-center px-10 pt-10">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={settle} className="relative w-full max-w-[440px]">
            {/* the sheet: white like a print, in any theme */}
            <div data-theme="light" className="aspect-[8.5/11] overflow-hidden rounded-md bg-white px-[8%] pt-[8%] font-serif text-[11.5px] leading-[1.55] text-ink shadow-float xl:text-[12.5px]">
              <p className="text-center text-[26px] leading-none tracking-[0.01em]">{person.name}</p>
              <p className="mt-2.5 text-center text-[10.5px] text-ink/70">
                {person.email} | {person.github} | São Paulo
              </p>

              <p className="mt-7 border-b border-ink/70 pb-0.5 text-[13px] font-semibold">{t.experience}</p>
              <p className="mt-2 flex justify-between gap-3 font-semibold">
                <span>{s.employer}</span>
                <span className="shrink-0 font-normal text-ink/70">2024 – 2025</span>
              </p>
              <ul className="mt-1.5 grid gap-1.5">
                {s.master.map((m, i) => (
                  <li key={i} className="grid pl-3 -indent-2.5">
                    {/* both wordings in one cell, so the sheet never reflows as one becomes the other */}
                    {[m, s.tailored[i]].map((line, k) => (
                      <span
                        key={k}
                        style={{ transitionDelay: still ? "0ms" : `${i * 160}ms` }}
                        className={`col-start-1 row-start-1 transition-[opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${(k === 1) === on ? "opacity-100 blur-0" : "opacity-0 blur-[2px]"}`}
                      >
                        {"• "}
                        {k === 1 ? mark(line, on) : line}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>

              <p className="mt-6 border-b border-ink/70 pb-0.5 text-[13px] font-semibold">{t.education}</p>
              <p className="mt-2 flex justify-between gap-3">
                <span className="font-semibold">{s.degree}</span>
                <span className="shrink-0 text-ink/70">2022 – 2026</span>
              </p>

              <p className="mt-6 border-b border-ink/70 pb-0.5 text-[13px] font-semibold">{t.skills}</p>
              <p className="mt-2">{mark([...job.keywords, "TypeScript", "Docker", "Linux"].join(", "), on)}</p>
            </div>

            {/* the job it's tailored to, pinned over the sheet's corner */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={still ? { duration: 0 } : { duration: 0.7, delay: 0.5, ease }}
              className="absolute -bottom-7 -left-8 w-[264px] rounded-2xl bg-surface p-4 font-sans shadow-float xl:-left-14"
            >
              <div className="flex items-center gap-3">
                <Image src={job.logo} alt="" width={36} height={36} className="size-9 rounded-lg" />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium leading-tight">{s.role}</p>
                  <p className="mt-0.5 truncate text-[13px] text-ink/70">
                    {job.company} · {s.where}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.keywords.map((k) => (
                  <span key={k} className="rounded-full bg-ink/[0.04] px-2 py-0.5 text-[12px] text-ink/70">
                    {k}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* which version this is: the Master Resume, then the Nubank one */}
            <div className="absolute -top-4 right-6 flex h-9 items-center gap-2 rounded-full bg-surface pr-4 pl-2.5 font-sans text-[13px] font-medium shadow-float">
              <span className={`grid size-5 place-items-center rounded-full transition-colors duration-500 ${on ? "bg-accent-deep text-white" : "bg-ink/10 text-transparent"}`}>
                <Check weight="bold" className="size-3" />
              </span>
              <span className="grid">
                <span className={`col-start-1 row-start-1 whitespace-nowrap transition-opacity duration-500 ${on ? "opacity-0" : "opacity-100"}`}>{t.master}</span>
                <span className={`col-start-1 row-start-1 whitespace-nowrap transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`}>{t.tailored}</span>
              </span>
            </div>
          </motion.div>
        </div>
        <p className="max-w-[34ch] px-10 pt-8 pb-9 font-heading text-[22px] leading-tight tracking-[-0.01em]">{t.caption}</p>
      </div>
    </aside>
  );
}
