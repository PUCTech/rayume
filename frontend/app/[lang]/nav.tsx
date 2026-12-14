"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mark } from "./logo";
import { UserPhoto } from "./user-photo";
import { currentUser, type User } from "@/lib/auth";
import { copy, localize } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { how: "How it works", templates: "Templates", resources: "Resources", resumes: "Resumes", home: "Rayume home", main: "Main", yours: (name: string) => `Your resumes, ${name}`, signIn: "Sign in", start: "Start free", menu: "Menu" },
  "pt-BR": { how: "Como funciona", templates: "Modelos", resources: "Conteúdos", resumes: "Currículos", home: "Início do Rayume", main: "Principal", yours: (name: string) => `Seus currículos, ${name}`, signIn: "Entrar", start: "Comece grátis", menu: "Menu" },
});

const ease = "duration-300 ease-out";

// Floating glass nav. A sustained scroll down shrinks it to the mark, the links and "Start free";
// a deliberate scroll back up (or reaching the top) brings back the wordmark and "Sign in".
// Signed in, your photo takes the place of both and opens your resumes.
export function Nav({ serif }: { serif: string }) {
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const lang = useLang();
  const t = text[lang];
  const links = [
    [t.how, localize(lang, "/#how")],
    [t.templates, localize(lang, "/templates")],
    [t.resources, localize(lang, "/resources")],
    [t.resumes, "/resumes"],
  ];

  // shortcut: every visit asks POST /auth/refresh, a 401 when signed out; a readable "signed in" hint cookie would skip it
  useEffect(() => {
    currentUser().then(setUser, () => {});
  }, []);

  useEffect(() => {
    let compacted = false;
    let anchor = window.scrollY; // where the current scroll direction started
    let last = anchor;
    const onScroll = () => {
      const y = window.scrollY;
      if (y === last) return;
      if ((y > last) !== (last > anchor)) anchor = last; // direction flipped
      last = y;
      // hysteresis: small flicks either way don't toggle it
      if (!compacted && y > 160 && y - anchor > 32) compacted = true;
      else if (compacted && (y < 80 || anchor - y > 120)) compacted = false;
      setCompact(compacted);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu: focus moves into it on open; Escape hands focus back to the toggle; a tap outside closes it.
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <header
      ref={header}
      // tabbing out of the menu closes it, so it never hangs open behind the page
      onBlur={(e) => !header.current?.contains(e.relatedTarget) && setOpen(false)}
      className="sticky top-3 z-40 px-4"
    >
      <nav
        aria-label={t.main}
        className={`glass glass-prism mx-auto flex items-center justify-between rounded-full py-2 pr-2 transition-[max-width,padding,background-color] ${ease} ${
          compact ? "max-w-48 bg-paper/75! pl-4 md:max-w-[40rem]" : "max-w-6xl pl-5"
        }`}
      >
        <Link href={localize(lang, "/")} className="inline-flex items-center" aria-label={t.home}>
          <Mark className="h-6 w-auto" />
          <span
            className={`${serif} overflow-hidden whitespace-nowrap text-[22px] leading-none transition-all ${ease} ${
              compact ? "ml-0 max-w-0 opacity-0" : "ml-2 max-w-28 opacity-100"
            }`}
          >
            Rayume
          </span>
        </Link>
        <div className="hidden items-center text-sm md:flex">
          {links.map(([label, href]) => (
            <Link key={label} href={href} className="whitespace-nowrap rounded-full px-4 py-2 text-ink/70 transition hover:bg-surface/50 hover:text-ink">
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center text-sm">
          {user ? (
            <Link href="/resumes" aria-label={t.yours(user.name)} className="rounded-full transition hover:opacity-85">
              <UserPhoto name={user.name} src={user.picture_url} className="size-9" />
            </Link>
          ) : (
            <>
              <Link
                href={localize(lang, "/login")}
                tabIndex={compact ? -1 : undefined}
                className={`hidden overflow-hidden whitespace-nowrap rounded-full py-2 transition-all hover:bg-surface/50 sm:inline-block ${ease} ${
                  compact ? "max-w-0 px-0 opacity-0" : "mr-1 max-w-24 px-4 opacity-100"
                }`}
              >
                {t.signIn}
              </Link>
              <Link href={localize(lang, "/signup")} className="whitespace-nowrap rounded-full bg-ink px-4 py-2 font-medium text-on-ink transition hover:bg-ink/85">
                {t.start}
              </Link>
            </>
          )}
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={t.menu}
            onClick={() => setOpen((o) => !o)}
            className="ml-1 grid size-9 place-items-center rounded-full transition hover:bg-surface/50 md:hidden"
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3.5 7.5h13M3.5 12.5h13" />}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" ref={menu} className="glass glass-prism absolute inset-x-4 top-full mt-2 rounded-[28px] bg-paper/90! p-2 text-[15px] md:hidden">
          {(user ? links : [...links, [t.signIn, localize(lang, "/login")]]).map(([label, href]) => (
            <Link key={label} href={href} onClick={() => setOpen(false)} className="block rounded-full px-4 py-3 text-ink/80 transition hover:bg-surface/50 hover:text-ink">
              {label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
