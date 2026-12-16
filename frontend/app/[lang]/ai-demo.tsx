"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Check, CircleNotch } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { useLang } from "./lang";

const story = copy({
  en: {
    ask: "Switch my Nubank resume to the Modern template and show me",
    steps: ["Set template", "Show resume"],
    title: "Backend Developer · Nubank",
    before: "Version 4 · classic",
    after: "Version 5 · modern",
    open: "Open in Rayume",
    download: "Download PDF",
    alt: "The resume, typeset, as Rayume shows it inside the AI app's chat",
  },
  "pt-BR": {
    ask: "Troca meu currículo da Nubank para o modelo Modern e me mostra",
    steps: ["Trocar modelo", "Mostrar currículo"],
    title: "Backend Developer · Nubank",
    before: "Versão 4 · classic",
    after: "Versão 5 · modern",
    open: "Abrir no Rayume",
    download: "Baixar PDF",
    alt: "O currículo diagramado, como o Rayume mostra dentro do chat do app de IA",
  },
});

// the apps Settings, Connected apps sets up (settings/apps/apps.tsx); the window wears each one in turn
const apps = [
  { name: "Claude", logo: "/logos/apps/claude.svg" },
  { name: "ChatGPT", logo: "/logos/apps/openai.svg" },
  { name: "Grok", logo: "/logos/apps/grok.svg" },
  { name: "Claude Code", logo: "/logos/apps/claude-code.svg" },
  { name: "Codex", logo: "/logos/apps/codex.svg" },
  { name: "Cursor", logo: "/logos/apps/cursor.svg" },
];

function AppMark({ logo }: { logo: string }) {
  return logo.includes("claude") ? (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs, nothing for next/image to optimise
    <img src={logo} alt="" aria-hidden className="size-4" />
  ) : (
    // the one-colour marks take the ink as a mask, as on Connected apps, so they follow the theme
    <span aria-hidden className="size-4 bg-ink" style={{ mask: `url(${logo}) center / contain no-repeat` }} />
  );
}

// 0 nothing yet · 1 typing the ask · 2 first tool running · 3 second running · 4 the view in, still Classic ·
// 5 the page turned Modern (the end state, and what reduced motion shows)
type Stage = 0 | 1 | 2 | 3 | 4 | 5;
const sleep = (ms: number, live: () => boolean) => new Promise<boolean>((r) => setTimeout(() => r(live()), ms));
const noop = () => () => {};
const ease = "transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

