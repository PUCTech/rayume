"use client";

import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ButtonLink, SectionHead, ease, keepLast } from "@/components/site";
import { useLang } from "../lang";
import { Mark } from "../logo";
import { Ground, useSteps } from "../(home)/kit";

const text = copy({
  en: {
    title: "Already pay for an AI? Bring it.",
    lead: "Connect Claude, ChatGPT, Cursor or another app on any plan, Free included. A resume your own AI writes doesn't count toward your month.",
    cta: "Connect an app",
    alt: "A month on Free: a resume tailored by Rayume counts, and the ones written by Claude, ChatGPT and Cursor don't",
    month: "A month on Free",
    of: (n: number) => `${n} of 10`,
    by: (who: string) => `Written by ${who}`,
    counts: "Counts as 1",
    free: "Doesn't count",
    resume: (job: string) => `Resume for ${job}`,
  },
  "pt-BR": {
    title: "Já assina uma IA? Traga a sua.",
    lead: "Conecte o Claude, o ChatGPT, o Cursor ou outro app em qualquer plano, até no Grátis. Um currículo que a sua própria IA escreve não conta no seu mês.",
    cta: "Conectar um app",
    alt: "Um mês no Grátis: um currículo adaptado pelo Rayume conta, e os escritos por Claude, ChatGPT e Cursor não",
    month: "Um mês no Grátis",
    of: (n: number) => `${n} de 10`,
    by: (who: string) => `Escrito ${who === "Rayume" ? "pelo" : "por"} ${who}`,
    counts: "Conta 1",
    free: "Não conta",
    resume: (job: string) => `Currículo: ${job}`,
  },
});

const written = [
  { job: "Nubank", by: "Rayume", logo: "" },
  { job: "Stripe", by: "Claude", logo: "claude" },
  { job: "iFood", by: "ChatGPT", logo: "openai" },
  { job: "Vercel", by: "Cursor", logo: "cursor" },
];

export function OwnAi() {
  const t = text[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>([900, 1700, 1300, 1300, 3400]);
  const used = step ? 7 : 6;
  const quick = still ? { duration: 0 } : { duration: 0.45, ease };
  return (
    <section aria-labelledby="own-ai" className="relative isolate">
      <Ground side="right" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div>
          <SectionHead id="own-ai" title={keepLast(t.title)} lead={t.lead} />
          <ButtonLink href="/docs/connect" size="lg" className="mt-8">
            {t.cta}
          </ButtonLink>
        </div>
        <div ref={ref} role="img" aria-label={t.alt} className="rounded-2xl bg-surface shadow-float">
          <div aria-hidden>
            <div className="border-b border-ink/10 p-6 sm:p-8">
              <p className="flex items-baseline justify-between">
                <span className="text-[15px] font-medium">{t.month}</span>
                <span className="font-heading text-[22px] tabular-nums tracking-[-0.02em]">{t.of(used)}</span>
              </p>
              <div className="mt-4 grid grid-cols-10 gap-1.5">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className={`aspect-[4/5] rounded-[4px] transition-colors duration-500 ${i < used ? "bg-accent" : "bg-ink/10"}`} />
                ))}
              </div>
            </div>
            <ul className="h-[17.5rem] px-6 sm:px-8">
              <AnimatePresence initial={false}>
                {written.slice(0, step).map(({ job, by, logo }) => (
                  <motion.li key={job} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={quick} className="flex h-[4.375rem] items-center gap-3.5 border-b border-ink/10 last:border-b-0">
                    <span data-theme="light" className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-ink shadow-card">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {logo ? <img src={`/logos/apps/${logo}.svg`} alt="" className="size-5" /> : <Mark className="h-5 w-auto" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium leading-5">{t.resume(job)}</span>
                      <span className="block truncate text-[13px] leading-5 text-ink/70">{t.by(by)}</span>
                    </span>
                    <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-medium ${logo ? "bg-mint text-success-text" : "bg-tint text-accent-text"}`}>{logo ? t.free : t.counts}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
