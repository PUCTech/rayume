"use client";

import { useState } from "react";
import Link from "next/link";
import { Popover } from "@base-ui/react/popover";
import { planDay } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";
import { reloadPlan, usePlan } from "./resumes/store";

const text = copy({
  en: {
    title: "This month's usage",
    label: (pct: number) => `Plan usage: ${pct}%`,
    resumes: "Tailored resumes",
    chat: "Chat messages",
    of: (used: number, limit: number) => `${used} of ${limit}`,
    resets: (day: string) => `Starts again on ${day}.`,
    details: "See your plan",
  },
  "pt-BR": {
    title: "Uso deste mês",
    label: (pct: number) => `Uso do plano: ${pct}%`,
    resumes: "Currículos adaptados",
    chat: "Mensagens no chat",
    of: (used: number, limit: number) => `${used} de ${limit}`,
    resets: (day: string) => `Recomeça em ${day}.`,
    details: "Ver seu plano",
  },
});

// 100% only when nothing is left
const percent = (used: number, limit: number) => (used >= limit ? 100 : Math.min(99, Math.round((used / limit) * 100)));
const tone = (pct: number) => (pct >= 100 ? "text-error" : pct >= 80 ? "text-warning" : "text-accent");

// The month's usage beside the account in the sidebar: a ring for whichever count is closest to its limit, opening both.
// Nothing while the plans aren't on sale.
export function PlanRing() {
  const lang = useLang();
  const t = text[lang];
  const { data: plan, error } = usePlan();
  const [open, setOpen] = useState(false);
  if (!plan) return error ? null : <span aria-hidden className="mx-2 size-5 shrink-0 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />;
  const rows = [
    { name: t.resumes, used: plan.used, limit: plan.limit },
    { name: t.chat, used: plan.chat.used, limit: plan.chat.limit },
  ].flatMap(({ name, used, limit }) => (limit === null ? [] : [{ name, used, limit, pct: percent(used, limit) }]));
  if (!rows.length) return null;
  const most = Math.max(...rows.map((r) => r.pct));
  return (
    <Popover.Root
      open={open}
      onOpenChange={(now) => {
        setOpen(now);
        if (now) reloadPlan();
      }}
    >
      <Popover.Trigger
        aria-label={t.label(most)}
        className="grid size-9 shrink-0 place-items-center rounded-full transition duration-200 hover:bg-ink/5 active:scale-95 data-popup-open:bg-ink/5 pointer-coarse:size-11"
      >
        <svg aria-hidden viewBox="0 0 20 20" fill="none" strokeWidth="3" className={`size-5 -rotate-90 transition-colors duration-300 ${tone(most)}`}>
          <circle cx="10" cy="10" r="8" className="stroke-ink/15" />
          {most > 0 && (
            <circle
              cx="10"
              cy="10"
              r="8"
              pathLength={100}
              strokeDasharray={100}
              strokeLinecap="round"
              stroke="currentColor"
              style={{ "--left": 100 - most } as React.CSSProperties}
              className="transition-[stroke-dashoffset] duration-700 ease-out [stroke-dashoffset:var(--left)] motion-reduce:transition-none starting:[stroke-dashoffset:100]"
            />
          )}
        </svg>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="start" sideOffset={8} collisionPadding={12} className="z-60 outline-none">
          <Popover.Popup className="w-72 origin-(--transform-origin) rounded-2xl bg-surface p-4 text-ink shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="text-[14px] font-medium">{t.title}</Popover.Title>
            <ul className="mt-3 grid gap-4">
              {rows.map(({ name, used, limit, pct }) => (
                <li key={name} className="text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span>{name}</span>
                    <span className="font-medium tabular-nums">{pct}%</span>
                  </div>
                  <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <div className={`h-full origin-left rounded-full bg-current transition-[scale,width] duration-700 ease-out motion-reduce:transition-none starting:scale-x-0 ${tone(pct)}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 tabular-nums text-ink/70">{t.of(used, limit)}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-ink/10 pt-3 text-[13px] text-ink/70">
              {t.resets(planDay(plan.resets_at, lang))}{" "}
              <Link href="/settings/plan" onClick={() => setOpen(false)} className="whitespace-nowrap text-accent-text underline underline-offset-2">
                {t.details}
              </Link>
            </p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
