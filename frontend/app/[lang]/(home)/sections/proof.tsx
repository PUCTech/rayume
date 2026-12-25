"use client";

import { motion } from "motion/react";
import { Container, ease } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { StageCanvas } from "../stage-canvas";
import { person } from "../story";
import { AsciiEye } from "./ascii-eye";
import { Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "The first reader is a machine.",
    rest: "Many of them read straight across the page. Two columns come out shuffled. One column comes out the way you wrote it.",
    two: "Two columns",
    one: "One column, from Rayume",
    reads: "What it reads",
    verdicts: ["Shuffled", "Every line read"],
    why: ["Worked at “PostgreSQL, Redis Trilha”?", "Worked at Lumen Labs, then Trilha."],
    alt: "An eye reads the same resume in two columns and in one. The first comes out shuffled, the second is read in order",
    contact: "São Paulo, Brazil | lucas@lucasmendes.dev",
  },
  "pt-BR": {
    title: "O primeiro leitor é uma máquina.",
    rest: "Muitas leem a página de ponta a ponta. Duas colunas saem embaralhadas. Uma coluna sai do jeito que você escreveu.",
    two: "Duas colunas",
    one: "Uma coluna, do Rayume",
    reads: "O que ela lê",
    verdicts: ["Embaralhado", "Leu todas as linhas"],
    why: ["Trabalhou na “PostgreSQL, Redis Trilha”?", "Trabalhou na Lumen Labs, depois na Trilha."],
    alt: "Um olho lê o mesmo currículo em duas colunas e em uma. O primeiro sai embaralhado, o segundo é lido na ordem",
    contact: "São Paulo, Brazil | lucas@lucasmendes.dev",
  },
});

const left = ["*Skills", "TypeScript, Python", "React, Next.js", "Node.js, NestJS", "FastAPI, gRPC", "PostgreSQL, Redis", "Docker, AWS", "*Languages", "Portuguese, English", "*Education", "Computer Science", "PUC‑SP, 2026", "*Awards", "HackPUC, 2nd place"];
const right = ["*Experience", "~Lumen Labs, Feb 2025 – Present", "Junior Full Stack Engineer", "• Cut dashboard load from 3.8 s to 1.1 s", "• Raised test coverage from 41% to 78%", "~Trilha, Jul 2024 – Jan 2025", "Software Engineering Intern", "• Built the progress API for 30,000 students", "• Cut content errors in quizzes by 35%", "~Quintal Logística, Jan – Jun 2024", "Frontend Developer Intern", "• Tracked 400 delivery routes a day, live", "~pix-kit, open source", "• 300+ stars on GitHub"];
const single = ["*Experience", "~Lumen Labs, Feb 2025 – Present", "Junior Full Stack Engineer", "• Cut dashboard load from 3.8 s to 1.1 s with Redis caching", "• Raised backend test coverage from 41% to 78%", "~Trilha, Jul 2024 – Jan 2025", "Software Engineering Intern", "• Built the course progress API for 30,000 students", "~Quintal Logística, Jan – Jun 2024", "• Tracked 400 delivery routes a day, live, in Next.js", "*Education", "Computer Science, PUC‑SP, 2026", "*Skills", "TypeScript, Python, React, Node.js, PostgreSQL, Docker, AWS"];
const bare = (s: string) => s.replace(/^[*~]/, "");
const face = (s: string) => (s[0] === "*" ? "font-bold border-b border-ink/60 pb-px" : s[0] === "~" ? "font-bold" : "");
const LINES = left.length;
const ROW = 31;
const HOLDS = [500, ...Array(LINES - 1).fill(430), 3800];

