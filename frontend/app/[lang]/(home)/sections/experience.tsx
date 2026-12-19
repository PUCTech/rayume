"use client";

import { Fragment, useRef } from "react";
import { motion, useInView } from "motion/react";
import { REST, useLoop } from "../loop";
import { copy } from "@/lib/i18n";
import { Section, SectionHead, keepLast, useStill, ease } from "@/components/site";
import { useLang } from "../../lang";
import { story } from "../story";

type Tone = "tech" | "metric";
type Mark = [text: string, tone: Tone];
// one note: the words Rayume reads in it, the chips it pulls out, the same facts in the bullet, and (once) the
// follow-up it asks when a number is missing
type Row = { note: Mark[]; chips: Mark[]; bullet: Mark[]; ask?: string; answer?: string; answerMark?: Mark[] };

const text = copy({
  en: {
    title: "But first, the work you didn't think counted.",
    lead: "Type it the way you'd tell a friend. Rayume pulls out the facts, asks when a number is missing, and never fills one in for you.",
    typed: "What Lucas typed",
    found: "What Rayume found",
    made: "His Master Resume",
    rayume: "Rayume",
    label: "Lucas's notes, the facts Rayume pulled out of each, and the Master Resume line it wrote",
    rows: [
      { note: [["go", "tech"], ["postgres", "tech"]], chips: [["Go", "tech"], ["PostgreSQL", "tech"]], bullet: [["Go", "tech"], ["PostgreSQL", "tech"]] },
      {
        note: [["kafka", "tech"], ["way fewer failed syncs", "metric"]],
        ask: "About how many fewer?",
        answer: "like 40%",
        answerMark: [["40%", "metric"]],
        chips: [["Kafka", "tech"], ["40% fewer failed syncs", "metric"]],
        bullet: [["Kafka", "tech"], ["cutting failed syncs by 40%", "metric"]],
      },
      { note: [["tests", "tech"], ["reviewed PRs", "tech"]], chips: [["Testing", "tech"], ["Code review", "tech"]], bullet: [["tests", "tech"], ["reviewed code", "tech"]] },
    ] as Row[],
  },
  "pt-BR": {
    title: "Mas antes, o que você achava que não contava.",
    lead: "Escreva como contaria a um amigo. O Rayume separa os fatos, pergunta quando falta um número e nunca inventa um por você.",
    typed: "O que o Lucas escreveu",
    found: "O que o Rayume achou",
    made: "O currículo mestre dele",
    rayume: "Rayume",
    label: "As anotações do Lucas, os fatos que o Rayume tirou de cada uma e a linha do currículo mestre que ele escreveu",
    rows: [
      { note: [["go", "tech"], ["postgres", "tech"]], chips: [["Go", "tech"], ["PostgreSQL", "tech"]], bullet: [["Go", "tech"], ["PostgreSQL", "tech"]] },
      {
        note: [["kafka", "tech"], ["bem menos falha de sync", "metric"]],
        ask: "Quantas a menos, mais ou menos?",
        answer: "tipo uns 40%",
        answerMark: [["40%", "metric"]],
        chips: [["Kafka", "tech"], ["40% menos falhas", "metric"]],
        bullet: [["Kafka", "tech"], ["com 40% menos falhas de sincronização", "metric"]],
      },
      { note: [["testes", "tech"], ["revisei PRs", "tech"]], chips: [["Testes", "tech"], ["Revisão de código", "tech"]], bullet: [["testes", "tech"], ["revisou código", "tech"]] },
    ] as Row[],
  },
});

// Colour is the thread: a fact keeps its colour from the note, to its chip, to the resume line.
const chipTone: Record<Tone, string> = { tech: "bg-tint text-accent-text", metric: "bg-mint text-success-text" };
const lineTone: Record<Tone, string> = { tech: "decoration-accent/45", metric: "decoration-success/60" };

