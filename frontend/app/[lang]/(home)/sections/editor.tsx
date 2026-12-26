"use client";

import { motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { ArrowCounterClockwise } from "@/components/icons";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { Paper, resume } from "../paper";
import { Chapter, Morph, Note, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Edit the page, not the code.",
    rest: "LaTeX makes the best-looking resumes there are, and it reads like the left side of this window. You only ever touch the right.",
    label: "Lucas's resume in the editor",
    how: "Say what to change",
    file: "Lucas Mendes, Nubank",
    source: "What Rayume writes",
    tools: ["“Shorter”", "“Result first”", "“Plainer”"],
    undo: "Undo",
    after: [
      "Cut the dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination and Redis caching.",
      "Raised backend test coverage from 41% to 78% while reviewing pull requests and mentoring two interns.",
      "Built a live delivery map in Next.js and WebSockets, covering 400 routes a day.",
    ],
    notes: [
      ["Click a line and type.", "The PDF redraws as you write, so what you see is what you send."],
      ["Or say what’s wrong with it.", "“Too long.” “Lead with the number.” Only that line changes, and you can undo it."],
      ["The code is there if you want it.", "Open Code mode to read or edit the LaTeX. Most people never do."],
    ],
  },
  "pt-BR": {
    title: "Edite a página, não o código.",
    rest: "O LaTeX faz os currículos mais bonitos que existem, e é assim que ele se escreve, à esquerda. Você só mexe na direita.",
    label: "O currículo do Lucas no editor",
    how: "Dizer o que mudar",
    file: "Lucas Mendes, Nubank",
    source: "O que o Rayume escreve",
    tools: ["“Mais curto”", "“Resultado antes”", "“Mais simples”"],
    undo: "Desfazer",
    after: [
      "Reduzi o tempo de carregamento do painel de 3,8 s para 1,1 s com paginação por cursor e cache em Redis.",
      "Levei a cobertura de testes do backend de 41% para 78%, revisando pull requests e orientando dois estagiários.",
      "Fiz um mapa de entregas ao vivo em Next.js e WebSockets, com 400 rotas por dia.",
    ],
    notes: [
      ["Clique em uma linha e digite.", "O PDF se refaz enquanto você escreve: o que você vê é o que você envia."],
      ["Ou diga o que está errado.", "“Longo demais.” “Comece pelo número.” Só aquela linha muda, e dá para desfazer."],
      ["O código está lá, se você quiser.", "Abra o modo Código para ler ou editar o LaTeX. A maioria nunca abre."],
    ],
  },
});

const spots = [
  [0, 1],
  [0, 3],
  [2, 0],
];
const preamble = String.raw`\documentclass[letterpaper,11pt]{article}
\usepackage[letterpaper,margin=0.5in]{geometry}
\usepackage[usenames,dvipsnames]{color}
\usepackage{titlesec,enumitem,latexsym}
\ifPDFTeX\input{glyphtounicode}\pdfgentounicode=1\fi
\titleformat{\section}{\vspace{-4pt}\scshape\raggedright\large}
  {}{0em}{}[\color{black}\titlerule \vspace{-5pt}]
\setlist[itemize]{leftmargin=0.38in,label=\textbullet,
  itemsep=0pt,parsep=0pt,topsep=1pt,before=\small}
\newcommand{\role}[4]{\ifx\relax#1\relax\textbf{#3}\hfill #4\par
  \else\textbf{#1}\hfill #2\par{\small\textit{#3}\hfill
  \textit{#4}}\par\fi}
\AtBeginDocument{\let\bullet\mid}
\begin{document}
\resheader{Lucas Mendes}{\underline{\href{mailto:lucas@
  lucasmendes.dev}{lucas@lucasmendes.dev}} $\bullet$ \dots}`.split("\n");
const special: Record<string, string> = { "\\": "\\textbackslash{}", "%": "\\%", $: "\\$", "’": "'" };
const tex = (s: string) => s.replace(/[\\%$’]/g, (c) => special[c]).replace(/ s /g, "\\,s ");
const paint = (s: string) =>
  s.split(/(\\[A-Za-z]+|[{}[\]]|#\d)/).map((p, i) => (
    <span key={i} className={p[0] === "\\" ? "text-accent-text" : /^[{}[\]]$/.test(p) ? "text-ink/40" : p[0] === "#" ? "text-warning-text" : ""}>
      {p}
    </span>
  ));