// The landing's AI apps demo: an AI app's window asks Rayume to switch a resume's template; the two tools tick
// through, Rayume's view (the MCP Apps view get_resume_pdf draws) slides in with the real Classic render, and the
// page turns into the real Modern one. Then the window becomes the next app and it plays again. It runs only
// while on screen; reduced motion shows the finished frame, still.
export function AiDemo() {
  const t = story[useLang()];
  const reduced = useSyncExternalStore(noop, reducedMotion, () => false);
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [app, setApp] = useState(0);
  const [stage, setStage] = useState<Stage>(5);
  const [typed, setTyped] = useState(t.ask.length);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "0px 0px -20% 0px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || reduced) return;
    let on = true;
    const live = () => on;
    (async () => {
      for (let round = 0; on; round++) {
        if (round) setApp((a) => (a + 1) % apps.length);
        setStage(0);
        setTyped(0);
        if (!(await sleep(600, live))) return;
        setStage(1);
        for (let i = 1; i <= t.ask.length; i++) {
          setTyped(i);
          if (!(await sleep(28, live))) return;
        }
        if (!(await sleep(450, live))) return;
        setStage(2);
        if (!(await sleep(800, live))) return;
        setStage(3);
        if (!(await sleep(800, live))) return;
        setStage(4);
        if (!(await sleep(1300, live))) return;
        setStage(5);
        if (!(await sleep(3800, live))) return;
      }
    })();
    // leaving the screen stops it; coming back starts a fresh round
    return () => {
      on = false;
    };
  }, [seen, reduced, t.ask]);

  const shown = reduced ? 5 : stage;
  const a = apps[reduced ? 0 : app];
  const done = (step: number) => shown >= step + 3;
  return (
    <div ref={box} className="relative">
      <div aria-hidden className="pointer-events-none absolute -inset-8 rounded-full bg-accent/20 blur-[90px]" />
      <figure aria-label={t.alt} className="relative rounded-[28px] bg-surface p-3 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/10 sm:p-4">
        {/* the window's bar: whichever app it is this round */}
        <div className="flex items-center gap-2 px-2 pb-3">
          <span aria-hidden className="flex gap-1">
            <i className="size-2.5 rounded-full bg-ink/15" />
            <i className="size-2.5 rounded-full bg-ink/15" />
            <i className="size-2.5 rounded-full bg-ink/15" />
          </span>
          <span key={a.name} className="ml-2 flex items-center gap-1.5 text-[13px] font-medium text-ink/75 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0">
            <AppMark logo={a.logo} />
            {a.name}
          </span>
        </div>

        <div aria-hidden className="space-y-3">
          {/* the ask types out; the untyped rest holds the bubble's size so nothing below jumps */}
          <p className={`ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[14px] leading-snug text-on-ink ${ease} ${shown >= 1 ? "opacity-100" : "translate-y-2 opacity-0"}`}>
            {t.ask.slice(0, reduced ? t.ask.length : typed)}
            <span className="text-transparent">{t.ask.slice(reduced ? t.ask.length : typed)}</span>
          </p>

          <ul className="space-y-1.5 px-1">
            {t.steps.map((s, i) => (
              <li key={s} className={`flex items-center gap-2 text-[13px] text-ink/70 ${ease} ${shown >= i + 2 ? "opacity-100" : "translate-y-1 opacity-0"}`}>
                <span className={`grid size-4 place-items-center rounded-full transition-colors duration-300 ${done(i) ? "bg-success text-white" : "text-ink/45"}`}>
                  {done(i) ? <Check weight="bold" className="size-2.5" /> : <CircleNotch className="size-4 animate-spin motion-reduce:animate-none" />}
                </span>
                {s}
              </li>
            ))}
          </ul>

          {/* Rayume's view, as Claude and ChatGPT draw it (backend/src/backend/mcp_view.html) */}
          <div data-theme="light" className={`overflow-hidden rounded-2xl bg-paper text-ink ring-1 ring-ink/10 ${ease} ${shown >= 4 ? "opacity-100" : "translate-y-3 opacity-0"}`}>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{t.title}</p>
                <p className="text-[11px] text-ink/65 transition-opacity duration-300">{shown >= 5 ? t.after : t.before}</p>
              </div>
              <span className="rounded-full bg-ink/5 px-3 py-1 text-[11px] font-medium ring-1 ring-ink/10 max-sm:hidden">{t.open}</span>
              <span className="rounded-full bg-accent-deep px-3 py-1 text-[11px] font-medium text-white">{t.download}</span>
            </div>
            <div className="bg-mist px-6 pt-4 sm:px-10">
              <div className="relative aspect-[8.5/6.4] overflow-hidden rounded-t-[3px] bg-white shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)]">
                <Image src="/resumes/classic.png" alt="" fill sizes="(min-width: 1024px) 420px, 90vw" className={`object-cover object-top transition-[opacity,filter] duration-700 ${shown >= 5 ? "opacity-0 blur-[2px]" : "opacity-100"}`} />
                <Image src="/resumes/modern.png" alt="" fill sizes="(min-width: 1024px) 420px, 90vw" className={`object-cover object-top transition-[opacity,filter] duration-700 ${shown >= 5 ? "opacity-100" : "opacity-0 blur-[2px]"}`} />
              </div>
            </div>
          </div>
        </div>
      </figure>
    </div>
  );
}
