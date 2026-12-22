"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "../lang";
import { CaretLeft, CaretRight, X } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";

const text = copy({
  en: { close: "Close", prev: "Previous template", next: "Next template" },
  "pt-BR": { close: "Fechar", prev: "Modelo anterior", next: "Próximo modelo" },
});
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const round = "grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink disabled:pointer-events-none disabled:opacity-30 lg:size-10";

// The template opened from the grid: a panel on the right, leaving a strip of the grid to click off (a sheet
// rising from the bottom on phones).
// Closing goes back in history, so the URL returns to /templates with the grid as it was; a drawer that
// didn't push a history entry passes onClose instead.
// prev and next go through the grid's templates, by button or arrow key; one is undefined at its end of the grid.
export function Drawer({ children, onClose, prev, next }: { children: ReactNode; onClose?: () => void; prev?: () => void; next?: () => void }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const t = text[useLang()];
  const steps = !!(prev || next);

  // fade out first, then go back in history, which unmounts the drawer
  const close = () => {
    const done = onClose ?? router.back;
    if (reducedMotion()) return done();
    root.current?.setAttribute("data-closing", "");
    setTimeout(done, 200);
  };

  useEffect(() => {
    panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Esc inside the code editor stays there, so it can't throw away edits
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !typing(e.target) && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
    // close only reads refs, the router and onClose, which callers don't change while it's open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowLeft") prev?.();
      if (e.key === "ArrowRight") next?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next]);

  return (
    <div ref={root} className="group fixed inset-0 z-50">
      <div
        aria-hidden
        onClick={close}
        className="absolute inset-0 bg-ink/25 transition duration-500 ease-out group-data-closing:opacity-0 group-data-closing:duration-200 starting:opacity-0"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tpl-title"
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 top-3 overflow-y-auto overscroll-contain rounded-t-[24px] bg-paper shadow-float outline-none transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-closing:translate-y-10 group-data-closing:opacity-0 group-data-closing:duration-200 group-data-closing:ease-in starting:translate-y-16 starting:opacity-0 motion-reduce:transition-none md:inset-y-2 md:left-auto md:right-2 md:w-[min(76rem,calc(100vw-10rem))] md:rounded-[20px] md:group-data-closing:translate-x-6 md:group-data-closing:translate-y-0 md:starting:translate-x-10 md:starting:translate-y-0 lg:overflow-hidden"
      >
        {/* below lg its own row, which stays put while the panel scrolls; from lg the top of the details' column */}
        <div className="sticky top-0 z-20 flex items-center bg-surface/90 px-2 py-1.5 backdrop-blur lg:absolute lg:top-5 lg:right-6 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          {steps && (
            <>
              <button type="button" onClick={prev} disabled={!prev} aria-label={t.prev} title={t.prev} className={round}>
                <CaretLeft aria-hidden className="size-5" />
              </button>
              <button type="button" onClick={next} disabled={!next} aria-label={t.next} title={t.next} className={round}>
                <CaretRight aria-hidden className="size-5" />
              </button>
            </>
          )}
          <button type="button" onClick={close} aria-label={t.close} title={t.close} className={`${round} ml-auto lg:ml-1`}>
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
