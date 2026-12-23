"use client";

import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { useLang } from "../../lang";
import { story } from "../story";
import { Chapter, Statement, Typed, useSteps } from "../kit";

const text = copy({
  en: {
    title: "“I worked on the backend” hides the good part.",
    rest: "Rayume breaks each thing you did into what, with what, and how much. Where a number is missing, it asks you. It never makes one up.",
    heads: ["What you did", "With", "What changed"],
    label: "Three of Lucas's notes, split into what he did, what he used and what changed",
    rows: [
      { did: "Built backend services for a scheduling platform", tools: ["Go", "PostgreSQL"], ask: "How many people use it?", got: "1,200 clinics" },
      { did: "Moved service messaging", tools: ["Kafka"], ask: "About how many fewer?", got: "40% fewer failed syncs" },
      { did: "Wrote tests and reviewed code", tools: ["gRPC"], ask: "Coverage before and after?", got: "41% to 78% covered" },
    ],
  },
  "pt-BR": {
    title: "“Trabalhei no backend” esconde a parte boa.",
    rest: "O Rayume separa cada coisa que você fez em o quê, com o quê e quanto. Quando falta um número, ele pergunta. Nunca inventa.",
    heads: ["O que você fez", "Com", "O que mudou"],
    label: "Três anotações do Lucas, separadas no que ele fez, no que usou e no que mudou",
    rows: [
      { did: "Construí serviços para uma plataforma de agendamento", tools: ["Go", "PostgreSQL"], ask: "Quanta gente usa?", got: "1.200 clínicas" },
      { did: "Migrei as mensagens entre serviços", tools: ["Kafka"], ask: "Quantas a menos, mais ou menos?", got: "40% menos falhas de sincronização" },
      { did: "Escrevi testes e revisei código", tools: ["gRPC"], ask: "Cobertura antes e depois?", got: "De 41% para 78% de cobertura" },
    ],
  },
});

const HOLDS = [2600, 1500, 1500, 2600, 1500, 1500, 1900, 1500, 4600];

export function Notes() {
  const lang = useLang();
  const t = text[lang];
  const { ref, still, step } = useSteps<HTMLDivElement>(HOLDS);
  const row = Math.floor(step / 3);
  const beat = step % 3;
  const fade = still ? { duration: 0 } : { duration: 0.45, ease };

  return (
    <Chapter id="how" labelledBy="how-title">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <Statement id="how-title" rest={t.rest} inline className="lg:col-span-5 lg:max-w-[23ch]! lg:pr-6 md:text-[32px]! md:leading-[1.16]!">
          {t.title}
        </Statement>

        <div ref={ref} role="img" aria-label={t.label} className="lg:col-span-7">
          <p className="min-h-[4.5rem] border-l-2 border-accent-deep pl-5 text-[18px] leading-7 sm:min-h-[3.5rem] md:text-[20px]">
            <Typed key={row} text={story[lang].notes[row]} on={beat === 0} still={still || beat > 0} ms={32} />
          </p>

          <div className="mt-8 md:mt-10">
            <div className="grid-cols-[1.25fr_0.8fr_1.15fr] gap-6 border-b border-ink/15 pb-3 text-[13px] leading-5 text-ink/65 max-sm:hidden sm:grid">
              {t.heads.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
            {t.rows.map((r, i) => {
              const split = i < row || (i === row && beat >= 1);
              const filled = i < row || (i === row && beat >= 2);
              const now = i === row && beat === 1;
              return (
                <div key={i} className="grid min-h-[7.75rem] grid-cols-[1fr_1.3fr] content-center items-center gap-x-6 gap-y-3 border-b border-ink/10 py-4 text-[15px] leading-[1.4] sm:min-h-[5.75rem] sm:grid-cols-[1.25fr_0.8fr_1.15fr]">
                  <motion.span animate={{ opacity: split ? 1 : 0, y: split ? 0 : -8 }} initial={false} transition={fade} className="font-medium max-sm:col-span-2">
                    {r.did}
                  </motion.span>
                  <motion.span animate={{ opacity: split ? 1 : 0, y: split ? 0 : -8 }} initial={false} transition={{ ...fade, delay: still || !split ? 0 : 0.12 }} className="flex flex-wrap gap-1.5">
                    {r.tools.map((k) => (
                      <span key={k} className="rounded-md bg-tint px-2 py-0.5 text-[13px] leading-5 text-accent-text">
                        {k}
                      </span>
                    ))}
                  </motion.span>
                  <span className="relative grid h-11 items-center">
                    <AnimatePresence initial={false}>
                      {filled ? (
                        <motion.span key="got" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={fade} className="font-medium text-success-text [grid-area:1/1]">
                          {r.got}
                        </motion.span>
                      ) : (
                        <motion.span
                          key="ask"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={fade}
                          className={`grid h-11 items-center rounded-lg border border-dashed px-3 text-[14px] transition-colors duration-300 [grid-area:1/1] ${now ? "border-accent-deep bg-tint text-accent-text" : "border-ink/20 text-transparent"}`}
                        >
                          {now ? r.ask : ""}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Chapter>
  );
}
