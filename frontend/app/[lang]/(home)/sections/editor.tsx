"use client";

import { motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { ArrowCounterClockwise } from "@/components/icons";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { person } from "../story";
import { Chapter, Morph, Note, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Edit the page, not the code.",
    rest: "Rayume typesets in LaTeX, so the spacing comes out right and you never have to touch it.",
    alt: "Lucas's resume in the editor: a line is picked, reworded, and the LaTeX beside it follows",
    file: "Lucas Mendes, Nubank",
    tools: ["Shorter", "Result first", "Plainer"],
    undo: "Undo",
    notes: [
      ["Click a line and type.", "The PDF redraws as you write, so what you see is what you send."],
      ["Or say what’s wrong with it.", "“Too long.” “Lead with the number.” Only that line changes, and you can undo it."],
      ["The source is yours.", "Open Code mode to read or edit the LaTeX. Most people never do."],
    ],
  },
  "pt-BR": {
    title: "Edite a página, não o código.",
    rest: "O Rayume diagrama em LaTeX, então o espaçamento sai certo e você nunca precisa mexer nele.",
    alt: "O currículo do Lucas no editor: uma linha é escolhida e reescrita, e o LaTeX ao lado acompanha",
    file: "Lucas Mendes, Nubank",
    tools: ["Mais curto", "Resultado primeiro", "Mais simples"],
    undo: "Desfazer",
    notes: [
      ["Clique em uma linha e digite.", "O PDF se refaz enquanto você escreve: o que você vê é o que você envia."],
      ["Ou diga o que está errado.", "“Longo demais.” “Comece pelo número.” Só aquela linha muda, e dá para desfazer."],
      ["O código é seu.", "Abra o modo Código para ler ou editar o LaTeX. A maioria nunca abre."],
    ],
  },
});

const jobs = [
  {
    at: "Lumen Labs",
    role: "Junior Full Stack Engineer",
    when: "February 2025 – Present",
    lines: [
      ["Cut the main dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination, Redis caching and lazy-loaded charts.", "Cut the dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination and Redis caching."],
      ["Review pull requests and mentor two interns on testing; raised backend test coverage from 41% to 78%.", "Raised backend test coverage from 41% to 78% while reviewing pull requests and mentoring two interns."],
    ],
  },
  {
    at: "Quintal Logística",
    role: "Frontend Developer Intern",
    when: "January 2024 – June 2024",
    lines: [["Developed a real-time delivery tracking map with Next.js and WebSockets covering 400 daily routes.", "Built a live delivery map in Next.js and WebSockets covering 400 routes a day."]],
  },
];
const flat = jobs.flatMap((j) => j.lines);
const tex = (s: string) => s.replace(/%/g, "\\%").replace(/’/g, "'");

export function Editor() {
  const t = text[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>([1500, 2600, 1500, 2600, 1500, 4800]);
  const line = Math.floor(step / 2);
  const changed = step % 2 === 1;
  const now = (i: number) => flat[i][i < line || (i === line && changed) ? 1 : 0];
  const soft = still ? { duration: 0 } : { duration: 0.35, ease };
  let n = 0;
  let m = 0;

  return (
    <Chapter labelledBy="editor-title">
      <Statement id="editor-title" rest={t.rest} className="mx-auto text-center">
        {t.title}
      </Statement>

      <div ref={ref} role="img" aria-label={t.alt} className="relative mt-10 md:mt-16">
        <div aria-hidden className="overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_9%,transparent),0_32px_64px_-24px_rgb(12_14_20/0.22)]">
          <div className="flex h-14 items-center gap-2.5 border-b border-ink/10 px-4 text-[13px] font-medium">
            <Mark className="h-4 w-auto shrink-0" />
            <span className="truncate max-sm:hidden">{t.file}</span>
            <div className="ml-auto flex items-center gap-0.5">
              {t.tools.map((tool, i) => (
                <span key={tool} className="relative whitespace-nowrap rounded-full px-2.5 py-1.5 max-sm:text-[12px] sm:px-3.5">
                  {i === line && <motion.span layoutId="editor-tool" transition={soft} className="absolute inset-0 rounded-full bg-ink" />}
                  <span className={`relative transition-colors duration-300 ${i === line ? "text-on-ink" : "text-ink/70"}`}>{tool}</span>
                </span>
              ))}
              <span className={`ml-1 flex items-center gap-1.5 whitespace-nowrap border-l border-ink/10 pl-3.5 pr-1 transition-opacity duration-300 max-md:hidden ${changed ? "" : "opacity-40"}`}>
                <ArrowCounterClockwise className="size-3.5" />
                {t.undo}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div className="overflow-hidden border-r border-ink/10 py-6 font-mono text-[12px] leading-5 text-ink/60 max-lg:hidden">
              {jobs.map((j) => (
                <div key={j.at} className="mb-5">
                  <p className="px-6">
                    <span className="text-accent-text">\job</span>
                    {`{${j.at}}`}
                  </p>
                  <p className="px-6">{`     {${j.role}}`}</p>
                  {j.lines.map(() => {
                    const i = m++;
                    const on = i === line;
                    return (
                      <motion.p key={i} initial={false} animate={{ backgroundColor: on ? "color-mix(in oklab, var(--color-accent) 9%, transparent)" : "color-mix(in oklab, var(--color-accent) 0%, transparent)" }} transition={soft} className={`min-h-[5.5rem] px-6 py-1 transition-colors duration-300 ${on ? "text-ink" : ""}`}>
                        <span className="text-accent-text">\item</span> <span className={`transition-opacity duration-300 ${still ? "" : "delay-150"}`}>{tex(now(i))}</span>
                      </motion.p>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="relative h-[36rem] overflow-hidden bg-mist sm:h-[36rem]">
              <div data-theme="light" className="absolute left-5 right-[-14%] top-8 bg-white px-6 pb-24 pt-9 font-['Times_New_Roman',Times,serif] text-ink shadow-float sm:left-14 sm:right-[-5%] sm:top-12 sm:px-14 sm:pt-14">
                <p className="text-center text-[30px] leading-none sm:text-[40px]">{person.name}</p>
                <p className="mt-3 text-center text-[13px] text-ink/75 sm:text-[15px]">
                  {person.email} | {person.github}
                </p>
                {jobs.map((j) => (
                  <div key={j.at} className="mt-7 border-t border-ink/60 pt-3 sm:mt-9">
                    <p className="flex justify-between gap-4 text-[16px] font-bold sm:text-[18px]">
                      {j.at}
                      <span className="shrink-0 text-[14px] font-normal italic max-sm:hidden">{j.when}</span>
                    </p>
                    <p className="text-[14px] italic sm:text-[16px]">{j.role}</p>
                    {j.lines.map(() => {
                      const i = n++;
                      const on = i === line;
                      return (
                        <div key={i} className="relative mt-3 pr-[12%] sm:pr-[4%]">
                          <motion.span initial={false} animate={{ opacity: on ? 1 : 0 }} transition={soft} className="absolute -inset-x-3 -inset-y-1.5 rounded-lg bg-accent/[0.08] ring-1 ring-accent/50 sm:right-[2%]" />
                          <p className="relative min-h-[4.2rem] text-[15px] leading-[1.4] sm:min-h-[3.1rem] sm:text-[18px]">
                            <Morph text={`• ${now(i)}`} still={still} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-3 md:gap-0">
        {t.notes.map(([title, body]) => (
          <Note key={title} title={title} className="border-l border-ink/10 pl-6 md:pr-10">
            {body}
          </Note>
        ))}
      </div>
    </Chapter>
  );
}
