"use client";

import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { copy } from "@/lib/i18n";
import { Section, SectionHead, keepLast, useStill, ease } from "@/components/site";
import { useLang } from "../../lang";
import { story } from "../story";

const text = copy({
  en: {
    title: "But first, the work you didn't think counted.",
    lead: "Type it the way you'd tell a friend: a class project, a hackathon, a part-time job. Rayume turns it into lines a recruiter can scan, and adds nothing you didn't do.",
    typed: "What Lucas typed",
    made: "His Master Resume",
    label: "Lucas's notes, each rewritten as a line of his Master Resume",
  },
  "pt-BR": {
    title: "Mas antes, o que você achava que não contava.",
    lead: "Escreva do jeito que contaria a um amigo: um projeto da faculdade, um hackathon, um bico. O Rayume transforma isso em linhas que um recrutador lê de relance, sem inventar nada.",
    typed: "O que o Lucas escreveu",
    made: "O currículo mestre dele",
    label: "As anotações do Lucas, cada uma reescrita como uma linha do currículo mestre",
  },
});

// "What counts as experience": Lucas's rough notes (story.notes) and the Master Resume lines Rayume made of them
// (story.master), as one sheet read across. The first time it scrolls into view, each note is written out as its
// resume line in turn. Reduced motion shows the finished sheet.
export function Experience() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const sheet = useRef<HTMLDivElement>(null);
  const seen = useInView(sheet, { once: true, amount: 0.45 });
  const still = useStill();
  const on = seen || still;
  const at = (delay: number, d = 0.6) => ({ duration: still ? 0 : d, delay: still ? 0 : delay, ease });

  return (
    <Section id="how" labelledBy="experience-title">
      <SectionHead id="experience-title" title={keepLast(t.title)} lead={keepLast(t.lead)} titleWidth="max-w-[19ch]" />

      <div ref={sheet} role="group" aria-label={t.label} className="mt-12 overflow-hidden rounded-[20px] bg-surface shadow-card lg:mt-16">
        {/* column heads, desktop only; phones label each pair instead */}
        <div className="hidden grid-cols-[minmax(0,5fr)_3rem_minmax(0,7fr)] border-b border-ink/10 text-[13px] text-ink/70 md:grid">
          <p className="bg-mist/50 px-7 py-4">{t.typed}</p>
          <span className="bg-mist/50" />
          <p className="px-7 py-4">
            {t.made} <span className="px-1 text-ink/30">·</span> <span className="text-ink">{s.employer}</span>
          </p>
        </div>

        <ol className="divide-y divide-ink/10">
          {s.notes.map((note, i) => (
            <li key={i} className="grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_3rem_minmax(0,7fr)]">
              {/* the note, as typed: lowercase, a little rough */}
              <div className="bg-mist/50 px-5 pb-3 pt-5 md:px-7 md:py-6">
                {i === 0 && <p className="mb-1.5 text-[12px] text-ink/70 md:hidden">{t.typed}</p>}
                <p className="text-[15px] leading-relaxed text-ink/70">{note.replace(" + ", "\u00a0+\u00a0")}</p>
              </div>
              {/* the hand-off: a hairline that draws across */}
              <div aria-hidden className="relative hidden bg-mist/50 md:block">
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: on ? 1 : 0 }}
                  transition={at(0.25 + i * 0.45, 0.5)}
                  className="absolute left-0 right-0 top-1/2 h-px origin-left bg-ink/30"
                />
              </div>
              <div className="px-5 pb-6 pt-3 md:px-7 md:py-6">
                {i === 0 && <p className="mb-1.5 text-[12px] text-ink/70 md:hidden">{t.made}</p>}
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                  transition={at(0.55 + i * 0.45)}
                  className="font-heading text-[19px] leading-[1.35] tracking-[-0.005em] sm:text-[21px]"
                >
                  {keepLast(s.master[i])}
                </motion.p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
