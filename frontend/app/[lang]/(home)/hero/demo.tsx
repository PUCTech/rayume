"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { useLang } from "../../lang";
import { Mark } from "../../logo";

// The keywords the posting asks for; the tailored bullets mark the same words.
const KEYS = ["Go", "PostgreSQL", "Kafka", "gRPC"] as const;

type Bullet = { before: string; after: string };
const text = copy({
  en: {
    url: "rayume.com/resumes/nubank",
    posting: "Job post",
    role: "Backend Engineer",
    where: "São Paulo, hybrid",
    asks: "What you'll work with",
    reqs: ["Services in Go backed by PostgreSQL", "Event streaming with Kafka", "APIs between services over gRPC"],
    resume: "Resume",
    tailoring: "Tailoring to the post",
    ready: "Ready to send",
    match: "Match",
    download: "Download PDF",
    experience: "Experience",
    job: "Lumen Labs, Junior Backend Engineer",
    bullets: [
      { before: "Worked on backend services for a scheduling platform", after: "Shipped Go and PostgreSQL services for a scheduling platform used by 1,200 clinics" },
      { before: "Helped with messaging between services", after: "Moved service messaging to Kafka, cutting failed syncs by 40%" },
      { before: "Wrote tests and reviewed code", after: "Raised test coverage from 41% to 78% and reviewed every gRPC change" },
    ] as Bullet[],
    replay: "Play again",
    label: "Rayume tailoring Lucas Mendes's resume to a Nubank job post",
  },
  "pt-BR": {
    url: "rayume.com/resumes/nubank",
    posting: "Vaga",
    role: "Engenheiro de Backend",
    where: "São Paulo, híbrido",
    asks: "Com o que você vai trabalhar",
    reqs: ["Serviços em Go com PostgreSQL", "Streaming de eventos com Kafka", "APIs entre serviços com gRPC"],
    resume: "Currículo",
    tailoring: "Adaptando à vaga",
    ready: "Pronto para enviar",
    match: "Aderência",
    download: "Baixar PDF",
    experience: "Experiência",
    job: "Lumen Labs, Engenheiro de Backend Júnior",
    bullets: [
      { before: "Trabalhou em serviços de backend de uma plataforma de agendamento", after: "Entregou serviços em Go e PostgreSQL para uma plataforma de agendamento usada por 1.200 clínicas" },
      { before: "Ajudou na troca de mensagens entre serviços", after: "Levou a troca de mensagens entre serviços para o Kafka, com 40% menos falhas de sincronização" },
      { before: "Escreveu testes e revisou código", after: "Levou a cobertura de testes de 41% para 78% e revisou cada mudança em gRPC" },
    ],
    replay: "Ver de novo",
    label: "O Rayume adaptando o currículo de Lucas Mendes a uma vaga do Nubank",
  },
});

// 0 the post, 1 its keywords light up, 2 the bullets rewrite, 3 done. Each step's time on screen, in ms.
const STEPS = [900, 1500, 2100, 4200];
const ease = [0.22, 1, 0.36, 1] as const;
const noop = () => () => {};

