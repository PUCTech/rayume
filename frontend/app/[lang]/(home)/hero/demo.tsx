"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { useStill, ease } from "@/components/site";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { job, person, story } from "../story";

const KEYS = job.keywords;

const text = copy({
  en: {
    master: "Master Resume",
    asks: "What you'll work with",
    reqs: ["Services in Go backed by PostgreSQL", "Event streaming with Kafka", "APIs between services over gRPC"],
    tailoring: "Tailoring to the post",
    ready: "Ready to send",
    match: "Match with the post",
    download: "Download PDF",
    experience: "Experience",
    replay: "Play again",
    label: "Rayume tailoring Lucas Mendes's resume to a Nubank job post",
  },
  "pt-BR": {
    master: "Currículo mestre",
    asks: "Com o que você vai trabalhar",
    reqs: ["Serviços em Go com PostgreSQL", "Streaming de eventos com Kafka", "APIs entre serviços com gRPC"],
    tailoring: "Adaptando à vaga",
    ready: "Pronto para enviar",
    match: "Aderência à vaga",
    download: "Baixar PDF",
    experience: "Experiência",
    replay: "Ver de novo",
    label: "O Rayume adaptando o currículo de Lucas Mendes a uma vaga do Nubank",
  },
});

// 0 the Master Resume, 1 the post's keywords light up, 2 the bullets rewrite, 3 done. Each step's time on screen, ms.
// The first hold lets the hero's entrance settle before anything moves.
const STEPS = [1500, 1500, 2300, 4200];

