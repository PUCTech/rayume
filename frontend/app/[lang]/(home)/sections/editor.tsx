"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useInView } from "motion/react";
import { REST, useLoop } from "../loop";
import { Check, Sparkle } from "@/components/icons";
import { Section, SectionHead, Button, useStill, ease } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { job, story } from "../story";

const text = copy({
  en: {
    title: "Then edit it like a document.",
    lead: "Click any line and type. The LaTeX PDF is typeset again in under a second.",
    role: "Backend Engineer",
    status: { idle: "Up to date", busy: "Typesetting…", done: "Typeset in 0.3\u00a0s" },
    alt: "Lucas Mendes's resume in the Rayume editor, with one bullet clicked into",
    suggested: `Suggested for ${job.company}`,
    replace: "Replace in resume",
    replaced: "Replaced",
  },
  "pt-BR": {
    title: "Depois, edite como um documento.",
    lead: "Clique em qualquer linha e digite. O\u00a0PDF em LaTeX é diagramado de novo em menos de um segundo.",
    role: "Engenheiro de Backend",
    status: { idle: "Em dia", busy: "Diagramando…", done: "Diagramado em 0,3\u00a0s" },
    alt: "O currículo de Lucas Mendes no editor do Rayume, com um tópico selecionado",
    suggested: `Sugestão para a ${job.company}`,
    replace: "Trocar no currículo",
    replaced: "Trocado",
  },
});

// The resume is in English (resumes keep their own language), so its lines don't follow the page's language.
const before = "Review pull requests and mentor two interns on testing; raised backend test coverage from 41% to 78%.";
const after = `${story.en.tailored[2]}.`;

// 0 idle, 1 the line is clicked into, 2 Rayume's rewrite opens, 3 accepted and typeset again
type Step = 0 | 1 | 2 | 3;

