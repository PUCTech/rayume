"use client";

import { motion } from "motion/react";
import { Container } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { StageCanvas } from "../stage-canvas";
import { person } from "../story";
import { Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "The first reader is a machine.",
    rest: "Many of them read straight across the page. Two columns come out shuffled. One column comes out the way you wrote it.",
    two: "Two columns",
    one: "One column, from Rayume",
    reads: "What the system reads",
    alt: "The same resume in two columns and in one: read line by line, the first comes out shuffled and the second in order",
  },
  "pt-BR": {
    title: "O primeiro leitor é uma máquina.",
    rest: "Muitas leem a página de ponta a ponta. Duas colunas saem embaralhadas. Uma coluna sai do jeito que você escreveu.",
    two: "Duas colunas",
    one: "Uma coluna, do Rayume",
    reads: "O que o sistema lê",
    alt: "O mesmo currículo em duas colunas e em uma: lido linha a linha, o primeiro sai embaralhado e o segundo na ordem",
  },
});

const left = ["Skills", "Go, PostgreSQL", "Kafka, gRPC", "Education", "Computer Science", "PUC‑SP, 2026"];
const right = ["Experience", "Lumen Labs", "Junior Full Stack Engineer", "Moved messaging to Kafka,", "cutting failed syncs by 40%", "Feb 2025 – Present"];
const single = ["Experience", "Lumen Labs, Feb 2025 – Present", "Junior Full Stack Engineer", "Moved messaging to Kafka, cutting failed syncs by 40%", "Education", "Computer Science, PUC‑SP, 2026"];
const heads = new Set(["Skills", "Education", "Experience"]);
const LINES = 6;

export function Proof() {
  const t = text[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>([700, 850, 850, 850, 850, 850, 5200]);
  const move = still ? { duration: 0 } : { duration: 0.4, ease: "easeInOut" as const };
  const sheets = [
    { name: t.two, rows: left.map((l, i) => [l, right[i]]) },
    { name: t.one, rows: single.map((l) => [l]) },
  ];

  return (
    <section aria-labelledby="proof-title" data-theme="dark" data-night className="relative isolate my-14 overflow-hidden bg-paper py-20 text-ink lg:my-20 lg:py-32">
      <StageCanvas piece="field" className="absolute right-0 top-0 -z-10 h-[30rem] w-full opacity-80 [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent_42%,black_80%),linear-gradient(black_55%,transparent)] max-md:hidden" />
      <Container>
        <Statement id="proof-title" rest={t.rest}>
          {t.title}
        </Statement>
        <div ref={ref} role="img" aria-label={t.alt} className="mt-12 grid grid-cols-1 gap-12 md:mt-20 lg:grid-cols-2 lg:gap-8">
          {sheets.map((s, k) => (
            <div key={s.name} aria-hidden>
              <p className="text-[15px] font-medium leading-6">{s.name}</p>
              <div className="mt-4 grid grid-cols-1 overflow-hidden rounded-2xl border border-ink/10 bg-paper sm:grid-cols-[1.12fr_1fr]">
                <div className="bg-ink/[0.04] p-5 sm:p-6">
                  <div data-theme="light" className="rounded-[4px] bg-white px-5 pb-6 pt-5 font-['Times_New_Roman',Times,serif] text-ink">
                    <p className="text-center text-[17px] leading-none">{person.name}</p>
                    <div className="relative mt-4">
                      <motion.span initial={false} animate={{ y: Math.min(step, LINES - 1) * 30, opacity: step < LINES ? 1 : 0 }} transition={move} className="absolute -inset-x-3 top-0 h-[30px] rounded-[3px] bg-accent/15" />
                      {s.rows.map((r, i) => (
                        <div key={i} className={`relative grid h-[30px] items-center gap-2 text-[10.5px] leading-[1.15] ${r.length > 1 ? "grid-cols-[0.66fr_1.34fr]" : ""}`}>
                          {r.map((c) => (
                            <span key={c} className={heads.has(c) ? "font-bold" : ""}>
                              {c}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="border-ink/10 p-5 max-sm:border-t sm:border-l sm:p-6">
                  <p className="text-[13px] leading-5 text-ink/65">{t.reads}</p>
                  <div className="mt-3 font-mono text-[12px] leading-[1.45]">
                    {s.rows.map((r, i) => (
                      <motion.p key={i} initial={false} animate={{ opacity: step >= i ? 1 : 0 }} transition={still ? { duration: 0 } : { duration: 0.25, delay: step >= i ? 0.2 : 0 }} className={`mb-2 ${k ? "text-ink" : "text-ink/85"}`}>
                        {r.map((c, j) => (
                          <span key={c} className={!k && j === 0 ? "text-warning-text" : ""}>
                            {c}{" "}
                          </span>
                        ))}
                      </motion.p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
