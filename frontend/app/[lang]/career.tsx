"use client";

import type { CareerStage } from "@/lib/auth";
import { copy, type Lang } from "@/lib/i18n";
import { input } from "./(auth)/form";
import { useLang } from "./lang";

const text = copy({
  en: {
    title: "What you're going for",
    why: "Both are optional and stay off your resumes. They tell us who Rayume works for.",
    where: "Where you are",
    stages: { student: "Student", graduating: "About to graduate", junior: "First years of work", experienced: "Experienced" },
    role: "The role you want",
    example: "Backend internship",
  },
  "pt-BR": {
    title: "O que você procura",
    why: "Os dois são opcionais e não entram nos seus currículos. Eles mostram para a gente para quem o Rayume funciona.",
    where: "Seu momento",
    stages: { student: "Na faculdade", graduating: "Perto de me formar", junior: "Primeiros anos de trabalho", experienced: "Com experiência" },
    role: "A vaga que você quer",
    example: "Estágio em backend",
  },
});
export type Career = { career_stage: CareerStage | null; target_role: string };
// the four stages with their names, for Personal information and onboarding's question
export const stages = (lang: Lang) => Object.entries(text[lang].stages) as [CareerStage, string][];

// Where someone is in their career and the role they're after: asked once in onboarding, changed in Personal
// information. Picking the lit stage again clears it.
export function CareerFields({ v, onChange, disabled }: { v: Career; onChange: (v: Career) => void; disabled?: boolean }) {
  const lang = useLang();
  const t = text[lang];
  return (
    <section aria-labelledby="career" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div>
        <h2 id="career" className="text-[15px] font-medium">
          {t.title}
        </h2>
        <p className="mt-1 max-w-[52ch] text-[13px] leading-snug text-ink/70">{t.why}</p>
      </div>
      <div role="group" aria-label={t.where} className="flex flex-wrap gap-2">
        {stages(lang).map(([s, name]) => {
          const on = v.career_stage === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => onChange({ ...v, career_stage: on ? null : s })}
              className={`h-10 rounded-full px-4 text-[14px] transition duration-200 active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none pointer-coarse:h-11 ${on ? "bg-accent/10 font-medium text-accent-text ring-1 ring-inset ring-accent-text" : "bg-surface text-ink/80 shadow-card hover:text-ink"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <label className="block text-sm font-medium">
        {t.role}
        <input name="target_role" value={v.target_role} disabled={disabled} maxLength={100} placeholder={t.example} onChange={(e) => onChange({ ...v, target_role: e.target.value })} className={`${input} font-normal`} />
      </label>
    </section>
  );
}
