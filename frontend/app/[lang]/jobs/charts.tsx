"use client";

import { useState } from "react";
import type { Posting } from "../app/data";
import type { Saved } from "../resumes/data";
import { day, localDay } from "../resumes/shared";
import { copy, intl } from "@/lib/i18n";
import { useLang } from "../lang";

type Tally = { saved: number; tailored: number; applied: number };
// bottom to top of a bar is applied, tailored, saved; listed in the order a job goes through them
const kinds = ["saved", "tailored", "applied"] as const;

const text = copy({
  en: {
    week: "This week",
    sent: (n: number): string => (n === 1 ? "application sent" : "applications sent"),
    rest: (t: Tally) => [t.saved && `${t.saved} saved`, t.tailored && `${t.tailored} tailored`].filter(Boolean).join(", "),
    kinds: { saved: "Saved", tailored: "Tailored", applied: "Sent" },
    last: "Last three months",
    readout: (when: string, t: Tally) => `Week of ${when}: ${[t.saved && `${t.saved} saved`, t.tailored && `${t.tailored} tailored`, t.applied && `${t.applied} sent`].filter(Boolean).join(", ") || "nothing"}`,
    summary: (t: Tally) => `Last three months: ${t.saved} saved, ${t.tailored} tailored, ${t.applied} sent`,
  },
  "pt-BR": {
    week: "Esta semana",
    sent: (n: number): string => (n === 1 ? "candidatura enviada" : "candidaturas enviadas"),
    rest: (t: Tally) => [t.saved && `${t.saved} ${t.saved === 1 ? "salva" : "salvas"}`, t.tailored && `${t.tailored} ${t.tailored === 1 ? "adaptada" : "adaptadas"}`].filter(Boolean).join(", "),
    kinds: { saved: "Salvas", tailored: "Adaptadas", applied: "Enviadas" },
    last: "Últimos três meses",
    readout: (when: string, t: Tally) => `Semana de ${when}: ${[t.saved && `${t.saved} ${t.saved === 1 ? "salva" : "salvas"}`, t.tailored && `${t.tailored} ${t.tailored === 1 ? "adaptada" : "adaptadas"}`, t.applied && `${t.applied} ${t.applied === 1 ? "enviada" : "enviadas"}`].filter(Boolean).join(", ") || "nada"}`,
    summary: (t: Tally) => `Últimos três meses: ${t.saved} salvas, ${t.tailored} adaptadas, ${t.applied} enviadas`,
  },
});

// about three months: a hunt is weeks long
const WEEKS = 13;
// a day as YYYY-MM-DD in the person's own time zone
const iso = (d: Date) => d.toLocaleDateString("en-CA");
// one hue, lightest for the first step, deepest for the one that counts (a chart, not status: no status colours).
// Tailored is striped too: in dark mode it has the same lightness as saved (1.02:1), so without a pattern only the
// hue tells them apart, which colour-blind eyes can't. The legend shares these, so it gets the stripes too.
const fill: Record<(typeof kinds)[number], string> = {
  saved: "bg-ink/20",
  tailored: "bg-accent/20 bg-[repeating-linear-gradient(135deg,var(--color-accent)_0_1.5px,transparent_1.5px_4px)]",
  applied: "bg-accent-deep",
};
const total = (t: Tally) => t.saved + t.tailored + t.applied;

