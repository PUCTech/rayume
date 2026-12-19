"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { label } from "./labels";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { reducedMotion } from "@/lib/motion";

export const groups = ["layout", "color", "density", "language"] as const;
export type Key = (typeof groups)[number];
export type Picked = Record<Key, string[]>;

const text = copy({
  en: {
    filters: "Filters",
    groups: { layout: "Layout", color: "Look", density: "Density", language: "Language" } as Record<Key, string>,
    ats: "ATS-friendly",
    atsHint: "One column, plain text a parser can read",
    clear: "Clear all",
    more: (n: number) => `${n} more`,
    fewer: "Fewer",
  },
  "pt-BR": {
    filters: "Filtros",
    groups: { layout: "Layout", color: "Visual", density: "Densidade", language: "Idioma" } as Record<Key, string>,
    ats: "Bom para ATS",
    atsHint: "Uma coluna, texto que um leitor de ATS entende",
    clear: "Limpar tudo",
    more: (n: number) => `Mais ${n}`,
    fewer: "Menos",
  },
});

const row =
  "flex min-h-10 w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-[14px] transition duration-200 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-45 pointer-coarse:min-h-11";
const box = "grid size-[18px] shrink-0 place-items-center rounded-[5px] transition duration-200";

function Check({ on, tone }: { on: boolean; tone: "accent" | "success" }) {
  const fill = tone === "accent" ? "bg-accent-deep" : "bg-success";
  return (
    <span aria-hidden className={`${box} ${on ? `${fill} text-white` : "bg-surface shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--color-ink)_22%,transparent)]"}`}>
      <svg viewBox="0 0 20 20" className={`size-3 transition duration-200 ${on ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 10.5 3.2 3L15 7" />
      </svg>
    </span>
  );
}

const shownLanguages = 4;

// The filter column (a sheet on phones): ATS-friendly first, then each group with its values and how many
// templates each would show alongside the other filters already set. Nothing ticked in a group means it
// doesn't filter; ticking two in one group shows either.
export function Filters({
  values,
  picked,
  ats,
  count,
  atsCount,
  onToggle,
  onAts,
  onClear,
  filtered,
}: {
  values: Record<Key, string[]>;
  picked: Picked;
  ats: boolean;
  count: (k: Key, v: string) => number;
  atsCount: number;
  onToggle: (k: Key, v: string) => void;
  onAts: () => void;
  onClear: () => void;
  filtered: boolean;
}) {
  const lang = useLang();
  const t = text[lang];
  const [all, setAll] = useState(false);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex min-h-9 items-center justify-between gap-3 px-2.5">
        <h2 className="text-[15px] font-medium">{t.filters}</h2>
        {filtered && (
          <button type="button" onClick={onClear} className="-mr-2 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-medium text-accent-text transition hover:bg-tint">
            {t.clear}
          </button>
        )}
      </div>

      <button type="button" aria-pressed={ats} disabled={!ats && !atsCount} onClick={onAts} className={`${row} -mt-4 items-start ${ats ? "bg-mint text-success-text" : "hover:bg-ink/[0.04]"}`}>
        <span className="mt-0.5">
          <Check on={ats} tone="success" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{t.ats}</span>
          <span className={`mt-0.5 block text-[13px] leading-snug ${ats ? "text-success-text" : "text-ink/70"}`}>{t.atsHint}</span>
        </span>
        <span className={`mt-0.5 text-[13px] tabular-nums ${ats ? "text-success-text" : "text-ink/70"}`}>{atsCount}</span>
      </button>

      {groups.map((key) => {
        const list = values[key];
        const many = key === "language" && list.length > shownLanguages + 1;
        const visible = many && !all ? list.filter((v, i) => i < shownLanguages || picked[key].includes(v)) : list;
        return (
          <fieldset key={key} className="min-w-0">
            <legend className="px-2.5 pb-1.5 text-[13px] text-ink/70">{t.groups[key]}</legend>
            <div className="flex flex-col gap-0.5">
              {visible.map((v) => {
                const on = picked[key].includes(v);
                const n = count(key, v);
                return (
                  <button key={v} type="button" aria-pressed={on} disabled={!on && !n} onClick={() => onToggle(key, v)} className={`${row} ${on ? "bg-tint text-accent-text" : "hover:bg-ink/[0.04]"}`}>
                    <Check on={on} tone="accent" />
                    <span className="min-w-0 flex-1 truncate">{label(lang, v)}</span>
                    <span className={`text-[13px] tabular-nums ${on ? "text-accent-text" : "text-ink/70"}`}>{n}</span>
                  </button>
                );
              })}
              {many && (
                <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="mt-0.5 self-start whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-accent-text transition hover:bg-tint pointer-coarse:py-2.5">
                  {all ? t.fewer : t.more(list.length - shownLanguages)}
                </button>
              )}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

// The phone's filters: a sheet that rises from the bottom, with the action that closes it pinned at its foot.
export function Sheet({ onClose, footer, children }: { onClose: () => void; footer: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const t = text[useLang()];
  const close = () => {
    if (reducedMotion()) return onClose();
    root.current?.setAttribute("data-closing", "");
    setTimeout(onClose, 200);
  };

  useEffect(() => {
    panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
    // close only reads refs and onClose, which the caller keeps while it's open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={root} className="group fixed inset-0 z-50 lg:hidden">
      <div aria-hidden onClick={close} className="absolute inset-0 bg-ink/25 transition duration-300 group-data-closing:opacity-0 group-data-closing:duration-200 starting:opacity-0" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t.filters}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[24px] bg-paper shadow-float outline-none transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-closing:translate-y-full group-data-closing:duration-200 group-data-closing:ease-in starting:translate-y-full motion-reduce:transition-none"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6 pt-4">{children}</div>
        <div className="border-t border-ink/10 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4" onClick={(e) => (e.target as HTMLElement).closest("[data-close]") && close()}>
          {footer}
        </div>
      </div>
    </div>
  );
}