// The editor beat: Lucas's real render (classic.png) in the editor's frame. On view, the fourth bullet is clicked
// into, Rayume's rewrite for the Nubank job opens under it, and accepting it (on a timer, or by the reader's click)
// retypesets the line. Reduced motion shows the accepted frame. The bullet is drawn in HTML over a white mask at its
// exact place on the page, so it can change.
export function Editor() {
  const t = text[useLang()];
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const onScreen = useInView(ref);
  const [step, setStep] = useState<Step>(0);
  const [busy, setBusy] = useState(false);
  // once someone accepts the suggestion themselves, the demo stops replaying
  const [touched, setTouched] = useState(false);
  const shown: Step = still ? 3 : step;
  // the suggestion lands at 4.2 s and the page retypesets; it rests, then the edit plays again
  const cycle = useLoop(seen && onScreen && !still && !touched, 4200 + 600 + REST);

  const accept = () => {
    setTouched(true);
    if (step === 3) return;
    setStep(3);
    setBusy(true);
  };

  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setBusy(false), 420);
    return () => clearTimeout(id);
  }, [busy]);

  useEffect(() => {
    if (!seen || still || touched) return;
    const at = (ms: number, s: Step) => setTimeout(() => setStep((cur) => (cur < s ? s : cur)), ms);
    const ids = [setTimeout(() => setStep(0), 0), at(500, 1), at(1400, 2)];
    const done = setTimeout(() => setStep((cur) => (cur < 3 ? (setBusy(true), 3) : cur)), 4200);
    return () => [...ids, done].forEach(clearTimeout);
  }, [seen, still, touched, cycle]);

  const status = shown < 3 ? t.status.idle : busy ? t.status.busy : t.status.done;
  const quick = still ? { duration: 0 } : { duration: 0.35, ease };

  return (
    <Section id="editor" labelledBy="editor-h">
      <SectionHead id="editor-h" title={t.title} lead={t.lead} titleWidth="max-w-[16ch]" />

      <div ref={ref} className="mt-10 overflow-hidden rounded-[20px] bg-surface shadow-float lg:mt-12">
        {/* the editor's bar: which version, and whether the PDF is current */}
        <div className="flex h-12 items-center justify-between gap-4 border-b border-ink/10 px-4 sm:px-5">
          <p className="flex min-w-0 items-center gap-2.5 text-[14px] font-medium">
            <Image src={job.logo} alt="" width={20} height={20} className="size-5 shrink-0 rounded-[5px]" />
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
        <div className="relative overflow-hidden bg-mist/60 px-4 pt-5 sm:px-10 sm:pt-10 lg:h-[480px] lg:px-14 lg:pt-12">
          <div className="relative w-full max-lg:aspect-[2000/860] max-lg:overflow-hidden lg:w-[62%]">
            <div className="@container relative aspect-[2000/2589] w-full bg-white shadow-card">
              <Image src="/resumes/classic.png" alt={t.alt} fill sizes="(min-width: 1024px) 680px, 92vw" className="object-cover" />

              {/* the fourth bullet, redrawn so it can be selected and retypeset */}
              <div aria-hidden className="absolute left-[7.35%] right-[4.6%] top-[21.6%] h-[1.5%] bg-white">
                <motion.span
                  initial={false}
                  animate={{ opacity: shown === 1 || shown === 2 ? 1 : 0 }}
                  transition={quick}
                  className="absolute -inset-x-[0.8%] -inset-y-[22%] rounded-[3px] bg-accent/10 ring-1 ring-accent/40"
                />
                <span className="absolute inset-0 flex items-center whitespace-nowrap font-['Times_New_Roman',Times,serif] text-[1.86cqw] leading-none text-[#111]">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={shown === 3 ? "after" : "before"}
                      initial={{ opacity: 0, filter: "blur(2px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, filter: "blur(2px)" }}
                      transition={quick}
                      className="relative"
                    >
                      {shown === 3 ? after : before}
                    </motion.span>
                  </AnimatePresence>
                  <Caret blink={onScreen && !still} visible={shown === 1 || shown === 2} />
                </span>
              </div>

              {/* desktop: the rewrite sits beside the page, level with its line, tied to it by a hairline */}
              <motion.span
                aria-hidden
                initial={false}
                animate={{ opacity: shown >= 2 ? 1 : 0, scaleX: shown >= 2 ? 1 : 0 }}
                transition={quick}
                style={{ transformOrigin: "left" }}
                className="absolute left-[95.4%] top-[22.3%] h-px w-[calc(4.6%+32px)] bg-accent/40 max-lg:hidden"
              />
              <Suggestion t={t} step={shown} onAccept={accept} still={still} className="absolute left-[calc(100%+32px)] top-[19.6%] z-10 w-[min(340px,calc(61%-32px))] max-lg:hidden" />
            </div>
          </div>
        </div>

        {/* phones and tablets: the rewrite sits under the page */}
        <div className="border-t border-ink/10 bg-mist/60 p-3 sm:p-4 lg:hidden">
          <Suggestion t={t} step={shown} onAccept={accept} still={still} className="w-full" />
        </div>
      </div>
    </Section>
  );
}

function Caret({ blink, visible }: { blink: boolean; visible: boolean }) {
  return (
    <motion.span
      initial={false}
      animate={visible ? (blink ? { opacity: [1, 1, 0, 0] } : { opacity: 1 }) : { opacity: 0 }}
      transition={visible && blink ? { duration: 1.1, repeat: Infinity, times: [0, 0.5, 0.5, 1] } : { duration: 0 }}
      className="ml-[0.25%] h-[1.2em] w-px shrink-0 bg-accent-text"
    />
  );
}

function Suggestion({ t, step, onAccept, still, className }: { t: (typeof text)["en"]; step: Step; onAccept: () => void; still: boolean; className: string }) {
  const open = step >= 2;
  const done = step === 3;
  return (
    <motion.div
      initial={false}
      animate={open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
      transition={still ? { duration: 0 } : { duration: 0.45, ease }}
      style={{ transformOrigin: "top left" }}
      className={`rounded-2xl bg-surface p-4 shadow-float ${open ? "" : "pointer-events-none"} ${className}`}
    >
      <p className="flex items-center gap-2 text-[13px] text-ink/70">
        <Sparkle aria-hidden weight="fill" className="size-3.5 text-accent-text" />
        {t.suggested}
      </p>
      <p lang="en" className="mt-2 max-w-[44ch] text-[15px] leading-snug text-ink">
        {after}
      </p>
      <div className="mt-4">
        <Button size="sm" variant={done ? "secondary" : "primary"} onClick={onAccept} disabled={done} tabIndex={open ? 0 : -1} className="disabled:opacity-100">
          {done && <Check aria-hidden weight="bold" className="text-success" />}
          {done ? t.replaced : t.replace}
        </Button>
      </div>
    </motion.div>
  );
}
