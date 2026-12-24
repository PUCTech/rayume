"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

// How well a job fits, drawn one way on the site and in the extension, which compiles this file too: a ruler whose
// ticks stand up to the score. Imports nothing but React (docs/extension/README.md); words and icons come in as props.
export type Skill = { label: string; met: boolean | null };
export type SkillWords = { have: string; miss: string; missOnly: string; asks: string; more: (n: number) => string };

function Ruler({ score, ticks, className }: { score: number; ticks: number; className: string }) {
  const on = score > 0 ? Math.max(1, Math.round((score / 100) * ticks)) : 0;
  return (
    <span aria-hidden className={`flex items-end justify-between ${className}`}>
      {Array.from({ length: ticks }, (_, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${Math.round((i / ticks) * 500)}ms` }}
          className={`h-full w-0.5 origin-bottom transition-[scale,background-color] duration-300 ease-out motion-reduce:transition-none starting:scale-y-[0.4] starting:bg-ink/20 ${
            i >= on ? "scale-y-[0.4] bg-ink/20" : i === on - 1 ? "scale-y-100 bg-accent-deep" : "scale-y-[0.7] bg-accent-deep"
          }`}
        />
      ))}
    </span>
  );
}

export function FitMark({ score, name }: { score: number; name: string }) {
  return (
    <span role="img" aria-label={`${name}: ${score}/100`} title={name} className="inline-grid shrink-0 gap-1 align-middle tabular-nums">
      <span className="whitespace-nowrap text-[14px] font-medium leading-none text-ink">
        {score}
        <span className="text-[12px] font-normal text-ink/65">/100</span>
      </span>
      <Ruler score={score} ticks={11} className="h-2 w-[42px]" />
    </span>
  );
}

export function FitScore({ score, name, label, checks, icons, still, children }: { score: number; name: string; label: ReactNode; checks: { text: string; ok: boolean }[]; icons: { yes: ReactNode; no: ReactNode }; still: () => boolean; children?: ReactNode }) {
  const digits = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = digits.current;
    if (!el || still()) return;
    const from = performance.now();
    let frame = 0;
    const count = (now: number) => {
      const p = Math.min(1, Math.max(0, now - from) / 800);
      el.textContent = String(Math.round(score * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(count);
    };
    count(from);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = String(score);
    };
  }, [score]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-label={`${name}: ${score}/100`}>
      <div className="flex items-center gap-5">
        <div className="shrink-0">
          {label}
          <p role="img" aria-label={`${score}/100`} className="mt-1.5 whitespace-nowrap font-heading text-[46px] leading-none tracking-[-0.05em] tabular-nums">
            {/* the final number holds the place, unseen, while the digits count */}
            <span data-score={score} className="inline-grid justify-items-end before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-score)]">
              <span ref={digits} className="col-start-1 row-start-1">
                {score}
              </span>
            </span>
            <span className="text-[15px] tracking-[-0.02em] text-ink/65">/100</span>
          </p>
        </div>
        {checks.length > 0 && (
          <ul className="grid min-w-0 flex-1 gap-1.5 text-[13px] leading-[1.35] text-ink/80">
            {checks.map(({ text, ok }) => (
              <li key={text} className={`flex items-start gap-1.5 [&>svg]:mt-0.5 [&>svg]:size-3.5 [&>svg]:shrink-0 ${ok ? "[&>svg]:text-accent-deep" : "[&>svg]:text-ink/50"}`}>
                {ok ? icons.yes : icons.no}
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Ruler score={score} ticks={50} className="mt-3.5 h-4" />
      {children}
    </section>
  );
}

// What the job asks for in two groups. `few` folds each past that many, the missing ones later
export function FitSkills({ skills, words, few = Infinity }: { skills: Skill[]; words: SkillWords; few?: number }) {
  const have = skills.filter((s) => s.met);
  const miss = skills.filter((s) => s.met === false);
  const unchecked = skills.filter((s) => s.met === null);
  return (
    <div className="grid gap-3.5">
      <Group title={words.have} skills={have} few={few} more={words.more} filled />
      <Group title={have.length ? words.miss : words.missOnly} skills={miss} few={few + 3} more={words.more} />
      <Group title={words.asks} skills={unchecked} few={few + 3} more={words.more} />
    </div>
  );
}

function Group({ title, skills, few, more, filled }: { title: string; skills: Skill[]; few: number; more: (n: number) => string; filled?: boolean }) {
  const id = useId();
  const [all, setAll] = useState(false);
  if (!skills.length) return null;
  const shown = all || skills.length <= few + 1 ? skills : skills.slice(0, few);
  const chip = "min-w-0 max-w-full truncate rounded-lg px-2 text-[13px] leading-6";
  return (
    <div>
      <p id={id} className="text-[13px] text-ink/70">
        {title}
      </p>
      <ul aria-labelledby={id} className="mt-1.5 flex flex-wrap gap-1.5">
        {shown.map((s, i) => (
          <li
            key={i}
            title={s.label}
            style={{ transitionDelay: `${Math.min(i, 12) * 25}ms` }}
            className={`${chip} transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${filled ? "bg-sky font-medium text-accent-text" : "bg-surface text-ink/80 shadow-card"}`}
          >
            {s.label}
          </li>
        ))}
        {shown.length < skills.length && (
          <li>
            <button type="button" onClick={() => setAll(true)} className="-my-1 min-h-8 rounded-full px-1.5 text-[13px] font-medium text-accent-text hover:underline">
              {more(skills.length - shown.length)}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

const bone = "block animate-pulse rounded-full bg-ink/[0.07] motion-reduce:animate-none";

export function FitBones() {
  return (
    <div aria-hidden>
      <div className="flex h-[70px] items-center gap-5">
        <div className="w-24 shrink-0">
          <span className={`h-3 w-14 ${bone}`} />
          <span className={`mt-3 h-9 w-24 ${bone}`} />
        </div>
        <div className="grid flex-1 gap-3">
          {["w-11/12", "w-4/5", "w-5/6"].map((w) => (
            <span key={w} className={`h-2.5 ${w} ${bone}`} />
          ))}
        </div>
      </div>
      <Ruler score={0} ticks={50} className="mt-3.5 h-4 animate-pulse motion-reduce:animate-none" />
    </div>
  );
}

export function SkillBones() {
  return (
    <div aria-hidden className="grid gap-3.5">
      {[["w-24", "w-16", "w-14", "w-20"], ["w-20", "w-20", "w-24"]].map(([title, ...chips], i) => (
        <div key={i}>
          <span className={`my-1 h-2.5 ${title} ${bone}`} />
          <div className="mt-2 flex gap-1.5">
            {chips.map((w, k) => (
              <span key={k} className={`h-6 rounded-lg! ${w} ${bone}`} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