// marks the given keywords inside a line of text
export function Marked({ line, on, keys = KEYS }: { line: string; on: boolean; keys?: readonly string[] }) {
  const parts = line.split(new RegExp(`(${keys.join("|")})`));
  return (
    <>
      {parts.map((p, i) =>
        keys.includes(p) ? (
          <span key={i} className={`-mx-[3px] rounded-[4px] px-[3px] transition-colors duration-500 ${on ? "bg-accent/10 text-accent-text" : ""}`}>
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

// the match number, counting to its new value
function Count({ to }: { to: number }) {
  const [n, setN] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let id = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1100);
      setN(Math.round(a + (to - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) id = requestAnimationFrame(tick);
      else from.current = to;
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return <span className="tabular-nums">{n}%</span>;
}

// The hero's product window, in the editorial look: white, hairlines, small radii. The Nubank post sits on the left,
// Lucas's Master Resume on the right. In view, the post's keywords light up, the bullets are rewritten in place
// around them and the match climbs from 54 to 92; it holds the finished state, then plays again while in view.
// Reduced motion shows the finished state.
export function Demo() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.35 });
  const [at, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const still = useStill();
  const step = still ? 3 : at;

  useEffect(() => {
    if (still || !seen) return;
    const id = window.setTimeout(() => setStep((n) => (n + 1) % STEPS.length), STEPS[step]);
    return () => window.clearTimeout(id);
  }, [step, seen, still, run]);

  const lit = step >= 1;
  const tailored = step >= 2;
  const done = step === 3;
  const match = tailored ? s.match.after : s.match.before;
  const state = done ? "ready" : tailored ? "busy" : "idle";

  return (
    <div ref={root} className="overflow-hidden rounded-[20px] bg-surface shadow-float">
      {/* the window reads as one picture; the replay button under it stays a button */}
      <div role="img" aria-label={t.label}>
        <div className="flex h-12 items-center gap-2 border-b border-ink/10 px-4 text-[13px]">
          <Mark className="h-4 w-auto shrink-0" />
          <span className="truncate text-ink/70">
            {person.name} <span className="px-1 text-ink/30">/</span> <span className="text-ink">{job.company}</span>
          </span>
          <span className="ml-auto grid shrink-0 justify-items-end">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={state}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: still ? 0 : 0.25, ease }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                  done ? "font-medium text-success-text" : tailored ? "font-medium text-accent-text" : "text-ink/70"
                }`}
              >
                {done ? (
                  <>
                    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                    {t.ready}
                  </>
                ) : tailored ? (
                  <span className="shimmer">{t.tailoring}</span>
                ) : (
                  t.master
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,14.5rem)_minmax(0,1fr)]">
          {/* the job post */}
          <div className="border-ink/10 p-4 max-md:border-b sm:p-5 md:border-r">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mist">
                <Image src={job.logo} alt="" width={20} height={20} className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium leading-snug">{s.role}</span>
                <span className="block truncate text-[13px] text-ink/70">{s.where}</span>
              </span>
            </div>
            <p className="mt-5 text-[12px] text-ink/70 max-md:hidden">{t.asks}</p>
            <ul className="mt-2 space-y-2 text-[13px] leading-snug text-ink/80 max-md:hidden">
              {t.reqs.map((r) => (
                <li key={r} className="flex gap-2">
                  <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-ink/40" />
                  <span>
                    <Marked line={r} on={lit} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-1.5 md:mt-5">
              {KEYS.map((k, i) => (
                <span
                  key={k}
                  style={{ transitionDelay: lit && !still ? `${i * 140}ms` : "0ms" }}
                  className={`rounded-md px-2 py-0.5 text-[12px] font-medium transition-colors duration-500 ${lit ? "bg-accent/10 text-accent-text" : "bg-ink/[0.05] text-ink/70"}`}
                >
                  {k}
                </span>
              ))}
            </div>
          </div>

          {/* the resume, on a quiet well */}
          <div className="bg-mist/50 p-3 sm:p-5">
            <div className="flex items-center gap-3 px-1 pb-3 text-[12px] text-ink/70">
              <span className="whitespace-nowrap">{t.match}</span>
              <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                <motion.span
                  initial={false}
                  animate={{ width: `${match}%` }}
                  transition={{ duration: still ? 0 : 1.1, ease }}
                  className="absolute inset-y-0 left-0 rounded-full bg-accent-deep"
                />
              </span>
              <span className="text-[13px] font-medium text-ink">
                <Count to={match} />
              </span>
            </div>
            {/* the sheet is always paper-white, like the PDF */}
            <div data-theme="light" className="rounded-lg bg-white px-4 py-4 text-ink shadow-card sm:px-6 sm:py-5">
              <p className="text-center font-[Times_New_Roman,Times,serif] text-[16px] tracking-[0.06em]">LUCAS MENDES</p>
              <p className="mt-0.5 text-center text-[10.5px] text-ink/70">
                São Paulo · {person.email} · {person.github}
              </p>
              <p className="mt-3 border-b border-ink/15 pb-1 font-[Times_New_Roman,Times,serif] text-[12px] tracking-[0.04em]">{t.experience}</p>
              <p className="mt-2 text-[12px] font-medium">{s.employer}</p>
              <ul className="mt-1.5 space-y-1.5">
                {s.master.map((before, i) => {
                  const after = s.tailored[i];
                  const same = before === after;
                  return (
                    <li key={i} className="flex gap-2 text-[12px] leading-snug">
                      <span aria-hidden className="mt-[6px] size-1 shrink-0 rounded-full bg-ink/50" />
                      {/* both versions share one grid cell, so the line crossfades in place and the sheet never jumps */}
                      <span className="grid min-w-0 flex-1">
                        <motion.span
                          initial={false}
                          animate={{ opacity: tailored && !same ? 0 : 1 }}
                          transition={{ duration: still ? 0 : 0.35, delay: tailored && !still ? 0.2 + i * 0.5 : 0, ease }}
                          className="[grid-area:1/1]"
                        >
                          <Marked line={before} on={lit} />
                        </motion.span>
                        {!same && (
                          <motion.span
                            initial={false}
                            animate={tailored ? { opacity: 1, y: 0 } : { opacity: 0, y: 3 }}
                            transition={{ duration: still ? 0 : 0.5, delay: tailored && !still ? 0.4 + i * 0.5 : 0, ease }}
                            className="[grid-area:1/1]"
                          >
                            <Marked line={after} on />
                          </motion.span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-14 items-center justify-between gap-3 border-t border-ink/10 px-2 sm:px-3">
        {/* the finished state stays put under reduced motion; otherwise a quiet way to watch it again */}
        {!still ? (
          <button
            type="button"
            onClick={() => (setStep(0), setRun((r) => r + 1))}
            className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98]"
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.8h2.8" />
            </svg>
            {t.replay}
          </button>
        ) : (
          <span />
        )}
        <motion.span
          aria-hidden
          initial={false}
          animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
          transition={{ duration: still ? 0 : 0.4, ease }}
          className="mr-1 inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-deep px-4 text-[13px] font-medium text-white"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
          </svg>
          {t.download}
        </motion.span>
      </div>
    </div>
  );
}
