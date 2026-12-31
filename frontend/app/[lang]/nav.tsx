"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePath } from "@/lib/path";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { AnimatePresence, motion } from "motion/react";
import { Mark } from "./logo";
import { UserPhoto } from "./user-photo";
import { currentUser, knownUser, type User } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { SkipLink } from "./skip";
import { useLang } from "./lang";

const text = copy({
  en: { how: "How it works", templates: "Templates", pricing: "Pricing", resources: "Resources", resumes: "Resumes", home: "Rayume home", main: "Main", yours: (name?: string) => (name ? `Your home, ${name}` : "Your home"), signIn: "Sign in", start: "Start free", menu: "Menu" },
  "pt-BR": { how: "Como funciona", templates: "Modelos", pricing: "Preços", resources: "Conteúdos", resumes: "Currículos", home: "Início do Rayume", main: "Principal", yours: (name?: string) => (name ? `Seu início, ${name}` : "Seu início"), signIn: "Entrar", start: "Começar", menu: "Menu" },
});

let asked = false;

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

// The public site's nav: a flat bar as wide as the content, with a hairline once the page scrolls. A lozenge rests under
// the current page's link and glides to the link you point at. On a phone the links open in a sheet under the bar. Signed
// in, your photo (a blank disc until the session is confirmed) replaces the sign-in links and opens your home.
// overlay: the page draws under the bar (pricing); otherwise the bar keeps its own room above the page.
export function Nav({ overlay = false }: { overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [user, setUser] = useState(knownUser);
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

  // shortcut: every load of the site asks POST /auth/refresh once, a 401 when signed out
  useEffect(() => {
    if (asked && !("signedIn" in document.documentElement.dataset)) return;
    asked = true;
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
      // focus moving on closes the menu; focus going nowhere doesn't: Safari never focuses a tapped link or button, and
      // closing then would take the menu away before the tap counts
      onBlur={(e) => e.relatedTarget && !header.current?.contains(e.relatedTarget) && setOpen(false)}
      // opaque on phones, from the top of the page (a flick outruns the fade): Safari paints the status bar in the
      // header's colour, and a see-through one doesn't match it. phone-bar (globals.css) turns it dark when the phone is
      // sticky, not fixed, so a banner above it (the language suggestion) pushes it down instead of hiding under it
      className={`phone-bar site-bar sticky top-0 z-50 border-b px-5 transition-colors duration-300 sm:px-8 ${scrolled || open ? "border-ink/10 bg-paper sm:bg-paper/90 sm:backdrop-blur-md" : "border-transparent bg-paper sm:bg-paper/0"} ${overlay ? "-mb-16" : "mb-4 sm:mb-8"}`}
    >
      <SkipLink />
      <nav
        aria-label={t.main}
        className="mx-auto flex h-16 max-w-[var(--page-w,76rem)] items-center"
      >
        <Link href="/" aria-label={t.home} className="inline-flex shrink-0 items-center gap-2 rounded-full pr-2">
          <Mark className="h-6 w-auto" />
          <span className={`${GeistSerifRegular.className} text-[22px] leading-none`}>Rayume</span>
        </Link>

        <ul className="mx-auto hidden items-center md:flex" onPointerLeave={() => setHover(null)}>
          {links.map(([label, href]) => (
            <li key={href} className={href === "/resumes" ? "relative hidden in-data-signed-in:block" : "relative"}>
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
                  className="absolute inset-0 rounded-full bg-ink/[0.05]"
                />
              )}
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/home" aria-label={t.yours(user?.name)} className={`rounded-full transition hover:opacity-85 ${user ? "" : "hidden in-data-signed-in:block"}`}>
            {user ? <UserPhoto name={user.name} src={user.picture_url} className="size-10" /> : <span className="block size-10 rounded-full bg-ink/10" />}
          </Link>
          {!user && (
            <div className="contents in-data-signed-in:hidden">
              <Link href="/login" className="hidden whitespace-nowrap rounded-full px-3 py-2 text-[14px] text-ink/75 md:px-2 lg:px-4 transition hover:bg-surface/50 hover:text-ink sm:inline-block">
                {t.signIn}
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-ink px-4 text-[14px] font-medium text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] transition hover:bg-ink/85 active:scale-[0.97]"
              >
                {t.start}
              </Link>
            </div>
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
            className="absolute inset-x-5 top-full mx-auto mt-2 max-w-[var(--page-w,76rem)] origin-top rounded-2xl bg-surface p-2 shadow-float sm:inset-x-8 md:hidden"
          >
            {(user ? links : [...links, [t.signIn, "/login"]]).map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={href === current ? "page" : undefined}
                className={`rounded-full px-4 py-3 text-[16px] transition hover:bg-surface/60 hover:text-ink ${href === "/login" ? "block in-data-signed-in:hidden" : href === "/resumes" ? "hidden in-data-signed-in:block" : "block"} ${href === current ? "bg-surface/70 text-ink" : "text-ink/80"}`}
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