// Splits text into plain and marked runs, finding each mark in order; non-breaking spaces match plain ones, and a
// mark that isn't found stays plain.
function split(src: string, marks: Mark[] = []) {
  const flat = src.replace(/ /g, " ");
  const out: { s: string; tone?: Tone }[] = [];
  let at = 0;
  for (const [m, tone] of marks) {
    const i = flat.indexOf(m, at);
    if (i < 0) continue;
    if (i > at) out.push({ s: src.slice(at, i) });
    out.push({ s: src.slice(i, i + m.length), tone });
    at = i + m.length;
  }
  if (at < src.length) out.push({ s: src.slice(at) });
  return out;
}

const WORD = 0.045; // seconds per typed word

// "What counts as experience", the section after the hero. Each of Lucas's rough notes (story.notes) types in,
// Rayume pulls its facts out as coloured chips, and the Master Resume line (story.master) settles with the same
// words marked in the same colours. On the second note Rayume asks for the missing number and Lucas gives it, the
// honest proof that numbers come from him. Plays when it scrolls into view and again after a rest; reduced motion shows the end.
// Chat shapes adapted from "UI by Made Good Designs" (chat-ai-assistant, editorial).
export function Experience() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const sheet = useRef<HTMLDivElement>(null);
  const seen = useInView(sheet, { once: true, amount: 0.35 });
  const onScreen = useInView(sheet, { amount: 0.2 });
  const still = useStill();
  const on = seen || still;
  const at = (delay: number, d = 0.5) => ({ duration: still ? 0 : d, delay: still ? 0 : delay, ease });

  // words appear one by one, like typing; marked words carry a coloured underline
  const typed = (src: string, marks: Mark[] | undefined, start: number) => {
    let n = 0;
    const nodes = split(src, marks).map((run, r) => (
      <span key={r} className={run.tone ? `underline decoration-2 underline-offset-[5px] ${lineTone[run.tone]}` : undefined}>
        {run.s.split(/(\s+)/).map((w, k) =>
          !w.trim() ? (
            w
          ) : (
            <motion.span key={k} initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={at(start + n++ * WORD, 0.12)}>
              {w}
            </motion.span>
          ),
        )}
      </span>
    ));
    return { nodes, end: start + n * WORD };
  };
  type Typed = ReturnType<typeof typed>;

  // the timeline, row by row: note, then (the question and his answer), then chips, then the bullet
  let clock = 0.15;
  const plan: { note: Typed; ask: number; answer?: Typed; chips: number; bullet: number }[] = [];
  for (const [i, row] of t.rows.entries()) {
    const note = typed(s.notes[i].replace(" + ", " + "), row.note, clock);
    let next = note.end + 0.25;
    let ask = 0;
    let answer: Typed | undefined;
    if (row.ask && row.answer) {
      ask = next;
      answer = typed(row.answer, row.answerMark, ask + 0.75);
      next = answer.end + 0.3;
    }
    const chips = next;
    const bullet = chips + 0.3;
    clock = bullet + 0.5;
    plan.push({ note, ask, answer, chips, bullet });
  }

  // after the last bullet lands it rests, then the whole exchange types out again (keyed on the cycle)
  const cycle = useLoop(seen && onScreen && !still, (clock + 0.6) * 1000 + REST);

  const head = "text-[13px] text-ink/70";
  const employer = (
    <>
      {t.made} <span className="px-1 text-ink/30">·</span> <span className="text-ink">{s.employer}</span>
    </>
  );
  const bubble = "w-fit max-w-full rounded-2xl rounded-bl-md bg-surface px-3.5 py-2 text-[14px] leading-relaxed text-ink/80 shadow-card sm:px-4 sm:py-2.5 sm:text-[15px]";

  return (
    <Section id="how" labelledBy="experience-title">
      <SectionHead id="experience-title" title={keepLast(t.title)} lead={keepLast(t.lead)} titleWidth="max-w-[19ch]" />

      <div ref={sheet} role="group" aria-label={t.label} className="mt-10 overflow-hidden rounded-[20px] bg-surface shadow-card lg:mt-12">
        <div key={cycle} className="contents">
        {/* column heads, desktop only; phones label the first row instead */}
        <div className="hidden grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,6fr)] border-b border-ink/10 lg:grid">
          <p className={`bg-wash px-7 py-4 ${head}`}>{t.typed}</p>
          <p className={`px-6 py-4 ${head}`}>{t.found}</p>
          <p className={`border-l border-ink/10 px-7 py-4 ${head}`}>{employer}</p>
        </div>

        <ol className="divide-y divide-ink/10">
          {t.rows.map((row, i) => {
            const p = plan[i];
            return (
              <li key={i} className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,6fr)]">
                {/* what he typed: lowercase, a little rough, and the one follow-up */}
                <div className="flex flex-col gap-2 bg-wash px-4 py-4 sm:gap-2.5 sm:px-5 sm:py-5 lg:px-7 lg:py-7">
                  {i === 0 && <p className={`mb-0.5 lg:hidden ${head}`}>{t.typed}</p>}
                  <p className={bubble}>{p.note.nodes}</p>
                  {row.ask && p.answer && (
                    <>
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={on ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
                        transition={at(p.ask, 0.45)}
                        className="ml-8 origin-bottom-right self-end text-right"
                      >
                        <p className="mb-1 text-[12px] text-ink/70">{t.rayume}</p>
                        <p className="rounded-2xl rounded-br-md bg-tint px-3.5 py-2 text-left text-[14px] leading-relaxed text-accent-text sm:px-4 sm:py-2.5 sm:text-[15px]">{row.ask}</p>
                      </motion.div>
                      <p className={bubble}>{p.answer.nodes}</p>
                    </>
                  )}
                </div>

                {/* what Rayume pulled out of it */}
                <div className={`flex flex-wrap gap-1.5 px-4 pb-1 pt-3.5 sm:gap-2 sm:px-5 sm:pt-4 lg:px-6 lg:py-7 ${row.ask ? "content-start lg:content-center" : "content-start"}`}>
                  {i === 0 && <p className={`w-full lg:hidden ${head}`}>{t.found}</p>}
                  {row.chips.map(([label, tone], k) => (
                    <motion.span
                      key={label}
                      initial={{ opacity: 0, scale: 0.85, y: 4 }}
                      animate={on ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.85, y: 4 }}
                      transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 26, delay: p.chips + k * 0.09 }}
                      className={`inline-flex h-7 items-center whitespace-nowrap rounded-lg px-2 text-[12.5px] sm:h-8 sm:px-2.5 sm:text-[13px] font-medium ${chipTone[tone]}`}
                    >
                      {label}
                    </motion.span>
                  ))}
                </div>

                {/* the Master Resume line, the same facts in the same colours */}
                <div className={`px-4 pb-5 pt-3 sm:px-5 sm:pb-6 sm:pt-4 lg:flex lg:flex-col lg:border-l lg:border-ink/10 lg:px-7 lg:py-7 ${row.ask ? "lg:justify-center" : ""}`}>
                  {/* phones: the employer on its own line, so the name never breaks */}
                  {i === 0 && (
                    <p className={`mb-2 lg:hidden ${head}`}>
                      {t.made}
                      <span className="block text-ink">{s.employer}</span>
                    </p>
                  )}
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                    transition={at(p.bullet, 0.6)}
                    className="relative pl-5 font-heading text-[17px] leading-[1.42] tracking-[-0.005em] sm:text-[21px]"
                  >
                    <span aria-hidden className="absolute left-0 top-[0.62em] size-1.5 rounded-full bg-ink/40" />
                    {split(keepLast(s.master[i]), row.bullet).map((run, k) =>
                      run.tone ? (
                        <mark key={k} className={`rounded-[5px] px-[3px] [box-decoration-break:clone] ${chipTone[run.tone]}`}>
                          {run.s}
                        </mark>
                      ) : (
                        <Fragment key={k}>{run.s}</Fragment>
                      ),
                    )}
                  </motion.p>
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </div>
    </Section>
  );
}
