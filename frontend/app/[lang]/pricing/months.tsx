"use client";

import { motion } from "motion/react";
import { useStill } from "@/components/site";
import { MONTHS } from "./plans";

export function Months({ legend, label, months, pick }: { legend: string; label: (n: number) => string; months: number; pick: (n: number) => void }) {
  const still = useStill();
  return (
    <fieldset className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden className="text-[15px] font-medium sm:text-[16px]">
        {legend}
      </span>
      <div className="grid grid-cols-6 rounded-full bg-ink/[0.06] p-1 lg:w-[38rem]">
        {MONTHS.map((n) => {
          const on = n === months;
          return (
            <label key={n} className="group relative grid h-11 cursor-pointer place-items-center rounded-full outline-offset-2 outline-accent-text has-focus-visible:outline-2">
              <input type="radio" name="months" aria-label={label(n)} value={n} checked={on} onChange={() => pick(n)} className="sr-only" />
              {on && <motion.span aria-hidden layoutId="months-on" className="absolute inset-0 rounded-full bg-surface shadow-card" transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }} />}
              <span aria-hidden className={`relative whitespace-nowrap text-[15px] tabular-nums transition-colors ${on ? "font-medium text-ink" : "text-ink/70 group-hover:text-ink"}`}>
                <span className="sm:hidden">{n}</span>
                <span className="max-sm:hidden">{label(n)}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