export function Proof() {
  const t = text[useLang()];
  const { ref, still, running, step } = useSteps<HTMLDivElement>(HOLDS);
  const over = step === LINES;
  const at = Math.min(step, LINES - 1);
  const quick = still ? { duration: 0 } : { duration: 0.22, ease };
  const sheets = [
    { name: t.two, rows: left.map((l, i) => [l, right[i]]) },
    { name: t.one, rows: single.map((l) => [l]) },
  ];

  return (
    <section aria-labelledby="proof-title" data-theme="dark" data-night className="relative isolate my-14 overflow-hidden bg-paper py-20 text-ink lg:my-20 lg:py-32">
      <StageCanvas piece="field" className="absolute right-0 top-0 -z-10 h-[30rem] w-full opacity-90 [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent_42%,black_80%),linear-gradient(black_55%,transparent)] max-md:hidden" />
      <Container>
        <Statement id="proof-title" rest={t.rest}>
          {t.title}
        </Statement>
        <div ref={ref} role="img" aria-label={t.alt} className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-1 sm:gap-12 md:mt-20 xl:grid-cols-2 xl:gap-8">
          {/* on a phone both sheets stay side by side, drawn at half size, so the two results are on one screen */}
          {sheets.map((s, k) => (
            <div key={s.name} aria-hidden className="flex min-w-0 flex-col">
              <p className="whitespace-nowrap text-[13px] font-medium leading-6 tracking-tight sm:text-[15px] sm:tracking-normal">{s.name}</p>
              <div className="mt-2 grid flex-1 grid-cols-1 overflow-hidden sm:mt-4 rounded-2xl border border-ink/10 bg-paper grid-rows-[auto_1fr] sm:grid-cols-[1.28fr_1fr]">
                <div className="grid justify-items-center border-b border-ink/10 px-3 pb-3 pt-4 sm:col-span-2 sm:px-6 sm:pb-6 sm:pt-7">
                  <AsciiEye mood={over ? (k ? "passes" : "rejects") : !k && step > 3 ? "lost" : "reading"} line={at / LINES} moving={running} />
                </div>
                <div className="relative bg-ink/[0.05] p-2 sm:p-5">
                  <div data-theme="light" className="relative overflow-hidden rounded-[4px] bg-white px-4 pb-5 pt-4 max-sm:[zoom:0.5] font-['Times_New_Roman',Times,serif] text-ink">
                    <p className="text-center text-[18px] font-bold leading-none">{person.name}</p>
                    <p className="mt-1 text-center text-[9px]">{t.contact}</p>
                    <div className="relative mt-3">
                      <motion.span initial={false} animate={{ height: (over ? LINES : at) * ROW }} transition={quick} className={`absolute -inset-x-2 top-0 ${k ? "bg-success/10" : "bg-warning/15"}`} />
                      <motion.span initial={false} animate={{ y: at * ROW, opacity: over ? 0 : 1 }} transition={quick} style={{ height: ROW }} className="absolute -inset-x-4 top-0 border-b-2 border-accent">
                        {!over && <motion.span key={step} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={still ? { duration: 0 } : { duration: 0.36, ease: "linear" }} className="absolute inset-0 origin-left bg-linear-to-t from-accent/30 to-accent/5" />}
                      </motion.span>
                      {s.rows.map((r, i) => (
                        <div key={i} style={{ height: ROW }} className={`relative grid items-center gap-3 text-[10.5px] leading-[1.1] ${r.length > 1 ? "grid-cols-[0.62fr_1.38fr]" : ""}`}>
                          {r.map((c) => (
                            <span key={c} className={face(c)}>
                              {bare(c)}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                    <motion.p
                      initial={false}
                      animate={{ opacity: over ? 1 : 0, scale: over ? 1 : 1.7, rotate: k ? -4 : -11 }}
                      transition={still ? { duration: 0 } : { duration: over ? 0.26 : 0.12, delay: over ? 0.25 : 0, ease: "easeOut" }}
                      className={`absolute left-1/2 top-[45%] -translate-x-1/2 whitespace-nowrap rounded-lg border-[3px] bg-white/85 px-4 py-1.5 font-sans font-semibold tracking-[-0.03em] ${k ? "border-success text-[22px] text-success-text max-sm:text-[26px]" : "border-error text-[34px] text-error-text"}`}
                    >
                      {t.verdicts[k]}
                    </motion.p>
                  </div>
                </div>
                <div className="grid border-ink/10 p-3 max-sm:border-t sm:flex sm:flex-col sm:border-l sm:p-5">
                  <p className="text-[13px] leading-5 text-ink/65 max-sm:hidden">{t.reads}</p>
                  <div className="mt-2 min-h-[25rem] max-sm:hidden font-mono text-[11.5px] leading-[1.4]">
                    {s.rows.map((r, i) => (
                      <motion.p key={i} initial={false} animate={{ opacity: step >= i ? 1 : 0, x: step >= i ? 0 : -6 }} transition={quick} className="mb-1 text-ink/85">
                        {r.map((c, j) => (
                          <span key={c} className={!k && j === 0 ? "text-warning-text" : ""}>
                            {bare(c).replace("• ", "")}{" "}
                          </span>
                        ))}
                      </motion.p>
                    ))}
                  </div>
                  {/* the line just read, where the verdict's reason lands */}
                  <motion.p initial={false} animate={{ opacity: over ? 0 : 1 }} transition={quick} className="min-h-[3.75rem] max-[374px]:min-h-[4.7rem] font-mono text-[11px] leading-[1.35] text-ink/85 [grid-area:1/1] sm:hidden">
                    {s.rows[at].map((c, j) => (
                      <span key={c} className={!k && j === 0 ? "text-warning-text" : ""}>
                        {bare(c).replace("• ", "")}{" "}
                      </span>
                    ))}
                  </motion.p>
                  <motion.p initial={false} animate={{ opacity: over ? 1 : 0, y: over ? 0 : 6 }} transition={{ ...quick, delay: over && !still ? 0.4 : 0 }} className={`min-h-10 text-[13px] font-medium leading-[1.35] [grid-area:1/1] sm:mt-auto sm:pt-3 sm:text-[14px] sm:leading-5 ${k ? "text-success-text" : "text-error-text"}`}>
                    {t.why[k]}
                  </motion.p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
