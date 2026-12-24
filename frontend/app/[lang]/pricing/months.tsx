"use client";

import { useSyncExternalStore } from "react";
import { intl } from "@/lib/i18n";
import { useLang } from "../lang";
import { MONTHS } from "./plans";

const never = () => () => {};
const thisMonth = () => new Date().getFullYear() * 12 + new Date().getMonth();
const days = Array.from({ length: 20 }, (_, i) => i);
const kinds = ["bg-accent-deep", "bg-sky", "bg-success/45", "bg-warning/40"];
const kindOf = (month: number, day: number) => {
  const n = Math.sin(month * 91.7 + day * 47.3) * 43758.5453;
  const at = Math.floor((n - Math.floor(n)) * 9);
  return kinds[at] ?? "bg-ink/[0.07]";
};

export function Months({ legend, label, months, pick, over, hover }: { legend: string; label: (n: number) => string; months: number; pick: (n: number) => void; over: number; hover: (n: number) => void }) {
  const lang = useLang();
  const first = useSyncExternalStore(never, thisMonth, () => -1);
  const name = (i: number) => (first < 0 ? "\u00a0" : new Date(2000, (first + i) % 12, 1).toLocaleDateString(intl[lang], { month: "short" }).replace(".", ""));
  const until = over || months;
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-3" onPointerLeave={() => hover(0)}>
        {MONTHS.map((n, i) => {
          const on = n <= until;
          return (
            <label key={n} onPointerEnter={(e) => e.pointerType === "mouse" && hover(n)} className="group relative block cursor-pointer">
              <input type="radio" name="months" aria-label={label(n)} value={n} checked={n === months} onChange={() => pick(n)} className="sr-only" />
              <span
                data-month
                aria-hidden
                className={`flex h-[clamp(5.4rem,100svh-36rem,9.5rem)] flex-col rounded-xl p-1.5 outline-offset-2 outline-accent-text transition duration-300 ease-out group-active:scale-[0.97] group-has-focus-visible:outline-2 motion-reduce:transition-none sm:p-3 ${on ? "bg-surface shadow-float" : "bg-surface/55 shadow-card"} ${n === months ? "ring-2 ring-accent-deep" : ""}`}
              >
                <span className={`text-center text-[13px] font-medium leading-5 first-letter:uppercase sm:text-left sm:text-[14px] ${on ? "text-ink" : "text-ink/70"}`}>{name(i)}</span>
                <span className="mt-1.5 grid min-h-0 flex-1 grid-cols-3 grid-rows-4 gap-[3px] sm:grid-cols-5 sm:gap-1">
                  {days.map((d) => (
                    <span
                      key={d}
                      style={{ transitionDelay: on ? `${(n - 1) * 45 + d * 9}ms` : "0ms" }}
                      className={`rounded-[3px] transition-colors duration-300 motion-reduce:transition-none ${d > 11 ? "max-sm:hidden" : ""} ${on ? kindOf(n, d) : "bg-ink/[0.05]"}`}
                    />
                  ))}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