// The hunt over the last three months, worked out from the list, nothing stored or scored. On the left this
// week (the last column): applications sent in the display face, then what else moved. On the right a bar a
// week, stacked saved / tailored / sent, filling the width so the band reads at a glance. Hovering a bar says
// what happened that week; screen readers get the totals.
export function Activity({ jobs, list }: { jobs: Posting[]; list: Saved[] }) {
  const lang = useLang();
  const w = text[lang];
  const [hover, setHover] = useState<number>();

  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay() - (WEEKS - 1) * 7);
  const firsts = Array.from({ length: WEEKS }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i * 7);
    return iso(d);
  });
  const weeks = firsts.map((): Tally => ({ saved: 0, tailored: 0, applied: 0 }));
  const add = (d: string | undefined, k: keyof Tally) => {
    if (!d) return;
    const i = Math.floor((Date.parse(localDay(d)) - Date.parse(firsts[0])) / (7 * 864e5));
    if (i >= 0 && i < WEEKS) weeks[i][k]++;
  };
  jobs.forEach((j) => (add(j.saved, "saved"), add(j.applied, "applied")));
  list.forEach((r) => r.job && add(r.updated, "tailored"));

  const now = weeks[WEEKS - 1];
  const all = weeks.reduce((a, t) => ({ saved: a.saved + t.saved, tailored: a.tailored + t.tailored, applied: a.applied + t.applied }));
  const max = Math.max(1, ...weeks.map(total));
  // a month's name under the week it starts in
  const months = firsts.map((f, i) => (!i || f.slice(5, 7) !== firsts[i - 1].slice(5, 7) ? new Date(f + "T12:00").toLocaleDateString(intl[lang], { month: "short" }).replace(".", "") : ""));

  return (
    <section aria-labelledby="pulse" className="grid grid-cols-1 gap-6 rounded-2xl bg-surface p-5 shadow-card sm:p-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-end lg:gap-12">
      <div className="transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0">
        <h2 id="pulse" className="text-[14px] font-medium">
          {w.week}
        </h2>
        <p className="font-heading mt-3 text-[44px] leading-none tracking-[-0.03em] lg:text-[52px]">
          <span className="tabular-nums">{now.applied}</span> <span className="text-[20px] tracking-[-0.01em] text-ink/70">{w.sent(now.applied)}</span>
        </p>
        <p className="mt-3 min-h-5 text-[14px] text-ink/70">{w.rest(now)}</p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink/70 lg:mt-6">
          {kinds.map((k) => (
            <li key={k} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`size-2.5 rounded-[3px] ${fill[k]}`} />
              {w.kinds[k]}
            </li>
          ))}
        </ul>
      </div>

      <figure className="min-w-0">
        <figcaption aria-live="polite" className="mb-2 min-h-5 text-[13px] text-ink/70 lg:mb-3">
          {hover === undefined ? w.last : w.readout(day(firsts[hover]), weeks[hover])}
        </figcaption>
        <div role="img" aria-label={w.summary(all)} className="grid h-20 grid-cols-[repeat(13,minmax(0,1fr))] items-end gap-1.5 sm:gap-2 lg:h-32" onMouseLeave={() => setHover(undefined)}>
          {weeks.map((t, i) => (
            <div key={i} onMouseEnter={() => setHover(i)} className="group flex h-full flex-col justify-end">
              <span aria-hidden className="mb-1 text-center text-[12px] tabular-nums text-ink/70">
                {total(t) || ""}
              </span>
              {total(t) ? (
                <div
                  style={{ height: `${(total(t) / max) * 100}%`, transitionDelay: `${i * 25}ms` }}
                  className={`flex origin-bottom flex-col gap-[2px] transition duration-500 ease-out group-hover:opacity-80 motion-reduce:transition-none starting:scale-y-0 ${hover !== undefined && hover !== i ? "opacity-50" : ""}`}
                >
                  {kinds.map((k) => t[k] > 0 && <span key={k} style={{ flexGrow: t[k] }} className={`min-h-[3px] basis-0 rounded-[4px] ${fill[k]}`} />)}
                </div>
              ) : (
                <span className="h-[3px] rounded-full bg-ink/[0.06]" />
              )}
            </div>
          ))}
        </div>
        <div aria-hidden className="mt-2 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 border-t border-ink/10 pt-2 text-[12px] text-ink/70 sm:gap-2">
          {months.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
      </figure>
    </section>
  );
}
