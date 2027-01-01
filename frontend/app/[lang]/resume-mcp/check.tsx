"use client";

import { AnimatePresence, motion } from "motion/react";
import { ease } from "@/components/site";
import { Check, CircleNotch, X } from "@/components/icons";
import { useLang } from "../lang";
import { Mark } from "../logo";
import { BrandLogo } from "../(home)/brand-logo";
import { Typed, useSteps } from "../(home)/kit";
import { words } from "./words";

const HOLDS = [2200, 1100, 3200, 1100, 3600];

export function DraftCheck() {
  const t = words[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>(HOLDS);
  const quick = still ? { duration: 0 } : { duration: 0.34, ease };
  const fixed = step > 2;
  const state = step === 2 ? "refused" : step === 4 ? "saved" : step === 0 ? "draft" : "checking";
  const mark = `rounded-[3px] transition-colors duration-300 ${step === 2 ? "bg-error/15 text-error-text" : ""}`;
  return (
    <div ref={ref} role="img" aria-label={t.checkAlt} className="overflow-hidden rounded-2xl bg-surface shadow-float">
      <div aria-hidden>
        <div className="border-b border-ink/10 p-6 md:p-8">
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink/70">
            <Mark className="h-4 w-auto" /> {t.master}
          </p>
          <p className="mt-3 text-[16px] leading-6">{t.own}</p>
        </div>
        <div className="p-6 md:p-8">
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink/70">
            <BrandLogo src="/logos/apps/claude.svg" color="#D97757" size={16} /> {t.draft}
          </p>
          <div className="mt-3 grid text-[16px] leading-6">
            <span className="invisible [grid-area:1/1]">{t.own}</span>
            <AnimatePresence initial={false} mode="wait">
              <motion.span key={fixed ? "fixed" : "wrong"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={quick} className="[grid-area:1/1]">
                {fixed ? (
                  t.own
                ) : step === 0 ? (
                  <Typed text={t.wrong.join("")} on still={still} ms={20} />
                ) : (
                  <>
                    <span className={mark}>{t.wrong[0]}</span>
                    {t.wrong[1]}
                    <span className={mark}>{t.wrong[2]}</span>
                    {t.wrong[3]}
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
        <div className="flex h-28 items-center border-t border-ink/10 px-6 md:px-8 xl:h-24">
          <AnimatePresence initial={false} mode="wait">
            {state !== "draft" && (
              <motion.div key={state} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={quick} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] leading-5">
                <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-medium ${state === "refused" ? "bg-error/12 text-error-text" : state === "saved" ? "bg-mint text-success-text" : "bg-ink/[0.05]"}`}>
                  {state === "refused" ? <X weight="bold" className="size-3.5" /> : state === "saved" ? <Check weight="bold" className="size-3.5" /> : <CircleNotch className="size-3.5 animate-spin motion-reduce:animate-none" />}
                  {t[state]}
                </span>
                {state !== "checking" && <span>{state === "refused" ? t.why : t.good}</span>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
