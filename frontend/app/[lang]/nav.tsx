"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mark } from "./logo";
import { UserPhoto } from "./user-photo";
import { currentUser, type User } from "@/lib/auth";
import { copy, } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { how: "How it works", templates: "Templates", resources: "Resources", resumes: "Resumes", home: "Rayume home", main: "Main", yours: (name: string) => `Your resumes, ${name}`, signIn: "Sign in", start: "Start free", menu: "Menu" },
  "pt-BR": { how: "Como funciona", templates: "Modelos", resources: "Conteúdos", resumes: "Currículos", home: "Início do Rayume", main: "Principal", yours: (name: string) => `Seus currículos, ${name}`, signIn: "Entrar", start: "Começar", menu: "Menu" },
});

// A plain bar in the page's own tone, no glass: white on the blue field (the landing), ink on paper. Once the page
// scrolls it takes a solid, slightly see-through ground so it stays readable over what passes under it.
// Signed in, your photo takes the place of the sign-in links and opens your resumes.
export function Nav({ serif, tone = "paper" }: { serif: string; tone?: "field" | "paper" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const lang = useLang();
  const t = text[lang];
  const field = tone === "field";
  const links = [
    [t.how, "/#how"],
    [t.templates, "/templates"],
    [t.resources, "/resources"],
    [t.resumes, "/resumes"],
  ];
  const ground = field ? "bg-accent-deep/90" : "bg-paper/90";
  const quiet = field ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-ink/70 hover:bg-ink/5 hover:text-ink";
  const solid = field ? "bg-paper text-navy hover:bg-white" : "bg-accent-deep text-white hover:bg-accent-hover";

  // shortcut: every visit asks POST /auth/refresh, a 401 when signed out; a readable "signed in" hint cookie would skip it
  useEffect(() => {
    currentUser().then(setUser, () => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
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
      className={`sticky top-0 z-40 transition-colors duration-300 ${field ? "text-white focus-visible:*:outline-white" : "text-ink"} ${
        scrolled || open ? `${ground} backdrop-blur-md` : ""
      }`}
    >
      <nav aria-label={t.main} className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href={"/"} className="inline-flex items-center gap-2" aria-label={t.home}>
          <Mark className="h-6 w-auto" />
          <span className={`${serif} text-[24px] leading-none`}>Rayume</span>
        </Link>
        <div className="hidden items-center text-sm md:flex">
          {links.map(([label, href]) => (
            <Link key={label} href={href} className={`whitespace-nowrap rounded-full px-4 py-2 transition ${quiet}`}>
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1 text-sm">
          {user ? (
            <Link href="/resumes" aria-label={t.yours(user.name)} className="rounded-full transition hover:opacity-85">
              <UserPhoto name={user.name} src={user.picture_url} className="size-9" />
            </Link>
          ) : (
            <>
              <Link href={"/login"} className={`hidden whitespace-nowrap rounded-full px-4 py-2 transition sm:inline-block ${quiet}`}>
                {t.signIn}
              </Link>
              <Link href={"/signup"} className={`whitespace-nowrap rounded-full px-4 py-2 font-medium transition ${solid}`}>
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
            className={`grid size-11 place-items-center rounded-full transition md:hidden ${quiet}`}
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3.5 7.5h13M3.5 12.5h13" />}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" ref={menu} className="px-2 pb-3 text-[17px] md:hidden">
          {(user ? links : [...links, [t.signIn, "/login"]]).map(([label, href]) => (
            <Link key={label} href={href} onClick={() => setOpen(false)} className={`block rounded-full px-4 py-3 transition ${quiet}`}>
              {label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
