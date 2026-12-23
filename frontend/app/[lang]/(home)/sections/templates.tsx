"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ButtonLink, ease } from "@/components/site";
import { useLang } from "../../lang";
import { templates as all } from "../../templates/data";
import { Chapter, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Change the template. Keep every word.",
    rest: "You see all of them with your own resume in it, so you pick the one that suits what you wrote.",
    pick: "Templates",
    alt: (name: string) => `Lucas Mendes's resume in the ${name} template`,
    looks: { classic: "Plain and centred", jake: "The one engineers pass around", awesome: "Red headings", altacv: "Two columns", moderncv: "Dates in the margin", modern: "Blue headings" } as Record<string, string>,
    see: "See the templates",
  },
  "pt-BR": {
    title: "Troque o modelo. Fique com cada palavra.",
    rest: "Você vê todos já com o seu currículo dentro e escolhe o que combina com o que escreveu.",
    pick: "Modelos",
    alt: (name: string) => `O currículo de Lucas Mendes no modelo ${name}`,
    looks: { classic: "Simples e centralizado", jake: "O que os devs passam adiante", awesome: "Títulos em vermelho", altacv: "Duas colunas", moderncv: "Datas na margem", modern: "Títulos em azul" } as Record<string, string>,
    see: "Ver os modelos",
  },
});

const templates = all.slice(0, 6);
const HOLD = 3400;

export function Templates() {
  const t = text[useLang()];
  const { ref, still, running, step, pick } = useSteps<HTMLDivElement>(templates.map(() => HOLD), 1);
  const now = templates[step];

  return (
    <Chapter labelledBy="templates-title">
      <div ref={ref} className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col lg:col-span-5">
          <Statement id="templates-title" rest={t.rest} inline className="lg:max-w-[22ch]! md:text-[32px]! md:leading-[1.16]!">
            {t.title}
          </Statement>
          <ul aria-label={t.pick} className="mt-10 border-t border-ink/10 max-lg:order-last lg:mt-auto lg:max-w-[26rem]">
            {templates.map((tp, i) => {
              const on = i === step;
              return (
                <li key={tp.file} className="relative border-b border-ink/10">
                  <button type="button" aria-pressed={on} onClick={() => pick(i)} className="flex h-14 w-full items-center justify-between gap-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent-text">
                    <span className={`text-[16px] transition-colors duration-300 ${on ? "font-medium text-ink" : "text-ink/65"}`}>{tp.name}</span>
                    <span className={`text-[14px] text-ink/65 transition-opacity duration-300 ${on ? "" : "opacity-0"}`}>{t.looks[tp.file]}</span>
                  </button>
                  {on && (
                    <motion.span
                      key={`${step}-${running}`}
                      aria-hidden
                      initial={{ scaleX: running ? 0 : 1 }}
                      animate={{ scaleX: 1 }}
                      transition={running ? { duration: HOLD / 1000, ease: "linear" } : { duration: 0 }}
                      className="absolute inset-x-0 -bottom-px h-px origin-left bg-ink"
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-8 max-lg:order-last">
            <ButtonLink href="/templates" variant="secondary">
              {t.see}
            </ButtonLink>
          </div>
        </div>

        <div className="relative h-[25rem] overflow-hidden rounded-2xl bg-mist sm:h-[36rem] lg:col-span-7 lg:h-[43rem]">
          <div className="absolute left-6 right-[-12%] top-6 aspect-[1000/1295] bg-white shadow-float sm:left-14 sm:right-[-6%] sm:top-14">
            <AnimatePresence initial={false}>
              <motion.div
                key={now.file}
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)" }}
                exit={{ opacity: 1, transition: { duration: still ? 0 : 0.95 } }}
                transition={still ? { duration: 0 } : { duration: 0.9, ease }}
                className="absolute inset-0 bg-white"
              >
                <Image src={`/resumes/${now.file}.png`} alt={t.alt(now.name)} fill sizes="(min-width: 1024px) 740px, 100vw" className="object-cover object-top" />
              </motion.div>
            </AnimatePresence>
            <AnimatePresence>
              {!still && (
                <motion.span key={now.file} aria-hidden initial={{ top: "0%", opacity: 1 }} animate={{ top: "100%", opacity: 0 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ top: { duration: 0.9, ease }, opacity: { duration: 0.3, delay: 0.7 } }} className="absolute inset-x-0 h-px bg-accent-deep shadow-[0_0_24px_6px_color-mix(in_oklab,var(--color-accent)_35%,transparent)]" />
              )}
            </AnimatePresence>
          </div>
          <div aria-hidden className="hidden">
            {templates.map((tp) => (
              <Image key={tp.file} src={`/resumes/${tp.file}.png`} alt="" width={740} height={958} sizes="(min-width: 1024px) 740px, 100vw" />
            ))}
          </div>
        </div>
      </div>
    </Chapter>
  );
}
