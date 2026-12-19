"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "../lang";
import { reducedMotion } from "@/lib/motion";

// The template opened from the grid: a panel on the right, leaving a strip of the grid to click off (a sheet
// rising from the bottom on phones).
// Closing goes back in history, so the URL returns to /templates with the grid as it was; a drawer that
// didn't push a history entry passes onClose instead.
export function Drawer({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeLabel = useLang() === "en" ? "Close" : "Fechar";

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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !(e.target instanceof HTMLTextAreaElement) && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
    // close only reads refs, the router and onClose, which callers don't change while it's open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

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
        <button
          type="button"
          onClick={close}
          aria-label={closeLabel}
          // below lg the viewer's controls fill the top-right, so the close button gets its own row and stays put while the panel scrolls
          className="sticky top-3 z-20 mr-3 mt-3 ml-auto grid size-11 place-items-center rounded-full bg-paper/80 text-ink/65 backdrop-blur transition hover:bg-ink/5 hover:text-ink lg:absolute lg:right-4 lg:top-4 lg:m-0 lg:size-10 lg:bg-transparent lg:backdrop-blur-none"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
        </button>
        {children}
      </div>
    </div>
  );
}
