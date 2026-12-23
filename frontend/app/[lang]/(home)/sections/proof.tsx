"use client";

import { motion } from "motion/react";
import { Container, ease } from "@/components/site";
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
    reads: "What it reads",
    verdicts: ["Rejected", "Every line read"],
    why: ["Worked at “PostgreSQL, Redis Trilha”?", "Worked at Lumen Labs, then Trilha."],
    alt: "An eye reads the same resume in two columns and in one. The first comes out shuffled and is rejected, the second is read in order",
    contact: "São Paulo, Brazil | lucas@lucasmendes.dev",
  },
  "pt-BR": {
    title: "O primeiro leitor é uma máquina.",
    rest: "Muitas leem a página de ponta a ponta. Duas colunas saem embaralhadas. Uma coluna sai do jeito que você escreveu.",
    two: "Duas colunas",
    one: "Uma coluna, do Rayume",
    reads: "O que ela lê",
    verdicts: ["Recusado", "Leu todas as linhas"],
    why: ["Trabalhou na “PostgreSQL, Redis Trilha”?", "Trabalhou na Lumen Labs, depois na Trilha."],
    alt: "Um olho lê o mesmo currículo em duas colunas e em uma. O primeiro sai embaralhado e é recusado, o segundo é lido na ordem",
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
  const { ref, still, step } = useSteps<HTMLDivElement>(HOLDS);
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
        <div ref={ref} role="img" aria-label={t.alt} className="mt-12 grid grid-cols-1 gap-12 md:mt-20 xl:grid-cols-2 xl:gap-8">
          {sheets.map((s, k) => (
            <div key={s.name} aria-hidden className="flex flex-col">
              <p className="text-[15px] font-medium leading-6">{s.name}</p>
              <div className="mt-4 grid flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-ink/10 bg-paper sm:grid-cols-[1.28fr_1fr]">
                <div className="relative bg-ink/[0.05] p-4 pr-14 sm:p-5 sm:pr-11">
                  <div data-theme="light" className="relative overflow-hidden rounded-[4px] bg-white px-4 pb-5 pt-4 font-['Times_New_Roman',Times,serif] text-ink">
                    <p className="text-center text-[18px] font-bold leading-none">{person.name}</p>
                    <p className="mt-1 text-center text-[9px]">{t.contact}</p>
                    <div className="relative mt-3">
                      <motion.span initial={false} animate={{ y: at * ROW, opacity: over ? 0 : 1 }} transition={quick} style={{ height: ROW }} className="absolute -inset-x-2 top-0 overflow-hidden rounded-[3px] bg-accent/10">
                        {!over && <motion.span key={step} initial={{ x: "-100%" }} animate={{ x: "0%" }} transition={still ? { duration: 0 } : { duration: 0.34, ease: "linear" }} className="absolute inset-0 border-r-2 border-accent bg-accent/15" />}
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
                      className={`absolute left-1/2 top-[45%] -translate-x-1/2 whitespace-nowrap rounded-lg border-[3px] bg-white/85 px-4 py-1.5 font-sans font-semibold tracking-[-0.03em] ${k ? "border-success text-[22px] text-success-text" : "border-error text-[34px] text-error-text"}`}
                    >
                      {t.verdicts[k]}
                    </motion.p>
                  </div>
                  <motion.div initial={false} animate={{ y: (over ? LINES / 2 : at) * ROW }} transition={still ? { duration: 0 } : { duration: 0.3, ease }} className="absolute right-1 top-[3.1rem] sm:right-0 sm:translate-x-1/2">
                    <Watcher step={step} over={over} lost={!k} still={still} />
                  </motion.div>
                </div>
                <div className="flex flex-col border-ink/10 p-5 pl-6 max-sm:border-t sm:border-l sm:pl-12">
                  <p className="text-[13px] leading-5 text-ink/65 max-sm:hidden">{t.reads}</p>
                  <div className="mt-2 min-h-[26.5rem] max-sm:hidden font-mono text-[11.5px] leading-[1.4]">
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
                  <motion.p initial={false} animate={{ opacity: over ? 1 : 0, y: over ? 0 : 6 }} transition={{ ...quick, delay: over && !still ? 0.4 : 0 }} className={`mt-auto min-h-10 text-[14px] sm:pt-3 font-medium leading-5 ${k ? "text-success-text" : "text-error-text"}`}>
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

function Watcher({ step, over, lost, still }: { step: number; over: boolean; lost: boolean; still: boolean }) {
  const puzzled = lost && step > 3;
  const angry = lost && over;
  const glad = !lost && over;
  const quick = still ? { duration: 0 } : { duration: 0.18 };
  const tone = angry ? "var(--color-error)" : glad ? "var(--color-success)" : puzzled ? "var(--color-warning)" : "var(--color-accent)";
  const open = angry ? "M4 24 Q28 15 52 24 Q28 41 4 24Z" : glad ? "M4 24 Q28 4 52 24 Q28 26 4 24Z" : puzzled ? "M4 24 Q28 9 52 24 Q28 38 4 24Z" : "M4 24 Q28 3 52 24 Q28 45 4 24Z";
  return (
    <div className="relative">
      <motion.svg viewBox="0 0 56 48" className="h-12 w-14 sm:h-[4.4rem] sm:w-[5.1rem] drop-shadow-lg" animate={!still && puzzled && !over ? { rotate: [0, -7, 6, 0] } : { rotate: 0 }} transition={{ duration: 0.3 }} key={puzzled && !over ? step : "calm"}>
        <defs>
          <clipPath id={`lid-${lost}`}>
            <path d={open} />
          </clipPath>
        </defs>
        <path d={open} fill="white" stroke={tone} strokeWidth="2.5" strokeLinejoin="round" className="transition-all duration-200" />
        <g clipPath={`url(#lid-${lost})`}>
          <motion.g key={step} initial={still || over ? false : { x: -11 }} animate={over ? { x: 0 } : { x: puzzled ? [-11, 8, -3, 9] : 11 }} transition={still ? { duration: 0 } : { duration: 0.34, ease: "linear" }}>
            <circle cx="28" cy="24" r="10.5" fill={tone} />
            <circle cx="28" cy="24" r="4.8" fill="var(--color-paper)" />
            <circle cx="31.5" cy="20.5" r="2" fill="white" />
          </motion.g>
        </g>
        <motion.path initial={false} animate={{ opacity: puzzled ? 1 : 0 }} transition={quick} d={angry ? "M10 6 L44 15" : "M12 8 Q26 1 42 10"} stroke={tone} strokeWidth="3" strokeLinecap="round" fill="none" />
      </motion.svg>
      <motion.span initial={false} animate={{ opacity: puzzled && !over ? 1 : 0, y: puzzled && !over ? 0 : 6 }} transition={quick} className="absolute left-[34%] -top-6 font-heading text-[24px] font-semibold leading-none text-warning-text">
        ?
      </motion.span>
    </div>
  );
}
