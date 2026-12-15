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
  setTimeout(() => dismiss(t.id), opts.ms ?? (t.action ? 7000 : 3500));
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
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-2.5 rounded-full bg-ink py-1.5 pl-3.5 pr-1.5 text-sm text-on-ink shadow-[0_16px_40px_-14px_rgb(22_27_34/0.55)] transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-3 starting:scale-95 starting:opacity-0"
        >
          {t.tone === "error" ? <WarningCircle aria-hidden weight="fill" className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-error)_45%,white)]" /> : <CheckCircle aria-hidden weight="fill" className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-success)_45%,white)]" />}
          <span className="min-w-0 truncate">{t.text}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
              className="shrink-0 rounded-full px-3 py-1 font-medium text-white transition hover:bg-white/15 pointer-coarse:py-2.5"
            >
              {t.action.label}
            </button>
          )}
          <button type="button" aria-label={dismissLabel} onClick={() => dismiss(t.id)} className="grid size-7 shrink-0 place-items-center rounded-full text-on-ink/70 transition hover:bg-white/15 hover:text-on-ink pointer-coarse:size-11">
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
