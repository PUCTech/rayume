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
    pitch: "Turn class projects, hackathons and internships into a resume recruiters actually read. Rayume writes it with you, tailors it to every posting and typesets it in LaTeX.",
    build: "Build my resume",
    templates: "See the templates",
    beta: "Free while in beta. Sign in with GitHub or Google.",
  },
  "pt-BR": {
    title: ["Seu currículo,", "reescrito para", "cada vaga."],
    pitch: "Transforme projetos da faculdade, hackathons e estágios em um currículo que recrutador lê. O Rayume escreve com você, adapta a cada vaga e diagrama em LaTeX.",
    build: "Criar meu currículo",
    templates: "Ver os modelos",
    beta: "Grátis durante o beta. Entre com GitHub ou Google.",
  },
});

// The landing's first screen and its one big moment. Left: the headline, the pitch and the two actions. Right (below
// on phones): the product window tailoring Lucas's Master Resume to the Nubank post (story.ts). Entrance: the window
// settles, the headline arrives word by word, then the rest in reading order. Reduced motion lands on the last frame.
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
    <section aria-labelledby="hero-title" className="pb-24 pt-28 sm:pt-36 lg:pb-32 lg:pt-44">
      <Container className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h1
            id="hero-title"
            className="font-heading text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.02] tracking-[-0.025em]"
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

          <motion.p {...rise(0.5)} className="mt-6 max-w-[44ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px]">
            {t.pitch}
          </motion.p>

          <motion.div {...rise(0.58)} className="mt-8 flex flex-col gap-3 min-[400px]:flex-row">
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

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={still ? { duration: 0 } : { duration: 0.9, ease }}
          className="lg:col-span-6"
        >
          <Demo />
        </motion.div>
      </Container>
    </section>
  );
}
