"use client";

import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { Reveal, ease } from "@/components/site";
import { Check } from "@/components/icons";
import { useLang } from "../../lang";
import { story } from "../story";
import { Chapter, Typed, useSteps } from "../kit";

const text = copy({
  en: {
    title: "“I worked on the backend” hides the good part.",
    rest: "Rayume breaks each thing you did into what, with what, and how much. Where a number is missing, it asks you. It never makes one up.",
    parts: ["What you did", "With what", "How much"],
    typed: "You type",
    written: "Rayume writes",
    label: "Pick one of Lucas's notes",
    rows: [
      { name: "The scheduling app", did: "Built backend services for a scheduling platform in", tools: "Go and PostgreSQL,", tie: "used by", ask: "how many people?", got: "1,200 clinics" },
      { name: "The move to Kafka", did: "Moved service messaging to", tools: "Kafka,", tie: "cutting failed syncs by", ask: "about how much?", got: "40%" },
      { name: "The tests", did: "Wrote tests and reviewed every change in", tools: "gRPC,", tie: "taking coverage", ask: "from what to what?", got: "from 41% to 78%" },
    ],
  },
  "pt-BR": {
    title: "“Trabalhei no backend” esconde a parte boa.",
    rest: "O Rayume separa cada coisa que você fez em o quê, com o quê e quanto. Quando falta um número, ele pergunta. Nunca inventa.",
    parts: ["O que você fez", "Com o quê", "Quanto"],
    typed: "Você digita",
    written: "O Rayume escreve",
    label: "Escolha uma anotação do Lucas",
    rows: [
      { name: "O app de agendamento", did: "Construí serviços de backend para uma plataforma de agendamento em", tools: "Go e PostgreSQL,", tie: "usada por", ask: "quanta gente?", got: "1.200 clínicas" },
      { name: "A ida para o Kafka", did: "Levei a troca de mensagens entre serviços para o", tools: "Kafka,", tie: "reduzindo as falhas de sincronização em", ask: "mais ou menos quanto?", got: "40%" },
      { name: "Os testes", did: "Escrevi testes e revisei cada mudança em", tools: "gRPC,", tie: "levando a cobertura", ask: "de quanto para quanto?", got: "de 41% para 78%" },
    ],
  },
});

const BEATS = [950, 850, 750, 1500];
const HOLDS = [...BEATS, ...BEATS, ...BEATS.slice(0, 3), 2600];

export function Notes() {
  const lang = useLang();
  const t = text[lang];
  const { ref, still, step, pick } = useSteps<HTMLDivElement>(HOLDS);
  const row = Math.floor(step / 4);
  const beat = step % 4;
  const r = t.rows[row];
  const quick = still ? { duration: 0 } : { duration: 0.28, ease };
  const wave = (i: number) => ({ ...quick, delay: still ? 0 : i * 0.022 });
  const words = (s: string, from: number, tone = "") =>
    s.split(" ").map((w, i) => (
      <motion.span key={`${row}-${from + i}`} initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: beat ? 1 : 0, filter: beat ? "blur(0px)" : "blur(6px)" }} transition={wave(beat === 1 ? from + i : 0)} className={`inline-block whitespace-pre ${tone}`}>
        {w}{" "}
      </motion.span>
    ));
  const reach = [beat >= 1, beat >= 1, beat >= 3];

  return (
    <Chapter ground="left" id="how" labelledBy="how-title">
      <Reveal className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-12 lg:items-end">
        <h2 id="how-title" className="max-w-[20ch] font-heading text-[28px] leading-[1.14] tracking-[-0.03em] md:text-[40px] md:leading-[1.1] md:tracking-[-0.035em] lg:col-span-7">
          {t.title}
        </h2>
        <p className="max-w-[46ch] text-[17px] leading-[1.6] text-ink/70 lg:col-span-5 lg:pb-1">{t.rest}</p>
      </Reveal>

      <div ref={ref} className="mt-10 overflow-hidden rounded-2xl bg-surface shadow-float md:mt-14">
        <div className="flex min-h-[27rem] flex-col p-6 sm:min-h-[22rem] md:p-12">
          <p className="flex min-h-14 flex-wrap items-baseline gap-x-4 gap-y-1 text-[16px] leading-7 text-ink/65 md:text-[18px]">
            <span className="text-[13px]">{t.typed}</span>
            <span className="max-sm:basis-full">
              <Typed key={row} text={story[lang].notes[row]} on={beat === 0} still={still || beat > 0} ms={13} />
            </span>
          </p>
          <p className="mt-6 text-[13px] text-ink/65 md:mt-8">{t.written}</p>
          <p className="mt-2 max-w-[34ch] font-heading text-[25px] leading-[1.34] tracking-[-0.03em] md:text-[42px] md:leading-[1.26]">
            {words(r.did, 0)}
            {words(r.tools, 8, "text-accent-text")}
            {words(r.tie, 11)}
            <AnimatePresence mode="popLayout" initial={false}>
              {beat >= 1 && (
                <motion.span
                  key={`${row}-${beat === 3 ? "got" : "ask"}`}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ ...quick, delay: still || beat !== 1 ? 0 : 0.3 }}
                  className={`inline-block whitespace-nowrap rounded-lg px-[0.3em] leading-[1.18] transition-colors duration-300 ${beat === 3 ? "bg-mint text-success-text" : "bg-tint text-accent-text ring-1 ring-inset ring-accent/40"}`}
                >
                  {beat === 3 ? (
                    r.got
                  ) : (
                    <>
                      <span className="text-[0.62em] tracking-[-0.01em]">{r.ask}</span>
                      <span aria-hidden className="ml-1 inline-block h-[0.8em] w-[2px] translate-y-[0.1em] bg-accent-deep motion-safe:animate-pulse" />
                    </>
                  )}
                </motion.span>
              )}
            </AnimatePresence>
          </p>
          <ul aria-hidden className="mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-8 text-[14px]">
            {t.parts.map((p, i) => (
              <li key={p} className={`flex items-center gap-2 transition-colors duration-300 ${reach[i] ? "text-ink" : "text-ink/65"}`}>
                <span className={`grid size-5 place-items-center rounded-full transition-colors duration-300 ${reach[i] ? ["bg-ink text-on-ink", "bg-accent-deep text-white", "bg-success text-white"][i] : "bg-ink/[0.07] text-transparent"}`}>
                  <Check weight="bold" className="size-3" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div role="group" aria-label={t.label} className="grid grid-cols-3 gap-1 bg-mist p-1.5">
          {t.rows.map((o, i) => (
            <button key={o.name} type="button" aria-pressed={i === row} onClick={() => pick(i * 4 + 3)} className="relative min-h-12 rounded-lg px-2 text-[13px] font-medium leading-tight outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:text-[14px]">
              {i === row && <motion.span layoutId="note-tab" transition={quick} className="absolute inset-0 rounded-lg bg-surface shadow-card" />}
              <span className={`relative transition-colors duration-200 ${i === row ? "text-ink" : "text-ink/70"}`}>{o.name}</span>
            </button>
          ))}
        </div>
      </div>
    </Chapter>
  );
}
