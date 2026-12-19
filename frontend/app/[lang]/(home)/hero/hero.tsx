"use client";

import { motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ButtonLink, Container, useStill, ease } from "@/components/site";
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

// The landing's first screen, exactly one screen tall (docs/design/references/hero.md). The headline leads, set
// large and word by word; the pitch and the two actions follow. Beside it (below on phones) Lucas's resume rises
// from the bottom edge as a typeset page, with a switcher of jobs that rewrites it for each one. The page is cut by
// the fold on purpose: it reads as paper coming out of the screen, and never outweighs the words.
export function Hero() {
  const t = text[useLang()];
  const still = useStill();
  const lines = t.title.map((l) => l.split(" "));
  // always the same animated element, so the server's first frame (opacity 0) is always resolved
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: still ? { duration: 0 } : { duration: 0.6, delay, ease },
  });

  return (
    <section aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden">
      <Container className="grid w-full flex-1 grid-cols-1 grid-rows-[auto_minmax(13rem,1fr)] lg:grid-cols-12 lg:grid-rows-1 lg:gap-10">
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
                    <motion.span key={i} {...rise(0.15 + n * 0.05)} className="inline-block whitespace-pre">
                      {w}
                      {l < lines.length - 1 || i < words.length - 1 ? " " : ""}
                    </motion.span>
                  );
                })}
              </span>
            ))}
          </h1>

          <motion.p {...rise(0.5)} className="mt-6 max-w-[40ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px] lg:mt-8">
            {t.pitch}
          </motion.p>

          <motion.div {...rise(0.58)} className="mt-7 flex flex-col gap-3 min-[400px]:flex-row lg:mt-9">
            <ButtonLink href="/signup" size="lg">
              {t.build}
            </ButtonLink>
            <ButtonLink href="/templates" variant="secondary" size="lg">
              {t.templates}
            </ButtonLink>
          </motion.div>
          <motion.p {...rise(0.64)} className="mt-5 text-[13px] text-ink/70">
            {t.beta}
          </motion.p>
        </div>

        {/* on phones the page rises from the bottom edge and the fold cuts it; on desktop it stands whole beside the words */}
        <div className="relative mt-10 lg:col-span-5 lg:mt-0 lg:flex lg:items-center lg:pb-10 lg:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={still ? { duration: 0 } : { duration: 0.9, ease }}
            className="absolute inset-x-0 top-0 lg:relative lg:w-full"
          >
            <Demo />
          </motion.div>
        </div>
      </Container>
      {/* the page fades into the paper at the fold */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-paper" />
    </section>
  );
}
