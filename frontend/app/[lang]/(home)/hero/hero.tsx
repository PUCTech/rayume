"use client";

import { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { useLang } from "../../lang";
import { Backdrop } from "./backdrop";
import { Demo } from "./demo";
import "./hero.css";

const text = copy({
  en: {
    badge: "New: use Rayume from Claude and ChatGPT",
    title: "Your resume, rewritten for every job.",
    pitch: "Turn class projects, hackathons and internships into a resume recruiters actually read. Rayume writes it with you, tailors it to every posting and typesets it in LaTeX.",
    build: "Build my resume",
    templates: "See the templates",
    beta: "Free while in beta. Sign in with GitHub or Google.",
  },
  "pt-BR": {
    badge: "Novo: use o Rayume no Claude e no ChatGPT",
    title: "Seu currículo, reescrito para cada vaga.",
    pitch: "Transforme projetos da faculdade, hackathons e estágios em um currículo que recrutador lê. O Rayume escreve com você, adapta a cada vaga e diagrama em LaTeX.",
    build: "Criar meu currículo",
    templates: "Ver os modelos",
    beta: "Grátis durante o beta. Entre com GitHub ou Google.",
  },
});

const ease = [0.22, 1, 0.36, 1] as const;
const noop = () => () => {};

// The landing's first screen: a glass badge, the headline coming in word by word, the pitch and the two actions,
// then the product window playing a real tailoring, all over a slow ultramarine backdrop for the glass to bend.
// One orchestrated entrance on load; reduced motion lands on the final frame.
export function Hero() {
  const t = text[useLang()];
  const root = useRef<HTMLElement>(null);
  const visible = useInView(root);
  // the site's Reduce motion choice (or the device's); false while rendering on the server
  const still = useSyncExternalStore(noop, reducedMotion, () => false);

  // the words of the headline, each rising out of a soft blur in turn
  const words = t.title.split(" ");
  // always animated props, so the server's first frame (opacity 0) is always resolved; reduced motion just jumps there
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 14, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: still ? { duration: 0 } : { duration: 0.8, delay, ease },
  });

  return (
    <section ref={root} data-paused={visible ? undefined : ""} className="relative isolate pt-28 sm:pt-36 lg:pt-40">
      <Backdrop />
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <motion.p {...rise(0)} className="flex justify-center">
          <Link
            href="/#ai-apps"
            className="glass inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium text-ink/80 transition hover:text-ink"
          >
            <span className="rounded-full bg-accent-deep px-2 py-0.5 text-[11px] font-semibold text-white">MCP</span>
            {t.badge}
          </Link>
        </motion.p>

        <h1 className="font-heading mx-auto mt-7 max-w-[17ch] text-[clamp(2.75rem,7.6vw,5.5rem)] leading-[0.98] tracking-[-0.03em]">
          {words.map((w, i) => (
            <motion.span key={`${w}-${i}`} {...rise(0.08 + i * 0.06)} className="inline-block whitespace-pre">
              {w}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          ))}
        </h1>

        <motion.p {...rise(0.45)} className="mx-auto mt-6 max-w-[36rem] text-[17px] leading-[1.6] text-ink/65 sm:text-[18px]">
          {t.pitch}
        </motion.p>

        <motion.div {...rise(0.55)} className="mt-9 flex flex-col justify-center gap-3 min-[400px]:flex-row">
          <Link
            href="/signup"
            className="group relative inline-flex h-12 items-center justify-center rounded-full bg-accent-deep px-7 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_1px_2px_rgb(22_27_34/0.2),0_10px_28px_-12px_var(--color-accent-deep)] transition duration-300 ease-out hover:-translate-y-px hover:bg-accent-hover active:translate-y-0 active:scale-[0.98]"
          >
            {t.build}
          </Link>
          <Link
            href="/templates"
            className="glass inline-flex h-12 items-center justify-center rounded-full px-7 text-[15px] font-medium text-ink transition duration-300 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.98]"
          >
            {t.templates}
          </Link>
        </motion.div>
        <motion.p {...rise(0.62)} className="mt-5 text-[13px] text-ink/70">
          {t.beta}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={still ? { duration: 0 } : { duration: 1.1, delay: 0.7, ease }}
        className="relative mx-auto mt-16 max-w-5xl px-3 pb-24 sm:mt-20 sm:px-6 lg:pb-32"
      >
        <Demo />
      </motion.div>
    </section>
  );
}