export function Editor() {
  const lang = useLang();
  const t = text[lang];
  const jobs = resume[lang].jobs;
  const { ref, still, step, pick } = useSteps<HTMLDivElement>([650, 1400, 650, 1400, 650, 2600]);
  const at = Math.floor(step / 2);
  const changed = step % 2 === 1;
  const quick = still ? { duration: 0 } : { duration: 0.26, ease };
  const now = (i: number) => (i < at || (i === at && changed) ? t.after[i] : jobs[spots[i][0]].lines[spots[i][1]]);
  const code = [
    ...preamble,
    "\\ressection{" + resume[lang].heads[0] + "}",
    `\\role{${jobs[0].at}}{${jobs[0].place}}`,
    `  {${jobs[0].role}}{${jobs[0].when.replace("–", "--")}}`,
    "\\begin{itemize}",
  ];

  return (
    <Chapter ground="middle" labelledBy="editor-title">
      <Statement id="editor-title" rest={t.rest} className="mx-auto text-center">
        {t.title}
      </Statement>

      <div ref={ref} role="group" aria-label={t.label} className="mt-10 overflow-hidden rounded-2xl bg-surface shadow-float md:mt-16">
        <div className="flex items-center gap-2.5 px-3 py-2.5 text-[14px] font-medium md:px-5">
          <Mark className="h-4 w-auto shrink-0 max-md:hidden" />
          <span className="truncate max-md:hidden">{t.file}</span>
          <div role="group" aria-label={t.how} className="flex flex-1 items-center gap-0.5 max-[359px]:flex-wrap md:ml-auto md:flex-none">
            {t.tools.map((tool, i) => (
              <button key={tool} type="button" aria-pressed={i === at} onClick={() => pick(i * 2 + 1)} className="relative h-11 whitespace-nowrap rounded-full px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-md:flex-1 max-sm:text-[13px] md:px-4">
                {i === at && <motion.span layoutId="editor-tool" transition={quick} className="absolute inset-0 rounded-full bg-accent-deep" />}
                <span className={`relative transition-colors duration-200 ${i === at ? "text-white" : "text-ink/70 hover:text-ink"}`}>{tool}</span>
              </button>
            ))}
          </div>
          <button type="button" disabled={!changed} onClick={() => pick(at * 2)} className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-ink outline-none transition-colors duration-200 enabled:hover:bg-ink/[0.05] focus-visible:ring-2 focus-visible:ring-accent-text disabled:text-ink/45 max-md:hidden">
            <ArrowCounterClockwise className="size-4" />
            {t.undo}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:h-[46rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          <div aria-hidden className="relative h-44 overflow-hidden bg-mist px-5 pt-5 font-mono text-[11px] leading-[1.7] text-ink/65 lg:h-auto lg:pt-6">
            {code.map((l, i) => (
              <p key={i} className="flex gap-4 whitespace-pre">
                <span className="w-5 shrink-0 select-none text-right tabular-nums text-ink/70">{i + 1}</span>
                <span>{paint(l)}</span>
              </p>
            ))}
            {jobs[0].lines.concat(jobs[2].lines[0]).map((l, i) => {
              const spot = [-1, 0, -1, 1, 2][i];
              const on = spot === at;
              return (
                <p key={i} className={`-mx-5 flex gap-4 px-5 transition-colors duration-200 ${on ? "bg-accent/[0.12] text-ink" : ""}`}>
                  <span className="w-5 shrink-0 text-right tabular-nums text-ink/70">{code.length + 1 + i}</span>
                  <span className="line-clamp-3">{paint(`  \\item ${tex(spot < 0 ? l : now(spot))}`)}</span>
                </p>
              );
            })}
            <span className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-mist to-transparent" />
            <span className="absolute bottom-5 left-5 rounded-full bg-surface px-3.5 py-2 font-sans text-[13px] font-medium leading-5 text-ink shadow-float">{t.source}</span>
          </div>

          <div className="relative h-[30rem] overflow-hidden bg-[linear-gradient(160deg,var(--color-wash),var(--color-sky))] sm:h-[40rem] lg:h-auto">
            <Paper
              lang={lang}
              className="absolute left-4 right-[-46%] top-5 min-h-[60rem] rounded-tl-[4px] shadow-float sm:left-10 sm:right-10 sm:top-10 sm:rounded-t-[4px]"
              line={(j, i) => {
                const spot = spots.findIndex(([a, b]) => a === j && b === i);
                if (spot < 0) return null;
                const on = spot === at;
                return (
                  <span className="relative block">
                    <motion.span initial={false} animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 1.02 }} transition={quick} className="absolute -left-[0.35em] -right-[0.6em] -inset-y-[0.2em] rounded-[5px] bg-accent/[0.1] ring-[1.5px] ring-accent" />
                    <span className="relative">
                      <Morph text={now(spot)} still={still} quick />
                    </span>
                  </span>
                );
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:mt-14 md:grid-cols-3 md:gap-10">
        {t.notes.map(([title, body]) => (
          <Note key={title} title={title} className="max-w-[40ch]">
            {body}
          </Note>
        ))}
      </div>
    </Chapter>
  );
}
