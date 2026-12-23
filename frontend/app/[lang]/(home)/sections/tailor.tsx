"use client";

import { motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { BrandLogo } from "../brand-logo";
import { person, story } from "../story";
import { versions, vtex } from "../hero/versions";
import { Chapter, Morph, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "The same work, in the words of the job.",
    rest: "Every posting asks for it differently. Rayume rewrites your lines to match and leaves the facts alone.",
    group: "Tailor Lucas's resume to a job",
    wrote: "In your Master Resume",
    sent: (c: string) => `In the resume for ${c}`,
    experience: "Experience",
    skills: "Skills",
    education: "Education",
  },
  "pt-BR": {
    title: "O mesmo trabalho, nas palavras da vaga.",
    rest: "Cada vaga pede de um jeito. O Rayume reescreve as suas linhas para combinar e não mexe nos fatos.",
    group: "Adaptar o currículo do Lucas a uma vaga",
    wrote: "No seu currículo mestre",
    sent: (c: string) => `No currículo para ${c}`,
    experience: "Experiência",
    skills: "Habilidades",
    education: "Formação",
  },
});

const HOLD = 4200;

export function Tailor() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const [master, nubank, ifood, stripe] = versions[lang];
  const jobs = [nubank, ifood, stripe, vtex[lang]];
  const { ref, still, running, held, step, pick } = useSteps<HTMLDivElement>([HOLD, HOLD, HOLD, HOLD], 0);
  const v = jobs[step];
  const color = v.company!.brand;
  const deep = `color-mix(in oklab, ${color} 86%, black)`;
  const line = v.bullets.find((b) => b.id === "services")!.text;

  return (
    <Chapter id="tailoring" labelledBy="tailor-title" className="lg:pt-24!">
      <Statement id="tailor-title" rest={t.rest}>
        {t.title}
      </Statement>

      <div ref={ref} className="mt-10 overflow-hidden rounded-2xl border border-ink/10 md:mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-between gap-12 p-6 md:p-10 lg:min-h-[27rem]">
            <div>
              <p className="text-[13px] leading-5 text-ink/60">{t.wrote}</p>
              <p className="mt-2 max-w-[52ch] text-[16px] leading-6 text-ink/70">{master.bullets[0].text}</p>
            </div>
            <div>
              <p className="text-[13px] leading-5 text-ink/60">{t.sent(v.company!.name)}</p>
              <p className="mt-3 min-h-[12rem] max-w-[27ch] font-heading text-[26px] leading-[1.22] tracking-[-0.03em] sm:min-h-[8rem] md:min-h-[9.6rem] md:text-[38px] md:leading-[1.18]">
                <Morph text={line} keys={v.keys} color={deep} still={still} />
              </p>
            </div>
          </div>

          <div className="relative max-h-[19rem] overflow-hidden border-ink/10 bg-mist px-8 pt-8 max-lg:border-t lg:max-h-none lg:border-l lg:px-10 lg:pt-10">
            <article data-theme="light" className="mx-auto h-full max-w-[21rem] rounded-t-[4px] bg-white px-6 pb-8 pt-7 font-['Times_New_Roman',Times,serif] text-ink shadow-float">
              <h3 className="text-center text-[20px] leading-none">{person.name}</h3>
              <p className="mt-1.5 text-center text-[9px] text-ink/70">
                {person.email} | {person.github}
              </p>
              <Rule>{t.experience}</Rule>
              <p className="mt-1.5 text-[10px] font-bold">{s.employer}</p>
              <ul className="mt-1 space-y-1">
                {v.bullets.map((b, i) => (
                  <li key={i} className="flex min-h-[28px] gap-1.5 text-[10px] leading-[1.4]">
                    <span aria-hidden>•</span>
                    <span style={{ backgroundColor: b.id === "services" ? `color-mix(in oklab, ${color} 13%, white)` : "transparent" }} className="h-fit flex-1 rounded-[2px] transition-colors duration-500">
                      <Morph text={b.text} still={still} quick />
                    </span>
                  </li>
                ))}
              </ul>
              <Rule>{t.education}</Rule>
              <p className="mt-1.5 text-[10px]">{s.degree}</p>
              <Rule>{t.skills}</Rule>
              <p className="mt-1.5 text-[10px]">Go, PostgreSQL, Kafka, gRPC, Docker, Python</p>
            </article>
          </div>
        </div>

        <div role="group" aria-label={t.group} className="grid grid-cols-2 gap-px border-t border-ink/10 bg-ink/10 md:grid-cols-4">
          {jobs.map((j, i) => {
            const on = i === step;
            return (
              <button
                key={j.id}
                type="button"
                aria-pressed={on}
                onClick={() => pick(i)}
                className="relative flex flex-col gap-1 bg-paper px-5 py-4 text-left outline-none transition-colors duration-200 hover:bg-mist focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text md:px-6 md:py-5"
              >
                <motion.span
                  key={`${on}-${step}-${running}`}
                  aria-hidden
                  initial={{ scaleX: on && running ? 0 : on ? 1 : 0 }}
                  animate={{ scaleX: on ? 1 : 0 }}
                  transition={on && running && !held ? { duration: HOLD / 1000, ease: "linear" } : { duration: 0 }}
                  style={{ backgroundColor: j.company!.brand }}
                  className="absolute inset-x-0 -top-px h-px origin-left"
                />
                <span className="flex items-center gap-2 text-[15px] font-medium leading-5">
                  <BrandLogo src={j.company!.logo} color={j.company!.brand} size={16} />
                  {j.company!.name}
                </span>
                <span className="truncate text-[13px] leading-5 text-ink/65">{j.keys.slice(0, 3).join(", ")}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Chapter>
  );
}

const Rule = ({ children }: { children: string }) => <p className="mt-4 border-b border-ink/70 pb-0.5 text-[11px] font-bold leading-none">{children}</p>;
