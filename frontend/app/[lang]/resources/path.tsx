"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { Check as Tick } from "@/components/icons";
import { useLang } from "../lang";
import { useSteps } from "../(home)/kit";
import { subscribe, ticked } from "./checklist";
import type { Check } from "./checks";
import { Cover } from "./cover";

type Guide = { slug: string; title: string; meta: string; checks: Check[] };

const text = copy({
  en: {
    of: (n: number, all: number) => `${n} of ${all} checked`,
    all: "All checked",
    ends: {
      "resume-guide": "A one-page resume with numbers in its bullets.",
      "github-profile": "A five-line profile and pinned projects worth a click.",
      "ats-checklist": "A file you know the software can read.",
      applications: "A referral request, a cover letter and a cold message.",
      "interview-prep": "Stories ready for each round, and questions of your own.",
      "first-offer": "What to check before you sign, and how to ask for more.",
    } as Record<string, string>,
  },
  "pt-BR": {
    of: (n: number, all: number) => `${n} de ${all} marcados`,
    all: "Tudo marcado",
    ends: {
      "resume-guide": "Um currículo de uma página, com números nos tópicos.",
      "github-profile": "Um perfil de cinco linhas e projetos fixados que valem o clique.",
      "ats-checklist": "Um arquivo que você sabe que o sistema consegue ler.",
      applications: "Um pedido de indicação, uma carta e uma mensagem a frio.",
      "interview-prep": "Histórias prontas para cada etapa, e perguntas suas.",
      "first-offer": "O que conferir antes de assinar, e como pedir mais.",
    } as Record<string, string>,
  },
});

function Progress({ checks, meta }: { checks: Check[]; meta: string }) {
  const t = text[useLang()];
  const done = useSyncExternalStore(subscribe, () => checks.reduce((n, c) => n + ticked(c.id, c.items), 0), () => 0);
  const all = checks.reduce((n, c) => n + c.items, 0);
  if (!done) return <span className="text-ink/70">{meta}</span>;
  if (done === all)
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-success-text">
        <Tick aria-hidden weight="bold" className="size-3.5" />
        {t.all}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-2 text-accent-text">
      <span aria-hidden className="h-1 w-10 overflow-hidden rounded-full bg-ink/10">
        <span className="block h-full rounded-full bg-accent-deep" style={{ width: `${(done / all) * 100}%` }} />
      </span>
      {t.of(done, all)}
    </span>
  );
}

export function Path({ guides }: { guides: Guide[] }) {
  const t = text[useLang()];
  const { ref, still, step, pick } = useSteps<HTMLDivElement>(guides.map(() => 9000), 0);
  const at = guides[step];
  return (
    <div ref={ref} className="grid overflow-hidden rounded-2xl bg-surface shadow-float lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <ol className="divide-y divide-ink/10">
        {guides.map((g, i) => (
          <li key={g.slug}>
            <Link
              href={`/resources/${g.slug}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
              onFocus={() => pick(i)}
              className={`group grid h-full grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 px-5 py-5 -outline-offset-2 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-accent-text sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:px-8 sm:py-6 ${i === step ? "lg:bg-tint" : ""}`}
            >
              <span aria-hidden className={`font-heading text-[20px] leading-[1.3] tabular-nums transition-colors duration-300 ${i === step ? "text-ink/70 lg:text-accent-text" : "text-ink/70"}`}>
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block max-w-[34ch] text-balance font-heading text-[20px] leading-[1.3] tracking-[-0.02em]">{g.title}</span>
                <span className="mt-1 block text-[15px] leading-[1.5] text-ink/70">{t.ends[g.slug]}</span>
              </span>
              <span className="whitespace-nowrap text-[13px] leading-[26px] max-sm:col-start-2 max-sm:mt-1">
                <Progress checks={g.checks} meta={g.meta} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div aria-hidden className="relative overflow-hidden border-l border-ink/10 max-lg:hidden">
        <AnimatePresence initial={false}>
          <motion.div key={at.slug} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={still ? { duration: 0 } : { duration: 0.5, ease }}>
            <Cover slug={at.slug} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
