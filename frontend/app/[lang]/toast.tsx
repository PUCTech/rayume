"use client";

import { useSyncExternalStore } from "react";
import { CheckCircle, WarningCircle, X } from "@/components/icons";
import { useLang } from "./lang";

// Short notes after an action ("Resume deleted", "Copied"), bottom centre, one at a time on top of each other,
// gone after a few seconds (longer with an action, like Undo). The signed-in shell mounts the <Toaster />; any page
// calls toast(). Announced to screen readers through the status region.

type Toast = { id: number; text: string; tone: "ok" | "error"; action?: { label: string; run: () => void } };
let toasts: Toast[] = [];
let next = 1;
const subs = new Set<() => void>();
const emit = (list: Toast[]) => {
  toasts = list;
  subs.forEach((f) => f());
};
export function dismiss(id: number) {
  emit(toasts.filter((t) => t.id !== id));
}
export function toast(text: string, opts: { tone?: "ok" | "error"; action?: Toast["action"]; ms?: number } = {}) {
  const t: Toast = { id: next++, text, tone: opts.tone ?? "ok", action: opts.action };
  emit([...toasts.slice(-2), t]);
  setTimeout(() => dismiss(t.id), opts.ms ?? (t.action || t.tone === "error" ? 7000 : 3500));
  return t.id;
}

export function Toaster() {
  const dismissLabel = useLang() === "en" ? "Dismiss" : "Fechar";
  const list = useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => toasts,
    () => toasts,
  );
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(1.25rem+var(--tabbar,0px))] z-[80] flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-2.5 rounded-[22px] bg-ink py-1.5 pl-4 pr-1.5 text-[14px] text-on-ink shadow-float transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:scale-95 starting:opacity-0"
        >
          {t.tone === "error" ? <WarningCircle aria-hidden className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-error)_45%,white)]" /> : <CheckCircle aria-hidden className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-success)_45%,white)]" />}
          <span className="line-clamp-2 min-w-0">{t.text}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
              className="shrink-0 rounded-full px-3 py-1 font-medium text-on-ink transition hover:bg-on-ink/15 pointer-coarse:py-2.5"
            >
              {t.action.label}
            </button>
          )}
          <button type="button" aria-label={dismissLabel} onClick={() => dismiss(t.id)} className="grid size-7 shrink-0 place-items-center rounded-full text-on-ink/70 transition hover:bg-on-ink/15 hover:text-on-ink pointer-coarse:size-11">
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
