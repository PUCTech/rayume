"use client";

import { motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { BrandLogo } from "../brand-logo";
import { Paper } from "../paper";
import { versions, vtex } from "../hero/versions";
import { Chapter, Morph, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "The same work, in the words of the job.",
    rest: "Every posting asks for it differently. Rayume rewrites your lines to match and leaves the facts alone.",
    group: "Tailor Lucas's resume to a job",
    wrote: "In your Master Resume",
    sent: (c: string) => `In the resume for ${c}`,
  },
  "pt-BR": {
    title: "O mesmo trabalho, nas palavras da vaga.",
    rest: "Cada vaga pede de um jeito. O Rayume reescreve as suas linhas para combinar e não mexe nos fatos.",
    group: "Adaptar o currículo do Lucas a uma vaga",
    wrote: "No seu currículo mestre",
    sent: (c: string) => `No currículo para ${c}`,
  },
});

const HOLD = 2300;

export function Tailor() {
  const lang = useLang();
  const t = text[lang];
  const [master, nubank, ifood, stripe] = versions[lang];
  const jobs = [nubank, ifood, stripe, vtex[lang]];
  const { ref, still, running, held, step, pick } = useSteps<HTMLDivElement>([HOLD, HOLD, HOLD, HOLD], 0);
  const v = jobs[step];
  const color = v.company!.brand;
  const deep = `color-mix(in oklab, ${color} 86%, black)`;
  const line = v.bullets.find((b) => b.id === "services")!.text;

  return (
    <Chapter ground="right" id="tailoring" labelledBy="tailor-title" className="lg:pt-24!">
      <Statement id="tailor-title" rest={t.rest}>
        {t.title}
      </Statement>

      <div ref={ref} className="mt-10 overflow-hidden rounded-2xl border border-ink/10 bg-paper md:mt-16">
        <div className="grid grid-cols-1 lg:h-[29rem] lg:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-between gap-12 p-6 md:p-10">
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

          <div className="relative max-h-[19rem] overflow-hidden border-ink/10 bg-mist pl-8 pt-8 max-lg:border-t lg:max-h-none lg:border-l lg:pl-10 lg:pt-10">
            <Paper
              lang={lang}
              className="-mr-[42%] min-h-full rounded-tl-[4px] shadow-float"
              first={v.bullets.map((b, i) => (
                <span key={i} style={{ backgroundColor: b.id === "services" ? `color-mix(in oklab, ${color} 16%, white)` : "transparent" }} className="block rounded-[2px] transition-colors duration-300">
                  <Morph text={b.text} still={still} quick />
                </span>
              ))}
            />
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