// marks the posting's keywords inside a line of text
function Marked({ line, on }: { line: string; on: boolean }) {
  const parts = line.split(new RegExp(`(${KEYS.join("|")})`));
  return (
    <>
      {parts.map((p, i) =>
        (KEYS as readonly string[]).includes(p) ? (
          <span
            key={i}
            className={`-mx-0.5 rounded-[5px] px-0.5 transition-colors duration-500 ${on ? "bg-accent/15 text-accent-text" : ""}`}
          >
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Score({ value }: { value: number }) {
  const r = 15.5;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 36 36" className="size-11 -rotate-90" aria-hidden>
      <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="3" />
      <motion.circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="var(--color-accent-deep)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={false}
        animate={{ strokeDashoffset: c * (1 - value / 100) }}
        transition={{ duration: 1.1, ease }}
      />
    </svg>
  );
}

// the number under the ring, counting to its new value
function Count({ to }: { to: number }) {
  const [n, setN] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let id = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1100);
      const v = Math.round(a + (to - a) * (1 - Math.pow(1 - k, 3)));
      setN(v);
      if (k < 1) id = requestAnimationFrame(tick);
      else from.current = to;
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return <span className="tabular-nums">{n}%</span>;
}

function Panel({ title, children, className = "" }: { title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-surface/85 p-4 shadow-card sm:p-5 ${className}`}>
      <p className="text-[12px] font-medium text-ink/70">{title}</p>
      {children}
    </div>
  );
}

// The hero's product window: a job post on the left, the resume on the right. When it scrolls into view the post's
// keywords light up, the bullets are rewritten around them and the match climbs; it holds the finished state, then
// plays again while it stays in view. Reduced motion shows the finished state.
export function Demo() {
  const t = text[useLang()];
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.35 });
  const [at, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const still = useSyncExternalStore(noop, reducedMotion, () => false);
  const step = still ? 3 : at;

  useEffect(() => {
    if (still || !seen) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEPS[step]);
    return () => window.clearTimeout(id);
  }, [step, seen, still, run]);

  const lit = step >= 1;
  const tailored = step >= 2;
  const done = step === 3;

  return (
    <div ref={root} className="relative">
      {/* the glass frame, with the window inside it; read as one picture (the button below stays a button) */}
      <div role="img" aria-label={t.label} className="glass rounded-[28px] p-2 sm:p-2.5">
        <div className="overflow-hidden rounded-[22px] bg-paper/80 shadow-card">
          {/* window bar */}
          <div className="flex items-center gap-3 border-b border-ink/[0.07] px-4 py-3">
            <span className="flex gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
            </span>
            <span className="mx-auto rounded-full bg-ink/[0.05] px-3 py-1 text-[12px] text-ink/70 max-sm:hidden">{t.url}</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={done ? "ready" : tailored ? "busy" : "idle"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium sm:ml-0 ${
                  done ? "bg-success/12 text-success-text" : tailored ? "bg-accent/10 text-accent-text" : "text-ink/50"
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
                  <Mark className="h-3.5 w-auto" />
                )}
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-[0.82fr_1.18fr] md:gap-4">
            {/* the job post */}
            <Panel title={t.posting}>
              <div className="mt-3 flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#820ad1]">
                  <Image src="/logos/nubank.svg" alt="" width={24} height={24} className="h-auto w-6 brightness-0 invert" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">{t.role}</span>
                  <span className="block text-[13px] text-ink/70">Nubank · {t.where}</span>
                </span>
              </div>
              <p className="mt-4 text-[12px] font-medium text-ink/70">{t.asks}</p>
              <ul className="mt-2 space-y-2 text-[13.5px] leading-snug text-ink/80">
                {t.reqs.map((r) => (
                  <li key={r} className="flex gap-2">
                    <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-ink/40" />
                    <span>
                      <Marked line={r} on={lit} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-1.5 max-md:hidden">
                {KEYS.map((k, i) => (
                  <motion.span
                    key={k}
                    initial={false}
                    animate={lit ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0.45, scale: 0.96, y: 2 }}
                    transition={{ delay: lit && !still ? i * 0.18 : 0, duration: 0.4, ease }}
                    className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors duration-500 ${lit ? "bg-accent-deep text-white" : "bg-ink/[0.06] text-ink/70"}`}
                  >
                    {k}
                  </motion.span>
                ))}
              </div>
            </Panel>

            {/* the resume */}
            <Panel
              title={
                <span className="flex items-center justify-between">
                  {t.resume}
                  <span className="flex items-center gap-2 text-ink">
                    <span className="text-right">
                      <span className="block text-[11px] font-normal text-ink/70">{t.match}</span>
                      <span className="block text-[15px] font-semibold leading-none">
                        <Count to={tailored ? 92 : 54} />
                      </span>
                    </span>
                    <Score value={tailored ? 92 : 54} />
                  </span>
                </span>
              }
            >
              <div data-theme="light" className="mt-3 rounded-xl bg-white p-4 text-ink shadow-card sm:p-5">
                <p className="text-center font-[Times_New_Roman,Times,serif] text-[17px] tracking-[0.02em]">LUCAS MENDES</p>
                <p className="mt-0.5 text-center text-[10.5px] text-ink/55">São Paulo · lucas@lucasmendes.dev · github.com/lucasm</p>
                <p className="mt-4 border-b border-ink/15 pb-1 text-[11px] font-semibold tracking-[0.04em]">{t.experience}</p>
                <p className="mt-2 text-[12px] font-semibold">{t.job}</p>
                <ul className="mt-1.5 space-y-1.5">
                  {t.bullets.map((b, i) => (
                    <li key={i} className="flex gap-2 text-[12.5px] leading-snug">
                      <span aria-hidden className="mt-[6px] size-1 shrink-0 rounded-full bg-ink/50" />
                      {/* both versions share one grid cell, so the line crossfades in place and the sheet never jumps */}
                      <span className="grid min-w-0 flex-1">
                        <motion.span
                          initial={false}
                          animate={tailored ? { opacity: 0, filter: "blur(4px)" } : { opacity: 1, filter: "blur(0px)" }}
                          transition={{ duration: still ? 0 : 0.4, delay: tailored && !still ? 0.3 + i * 0.45 : 0, ease }}
                          className="[grid-area:1/1] text-ink/70"
                        >
                          {b.before}
                        </motion.span>
                        <motion.span
                          initial={false}
                          animate={tailored ? { opacity: 1, filter: "blur(0px)", y: 0 } : { opacity: 0, filter: "blur(4px)", y: 3 }}
                          transition={{ duration: still ? 0 : 0.5, delay: tailored && !still ? 0.45 + i * 0.45 : 0, ease }}
                          className="[grid-area:1/1]"
                        >
                          <Marked line={b.after} on />
                        </motion.span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <motion.span
                  initial={false}
                  animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                  transition={{ duration: 0.4, ease }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent-deep px-3.5 py-1.5 text-[12.5px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]"
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
                  </svg>
                  {t.download}
                </motion.span>
              </div>
            </Panel>
          </div>
        </div>
      </div>
      {/* the finished state stays put under reduced motion; otherwise a quiet way to watch it again */}
      {!still && (
        <button
          type="button"
          onClick={() => (setStep(0), setRun((r) => r + 1))}
          className="absolute -bottom-12 left-1/2 -translate-x-1/2 rounded-full px-3 py-1.5 text-[13px] text-ink/70 transition hover:bg-ink/5 hover:text-ink"
        >
          {t.replay}
        </button>
      )}
    </div>
  );
}
