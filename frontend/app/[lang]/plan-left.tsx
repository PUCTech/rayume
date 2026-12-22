"use client";

import Link from "next/link";
import { planDay } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";
import { usePlan } from "./resumes/store";

const text = copy({
  en: {
    left: (n: number, day: string) => `${n === 1 ? "1 tailored resume" : `${n} tailored resumes`} left this month. More on ${day}.`,
    none: (day: string) => `You've used this month's tailored resumes. More on ${day}.`,
    plans: "See the plans",
  },
  "pt-BR": {
    left: (n: number, day: string) => `${n === 1 ? "Resta 1 currículo adaptado" : `Restam ${n} currículos adaptados`} neste mês. Mais em ${day}.`,
    none: (day: string) => `Você usou os currículos adaptados deste mês. Mais em ${day}.`,
    plans: "Ver os planos",
  },
});

// One quiet line where people tailor, only when the month is about to run out. Nothing while the plans aren't on sale.
export function PlanLeft({ className = "" }: { className?: string }) {
  const lang = useLang();
  const t = text[lang];
  const plan = usePlan().data;
  if (plan?.left == null || plan.left > 3) return null;
  const day = planDay(plan.resets_at, lang);
  return (
    <p className={`text-[14px] leading-relaxed text-ink/70 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0 ${className}`}>
      {plan.left ? t.left(plan.left, day) : t.none(day)}{" "}
      {plan.plan !== "pro" && (
        <Link href="/pricing" className="whitespace-nowrap text-accent-text underline underline-offset-2 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center">
          {t.plans}
        </Link>
      )}
    </p>
  );
}
