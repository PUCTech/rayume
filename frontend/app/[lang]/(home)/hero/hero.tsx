"use client";

import { copy } from "@/lib/i18n";
import { ButtonLink, Container } from "@/components/site";
import type { CSSProperties, RefObject } from "react";
import { useLang } from "../../lang";
import { Demo } from "./demo";

const text = copy({
  en: {
    // the headline, already broken where it reads best (the shorter phrase on top, never one word alone)
    title: ["Your resume,", "rewritten for", "every job."],
    pitch: "Rayume writes your resume from your projects and internships, tailors it to each posting and typesets it in LaTeX.",
    build: "Build my resume",
    templates: "See the templates",
    beta: "Free while in beta. Sign in with GitHub or Google.",
  },
  "pt-BR": {
    title: ["Seu currículo,", "reescrito para", "cada vaga."],
    pitch: "O Rayume escreve seu currículo a partir dos seus projetos e estágios, adapta a cada vaga e diagrama em LaTeX.",
    build: "Criar meu currículo",
    templates: "Ver os modelos",
    beta: "Grátis durante o beta. Entre com GitHub ou Google.",
  },
});

// The landing's first screen, one screen tall on desktop (docs/design/references/hero.md). The headline leads, set
// large and word by word; the pitch and the two actions follow. Beside it (below on phones, whole) Lucas's resume
// rises as a typeset page, with a switcher of jobs that rewrites it for each one.
// In the 3D stage (opening.tsx) the page is drawn by three.js instead: the HTML one is its poster until it's ready, and
// what screen readers get after that.
export type InStage = { ready: boolean; away: boolean; page: RefObject<HTMLDivElement | null>; onShow: (i: number) => void };

export function Hero({ stage }: { stage?: InStage }) {
  const t = text[useLang()];
  const lines = t.title.map((l) => l.split(" "));
  // a CSS entrance, not motion's: the server's first frame is already the page, so nothing waits on hydration.
  // Reduced motion skips it (motion-safe).
  const rise = "motion-safe:animate-rise";
  const at = (delay: number, far = false) =>
    ({ animationDelay: `${delay}s`, ...(far && { "--rise": "40px", animationDuration: "0.9s" }) }) as CSSProperties;

  return (
    <section aria-labelledby="hero-title" className="relative flex flex-col overflow-hidden lg:min-h-[100svh]">
      <Container className="grid w-full flex-1 grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 lg:gap-10">
        <div className="pt-24 sm:pt-32 lg:col-span-7 lg:self-center lg:pb-10 lg:pt-28">
          <h1
            id="hero-title"
            className="font-heading text-[clamp(2.75rem,11.4vw,4.75rem)] leading-[0.98] tracking-[-0.03em] lg:text-[clamp(4.25rem,6.6vw,6.25rem)]"
          >
            {lines.map((words, l) => (
              <span key={l} className="block whitespace-nowrap">
                {words.map((w, i) => {
                  const n = lines.slice(0, l).flat().length + i;
                  return (
                    <span key={i} style={at(0.15 + n * 0.05)} className={`inline-block whitespace-pre ${rise}`}>
                      {w}
                      {l < lines.length - 1 || i < words.length - 1 ? " " : ""}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>

          <p style={at(0.5)} className={`${rise} mt-6 max-w-[40ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px] lg:mt-8`}>
            {t.pitch}
          </p>

          <div style={at(0.58)} className={`${rise} mt-7 flex flex-col gap-3 min-[400px]:flex-row lg:mt-9`}>
            <ButtonLink href="/signup" size="lg">
              {t.build}
            </ButtonLink>
            <ButtonLink href="/templates" variant="secondary" size="lg">
              {t.templates}
            </ButtonLink>
          </div>
          <p style={at(0.64)} className={`${rise} mt-5 text-[13px] text-ink/70`}>
            {t.beta}
          </p>
        </div>

        {/* the whole page, under the words on phones (cut by the fold it hid the very thing it shows) and beside them on desktop */}
        <div className="relative mt-10 pb-4 lg:col-span-5 lg:mt-0 lg:flex lg:items-center lg:pb-10 lg:pt-28">
          <div style={at(0, true)} className={`${rise} lg:w-full`}>
            <Demo stage={stage} />
          </div>
        </div>
      </Container>
      {/* the page fades into the paper at the fold */}
      {!stage && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-paper max-lg:hidden" />}
    </section>
  );
}
