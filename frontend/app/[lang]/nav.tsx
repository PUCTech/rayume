"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePath } from "@/lib/path";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { AnimatePresence, motion } from "motion/react";
import { Mark } from "./logo";
import { UserPhoto } from "./user-photo";
import { currentUser, type User } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { how: "How it works", templates: "Templates", pricing: "Pricing", resources: "Resources", resumes: "Resumes", home: "Rayume home", main: "Main", yours: (name: string) => `Your home, ${name}`, signIn: "Sign in", start: "Start free", menu: "Menu" },
  "pt-BR": { how: "Como funciona", templates: "Modelos", pricing: "Preços", resources: "Conteúdos", resumes: "Currículos", home: "Início do Rayume", main: "Principal", yours: (name: string) => `Seu início, ${name}`, signIn: "Entrar", start: "Começar", menu: "Menu" },
});

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

// The public site's nav: a floating liquid-glass pill. A lozenge rests under the current page's link and glides to the
// link you point at; the pill firms up (more paper, a touch narrower) once the page scrolls. On a phone the links open in a glass sheet that
// springs down from the pill. Signed in, your photo replaces the sign-in links and opens your resumes.
// overlay: the page draws under the pill (the landing's hero); otherwise the pill keeps its own room above the page.
// firm: the pill is more paper from the start, for a page that opens on a dark picture.
export function Nav({ overlay = false, firm = false }: { overlay?: boolean; firm?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const t = text[useLang()];
  const path = usePath();
  const links = [
    [t.how, "/#how"],
    [t.templates, "/templates"],
    [t.resources, "/resources"],
    [t.pricing, "/pricing"],
    [t.resumes, "/resumes"],
  ];
  // the link of the page you're on (a hash link is a place on the landing, never "current")
  const current = links.find(([, href]) => !href.includes("#") && (path === href || path.startsWith(`${href}/`)))?.[1] ?? null;
  const lozenge = hover ?? current;

  // shortcut: every visit asks POST /auth/refresh, a 401 when signed out; a readable "signed in" hint cookie would skip it
  useEffect(() => {
    currentUser().then(setUser, () => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // the sheet: focus moves into it, Escape hands focus back to the toggle, a tap outside closes it
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onDown = (e: PointerEvent) => !header.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <>
    <header
      ref={header}
      onBlur={(e) => !header.current?.contains(e.relatedTarget) && setOpen(false)}
      // sticky, not fixed, so a banner above it (the language suggestion) pushes it down instead of hiding under it
      className={`sticky top-3 z-50 mt-3 px-5 sm:top-4 sm:mt-4 sm:px-8 ${overlay ? "-mb-[4.25rem] sm:-mb-[4.5rem]" : "mb-6 sm:mb-10"}`}
    >
      <nav
        aria-label={t.main}
        // as wide as the page's content (--page-w, 76rem = Container's max-w-7xl less its padding; a wider page sets
        // its own), with the page's gutter, so the pill's edges line up with the content at every width
        className={`glass mx-auto flex h-14 max-w-[var(--page-w,76rem)] items-center rounded-full pl-5 pr-2 transition-[background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled || firm ? "bg-paper/80!" : "bg-paper/50!"
        }`}
      >
        <Link href="/" aria-label={t.home} className="inline-flex shrink-0 items-center gap-2 rounded-full pr-2">
          <Mark className="h-6 w-auto" />
          <span className={`${GeistSerifRegular.className} text-[22px] leading-none`}>Rayume</span>
        </Link>

        <ul className="mx-auto hidden items-center md:flex" onPointerLeave={() => setHover(null)}>
          {links.map(([label, href]) => (
            <li key={href} className="relative">
              <Link
                href={href}
                onPointerEnter={() => setHover(href)}
                onFocus={() => setHover(href)}
                onBlur={() => setHover(null)}
                aria-current={href === current ? "page" : undefined}
                className={`relative z-10 block whitespace-nowrap rounded-full px-2 py-2 text-[14px] transition-colors lg:px-4 hover:text-ink focus-visible:text-ink ${
                  href === lozenge ? "text-ink" : "text-ink/70"
                }`}
              >
                {label}
              </Link>
              {lozenge === href && (
                <motion.span
                  layoutId="nav-hover"
                  transition={spring}
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-surface/80 shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_6%,transparent),0_1px_2px_rgb(22_27_34/0.06)]"
                />
              )}
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {user ? (
            <Link href="/home" aria-label={t.yours(user.name)} className="rounded-full transition hover:opacity-85">
              <UserPhoto name={user.name} src={user.picture_url} className="size-10" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden whitespace-nowrap rounded-full px-3 py-2 text-[14px] text-ink/75 md:px-2 lg:px-4 transition hover:bg-surface/50 hover:text-ink sm:inline-block">
                {t.signIn}
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-ink px-4 text-[14px] font-medium text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] transition hover:bg-ink/85 active:scale-[0.97]"
              >
                {t.start}
              </Link>
            </>
          )}
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={t.menu}
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-full text-ink/75 transition hover:bg-surface/50 md:hidden"
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <motion.path initial={false} animate={{ d: open ? "M5 5l10 10" : "M3.5 7.5h13" }} transition={spring} />
              <motion.path initial={false} animate={{ d: open ? "M15 5L5 15" : "M3.5 12.5h13" }} transition={spring} />
            </svg>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            ref={menu}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={spring}
            className="glass absolute inset-x-5 top-full mx-auto mt-2 max-w-[var(--page-w,76rem)] origin-top sm:inset-x-8 rounded-[28px] bg-paper/80! p-2 md:hidden"
          >
            {(user ? links : [...links, [t.signIn, "/login"]]).map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={href === current ? "page" : undefined}
                className={`block rounded-full px-4 py-3 text-[16px] transition hover:bg-surface/60 hover:text-ink ${href === current ? "bg-surface/70 text-ink" : "text-ink/80"}`}
              >
                {label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    </>
  );
}
