"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useInView } from "motion/react";
import { Section, SectionHead, useStill, ease } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { job, story } from "../story";
import { BrandLogo } from "../brand-logo";
import { Place, Plush } from "../sewn";

const text = copy({
  en: {
    title: "Then edit it like a document.",
    lead: "Click any line and type, or let Rayume rewrite them for the job. The LaTeX PDF is typeset again in under a second.",
    role: "Backend Engineer",
    status: { idle: "Up to date", busy: "Typesetting…", done: "Typeset in 0.3\u00a0s" },
    alt: "Lucas Mendes's resume in the Rayume editor, with one bullet clicked into",
    cursors: [`${job.company} terms`, "Number first", "Shorter", "Stronger verb", "ATS keywords"],
  },
  "pt-BR": {
    title: "Depois, edite como um documento.",
    lead: "Clique em qualquer linha e digite, ou deixe o Rayume reescrever para a vaga. O\u00a0PDF em LaTeX é diagramado de novo em menos de um segundo.",
    role: "Engenheiro de Backend",
    status: { idle: "Em dia", busy: "Diagramando…", done: "Diagramado em 0,3\u00a0s" },
    alt: "O currículo de Lucas Mendes no editor do Rayume, com um tópico selecionado",
    cursors: [`Termos da ${job.company}`, "Número primeiro", "Mais curto", "Verbo mais forte", "Palavras-chave ATS"],
  },
});

// Five lines of Lucas's page (modern.png), where they sit (centre, % of the page) and where a cursor rests on
// each, with the rewrites Rayume cycles through. The resume is in English (resumes keep their own language), so
// these don't follow the page's language. No new facts: every rewrite keeps the numbers already on the page.
const lines = [
  { y: 17.76, x: 70, v: [
    "Cut the main dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination, Redis caching and lazy-loaded charts.",
    "Cut median dashboard load from 3.8 s to 1.1 s through cursor pagination, Redis caching and lazy charts.",
    "Cut the dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination and Redis caching.",
  ] },
  { y: 22.32, x: 30, v: [
    "Review pull requests and mentor two interns on testing; raised backend test coverage from 41% to 78%.",
    `${story.en.tailored[2]}.`,
    "Raised backend test coverage from 41% to 78% while reviewing pull requests and mentoring two interns.",
  ] },
  { y: 27.95, x: 60, v: [
    "Built the course progress API in TypeScript and NestJS for 30,000 students, with role-based access for teachers and admins.",
    "Built a course progress API serving 30,000 students, with role-based access for teachers and admins.",
    "Designed the course progress REST API in NestJS for 30,000 students, with role-based access control.",
  ] },
  { y: 31.12, x: 22, v: [
    "Set up GitHub Actions pipelines with linting, tests and preview deployments for every pull request.",
    "Set up CI in GitHub Actions running lint, tests and a preview deployment on every pull request.",
    "Automated linting, tests and preview deployments for every pull request with GitHub Actions.",
  ] },
  { y: 36.76, x: 48, v: [
    "Developed a real-time delivery tracking map with Next.js and WebSockets covering 400 daily routes.",
    "Built a live delivery tracking map in Next.js and WebSockets covering 400 routes a day.",
    "Tracked 400 daily delivery routes on a real-time map built with Next.js and WebSockets.",
  ] },
];
const N = lines.length;
const TICK = 700; // a cursor moves every 0.7 s, so the page changes about once a second
const SWAP = 450; // after it lands on its line

type Edit = { id: number; c: number; l: number; v: number };

