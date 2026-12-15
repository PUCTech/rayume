"use client";

import { useState } from "react";
import type { Posting } from "../app/data";
import type { Saved } from "../resumes/data";
import { day, localDay, serif } from "../resumes/shared";
import { copy, intl } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    day: (t: { saved: number; applied: number; tailored: number }) =>
      [t.saved && `${t.saved} saved`, t.applied && `${t.applied} applied`, t.tailored && `${t.tailored} ${t.tailored === 1 ? "resume" : "resumes"} tailored`].filter(Boolean).join(", "),
    nothing: "nothing",
    last: "Last three months",
    sent: (n: number) => `${n === 1 ? "application" : "applications"} sent`,
    week: (n: number) => (n ? `${n} this week` : "None yet this week"),
    tailored: (n: number) => `, ${n} ${n === 1 ? "resume" : "resumes"} tailored`,
    summary: (n: number, week: number) => `${n} ${n === 1 ? "application" : "applications"} sent in the last three months, ${week} this week`,
    legend: "A square a day, darker for more done. Under each week, applications sent.",
  },
  "pt-BR": {
    day: (t: { saved: number; applied: number; tailored: number }) =>
      [t.saved && `${t.saved} ${t.saved === 1 ? "salva" : "salvas"}`, t.applied && `${t.applied} ${t.applied === 1 ? "candidatura" : "candidaturas"}`, t.tailored && `${t.tailored} ${t.tailored === 1 ? "currículo adaptado" : "currículos adaptados"}`].filter(Boolean).join(", "),
    nothing: "nada",
    last: "Últimos três meses",
    sent: (n: number) => (n === 1 ? "candidatura enviada" : "candidaturas enviadas"),
    week: (n: number) => (n ? `${n} nesta semana` : "Nenhuma ainda nesta semana"),
    tailored: (n: number) => `, ${n} ${n === 1 ? "currículo adaptado" : "currículos adaptados"}`,
    summary: (n: number, week: number) => `${n} ${n === 1 ? "candidatura enviada" : "candidaturas enviadas"} nos últimos três meses, ${week} nesta semana`,
    legend: "Um quadrado por dia, mais escuro quanto mais coisa feita. Embaixo de cada semana, as candidaturas enviadas.",
  },
});

// about three months: a hunt is weeks long, so a year of empty squares said nothing
const WEEKS = 13;
// a day as YYYY-MM-DD in the person's own time zone
const iso = (d: Date) => d.toLocaleDateString("en-CA");
// one hue, light to dark, by how much happened that day (tints by opacity, as the design system does)
const shade = (n: number) => (n === 0 ? "bg-ink/[0.07]" : n === 1 ? "bg-accent/30" : n === 2 ? "bg-accent/55" : n === 3 ? "bg-accent/80" : "bg-accent");
type Tally = { saved: number; applied: number; tailored: number };
const sum = (t?: Tally) => (t ? t.saved + t.applied + t.tailored : 0);

// The last three months of the hunt, worked out from the list, nothing stored or scored. On the left the
// number that matters, applications sent, in the display face; on the right a square a day, a column a week
// (Sunday on top, today last), shaded by how many jobs were saved, tailored for and applied to, with each
// week's applications under its column (the old bar chart, folded in). No card around it: it sits on the page.
// Hovering or focusing a square says what happened that day. Thirteen columns fit a phone, so nothing scrolls.
export function Activity({ jobs, list }: { jobs: Posting[]; list: Saved[] }) {
  const [hover, setHover] = useState<string>();
  const lang = useLang();
  const w = text[lang];
  // "1 saved, 1 applied" for a day's readout
  const said = (t?: Tally) => (t && w.day(t)) || w.nothing;

  const tallies = new Map<string, Tally>();
  const add = (d: string | undefined, k: keyof Tally) => {
    if (!d) return;
    const t = tallies.get(localDay(d)) ?? { saved: 0, applied: 0, tailored: 0 };
    t[k]++;
    tallies.set(localDay(d), t);
  };
  jobs.forEach((j) => (add(j.saved, "saved"), add(j.applied, "applied")));
  list.forEach((r) => r.job && add(r.updated, "tailored"));

  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay() - (WEEKS - 1) * 7);
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return iso(d);
  });
  const end = iso(today);
  const from = days[0];
  const weekAgo = days[days.indexOf(end) - 6];
  const sentSince = (since: string) => jobs.filter((j) => j.applied && localDay(j.applied) >= since).length;
  const applied = sentSince(from);
  const thisWeek = sentSince(weekAgo);
  const tailored = list.filter((r) => r.job && localDay(r.updated) >= from).length;
  // applications in each column's week
  const perWeek = Array.from({ length: WEEKS }, (_, w) => {
    const [a, b] = [days[w * 7], days[w * 7 + 6]];
    return jobs.filter((j) => j.applied && localDay(j.applied) >= a && localDay(j.applied) <= b).length;
  });
  // a month's name over the week it starts in
  const months = Array.from({ length: WEEKS }, (_, w) => {
    const first = days[w * 7];
    return !w || first.slice(5, 7) !== days[(w - 1) * 7].slice(5, 7) ? new Date(first + "T12:00").toLocaleDateString(intl[lang], { month: "short" }).replace(".", "") : "";
  });
  // fluid squares on a phone, 16px ones from lg, so the band stays short and the page doesn't stretch it
  const cols = "grid-cols-[repeat(13,minmax(0,1fr))] lg:grid-cols-[repeat(13,16px)]";

  return (
    <section aria-labelledby="pulse" className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10 lg:gap-12">
      <div>
        <h2 id="pulse" className="text-sm text-ink/60">
          {w.last}
        </h2>
        <p className={`${serif} mt-1.5 text-[3rem] leading-none tracking-[-0.03em]`}>
          {applied} <span className="text-[1.5rem] tracking-[-0.02em] text-ink/70">{w.sent(applied)}</span>
        </p>
        <p className="mt-3 text-sm text-ink/65">
          {w.week(thisWeek)}
          {tailored > 0 && w.tailored(tailored)}
        </p>
      </div>

      <figure className="w-full lg:w-auto">
        <div aria-hidden className={`grid gap-1 text-[11px] text-ink/50 lg:gap-[3px] ${cols}`}>
          {months.map((m, i) => (
            <span key={i} className="h-4 overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={w.summary(applied, thisWeek)}
          className={`grid grid-flow-col grid-rows-7 gap-1 lg:gap-[3px] ${cols}`}
          onMouseLeave={() => setHover(undefined)}
        >
          {days.map((d) =>
            d > end ? (
              <span key={d} />
            ) : (
              <span
                key={d}
                onMouseEnter={() => setHover(`${day(d)}: ${said(tallies.get(d))}`)}
                className={`aspect-square rounded-[3px] transition hover:ring-2 hover:ring-ink/40 ${shade(sum(tallies.get(d)))} ${d === end ? "ring-1 ring-ink/40" : ""}`}
              />
            ),
          )}
        </div>
        {/* each week's applications, under its column; nothing for an empty week */}
        <div aria-hidden className={`mt-1 grid gap-1 text-center text-[11px] font-medium text-accent-text lg:gap-[3px] ${cols}`}>
          {perWeek.map((n, i) => (
            <span key={i} className="h-4">
              {n || ""}
            </span>
          ))}
        </div>
        <figcaption aria-live="polite" className="mt-1 min-h-4 max-w-[13rem] text-[12px] text-ink/60 max-lg:max-w-none">
          {hover ?? w.legend}
        </figcaption>
      </figure>
    </section>
  );
}