// "Edit it like a document": five Rayume cursors, each with its own job (the Nubank terms, the number first,
// shorter...), work over Lucas's page at once like a team in a shared doc. In turn each one glides to a line,
// selects it and retypesets it; every round they swap lines, so the order keeps changing. Each line is drawn in
// HTML over a white mask at its exact place on the page, so it can change. Only while on screen; reduced motion
// shows each cursor resting on its line with the first rewrite in place.
export function Editor() {
  const t = text[useLang()];
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const onScreen = useInView(ref);
  const run = seen && onScreen && !still;
  const [tick, setTick] = useState(0);
  const [pos, setPos] = useState<number[]>(() => Array.from({ length: N }, () => -1));
  const [variant, setVariant] = useState<number[]>(() => Array(N).fill(0));
  const [hot, setHot] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Edit[]>([]);

  useEffect(() => {
    if (!run) return;
    // round r sends cursor c to line (c + 2r) mod 5: every line gets one cursor a round, a different one each time
    const c = tick % N;
    const l = (c + Math.floor(tick / N) * 2) % N;
    const move = setTimeout(() => {
      setPos((p) => p.map((x, i) => (i === c ? l : x)));
      setHot((h) => [...h.filter((x) => x !== l), l]);
    }, 0);
    const swap = setTimeout(() => {
      setVariant((v) => v.map((x, i) => (i === l ? (x + 1) % 3 : x)));
      setLog((g) => [{ id: tick, c, l, v: (Math.floor(tick / N) + 1) % 3 }, ...g].slice(0, 4));
      setBusy(true);
      setTimeout(() => setBusy(false), 320);
      setTimeout(() => setHot((h) => h.filter((x) => x !== l)), 380);
    }, SWAP);
    const next = setTimeout(() => setTick((k) => k + 1), TICK);
    return () => {
      clearTimeout(move);
      clearTimeout(swap);
      clearTimeout(next);
    };
  }, [run, tick]);

  const at = (c: number) => (still ? c : pos[c]);
  const shown = (l: number) => (still ? 1 : variant[l]);
  const status = !still && log.length === 0 ? t.status.idle : busy ? t.status.busy : t.status.done;
  const quick = still ? { duration: 0 } : { duration: 0.3, ease };

  return (
    <Section id="editor" labelledBy="editor-h">
      <SectionHead id="editor-h" title={t.title} lead={t.lead} titleWidth="max-w-[16ch]" />

      <div ref={ref} className="mt-10 overflow-hidden rounded-[32px] bg-surface shadow-float lg:mt-12">
        {/* the editor's bar: which version, and whether the PDF is current */}
        <div className="flex h-12 items-center justify-between gap-4 border-b border-ink/10 px-4 sm:px-5">
          <p className="flex min-w-0 items-center gap-2.5 text-[14px] font-medium">
            <BrandLogo src={job.logo} color={job.brand} size={16} tile />
            <span className="truncate">
              {job.company}
              <span className="max-sm:hidden">, {t.role}</span>
            </span>
          </p>
          <p className="flex shrink-0 items-center gap-2 text-[13px] text-ink/70">
            <span aria-hidden className={`size-1.5 rounded-full transition-colors duration-300 ${busy ? "bg-accent" : "bg-ink/30"}`} />
            {status}
          </p>
        </div>

        {/* the canvas: the page runs past the bottom edge, like a long PDF in a viewer */}
        <div className="relative isolate overflow-hidden bg-tint px-4 pt-5 sm:px-10 sm:pt-10 lg:h-[480px] lg:px-14 lg:pt-12">
          <Place hills="#e0785c" sky="#ffc48f" sun={[0.72, 0.4]} />
          <Plush who="zeca" className="absolute -bottom-3 right-6 w-52 max-lg:hidden xl:right-14" />
          <div className="relative w-full max-lg:aspect-[2000/1250] max-lg:overflow-hidden lg:w-[62%]">
            <div className="@container relative aspect-[2000/2589] w-full rounded-t-[24px] bg-white shadow-float">
              <Image src="/resumes/modern.png" alt={t.alt} fill sizes="(min-width: 1024px) 680px, 92vw" className="rounded-t-[24px] object-cover" />

              {lines.map((line, l) => (
                <div key={l} aria-hidden className="absolute left-[7.2%] right-[4.6%] h-[1.5%] bg-white" style={{ top: `${line.y - 0.75}%` }}>
                  <motion.span
                    initial={false}
                    animate={{ opacity: hot.includes(l) ? 1 : 0 }}
                    transition={quick}
                    className="absolute -inset-x-[0.8%] -inset-y-[22%] rounded-[3px] bg-accent/10 ring-1 ring-accent/40"
                  />
                  <span className="absolute inset-0 flex items-center whitespace-nowrap font-[Helvetica,Arial,sans-serif] text-[1.49cqw] leading-none text-[#111]">
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        key={shown(l)}
                        initial={{ opacity: 0, filter: "blur(2px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        exit={{ opacity: 0, filter: "blur(2px)" }}
                        transition={quick}
                        className="relative"
                      >
                        {line.v[shown(l)]}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </div>
              ))}

              {/* the cursors, waiting under the page until the demo starts, then flying in one by one */}
              {t.cursors.map((label, c) => {
                const l = at(c);
                const style: CSSProperties = l < 0 ? { left: `${14 + c * 16}%`, top: "105%" } : { left: `${lines[l].x}%`, top: `${lines[l].y}%` };
                return (
                  <motion.div
                    key={c}
                    aria-hidden
                    initial={false}
                    animate={style as never}
                    transition={still ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 20, mass: 0.8 }}
                    className="pointer-events-none absolute z-10"
                  >
                    <svg viewBox="0 0 16 20" className="size-3.5 drop-shadow-[0_1px_1px_rgb(0_0_0/0.2)] sm:size-4">
                      <path d="M1 1 L1 16 L5.2 12.2 L8 18.5 L10.6 17.4 L7.9 11.2 L13.5 11.2 Z" className="fill-accent-deep stroke-white" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                    <span className="ml-2.5 -mt-0.5 block w-max rounded-full bg-accent-deep px-2 py-0.5 text-[10px] font-medium text-white shadow-card sm:text-[11.5px]">{label}</span>
                  </motion.div>
                );
              })}

              {/* desktop: the newest changes, beside the page */}
              <ol aria-hidden className="absolute left-[calc(100%+32px)] top-[4%] grid w-[min(320px,calc(61%-32px))] gap-2.5 max-lg:hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  {(still ? lines.map((_, l) => ({ id: l, c: l, l, v: 1 })).slice(0, 4) : log).map((e) => (
                    <motion.li
                      key={e.id}
                      layout={!still}
                      initial={{ opacity: 0, y: -10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={quick}
                      className="rounded-2xl bg-surface p-3.5 shadow-card"
                    >
                      <p className="flex items-center gap-2 text-[12.5px] text-ink/70">
                        <span className="size-1.5 rounded-full bg-accent-deep" />
                        {t.cursors[e.c]}
                      </p>
                      <p lang="en" className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-ink">
                        {lines[e.l].v[e.v]}
                      </p>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
