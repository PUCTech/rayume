"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Switch } from "@base-ui/react/switch";
import { usePathname } from "next/navigation";
import { ArrowLeft, CaretRight, MagnifyingGlass, type Icon } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { isSettings, serif, settingsPages } from "../resumes/shared";
import { useMe } from "../resumes/store";

const text = copy({
  en: {
    settings: "Settings",
    search: "Search settings",
    none: (q: string) => `Nothing in settings matches “${q}”.`,
    back: "Back",
    profile: "Personal information",
    apps: "Connected apps",
    account: "Account and data",
    extension: "Extension",
    languages: "Languages",
    appearance: "Appearance",
  },
  "pt-BR": {
    settings: "Configurações",
    search: "Buscar nas configurações",
    none: (q: string) => `Nada nas configurações tem “${q}”.`,
    back: "Voltar",
    profile: "Dados pessoais",
    apps: "Apps conectados",
    account: "Conta e dados",
    extension: "Extensão",
    languages: "Idiomas",
    appearance: "Aparência",
  },
});

// accents and case don't matter: "exibicao" finds Exibição
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Settings as X lays it out: a column of its pages with a search on top, and the page beside it under a bar with
// its title in the middle. On a phone it's one thing at a time: /settings is the list, a page fills the screen
// with a back arrow to it. /settings/experience is a section of its own, so it passes through bare.
export function SettingsFrame({ children }: { children: ReactNode }) {
  const current = usePathname();
  const lang = useLang();
  const t = text[lang];
  const me = useMe();
  const [q, setQ] = useState("");
  if (!isSettings(current)) return children;
  const list = current === "/settings";
  const found = settingsPages.filter((p) => fold(`${t[p.name]} ${p.words}`).includes(fold(q.trim())));
  return (
    <div className="mx-auto max-w-6xl lg:grid lg:min-h-[calc(100dvh-1rem)] lg:grid-cols-[21rem_minmax(0,1fr)]">
      <nav aria-label={t.settings} className={`px-3 pt-4 lg:sticky lg:top-2 lg:self-start lg:px-5 lg:pb-8 ${list ? "" : "max-lg:hidden"}`}>
        <h1 className={`${serif} px-3 pb-3 text-[2rem] leading-none tracking-[-0.02em] lg:hidden`}>{t.settings}</h1>
        <div role="search" className="flex h-11 items-center gap-2.5 rounded-full bg-ink/[0.05] px-4 ring-ink/10 transition focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent-text">
          <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-ink/65" />
          <label htmlFor="settings-search" className="sr-only">{t.search}</label>
          <input
            id="settings-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/50 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <ul className="mt-4 flex flex-col gap-0.5">
          {found.map((p) => {
            // /settings is Personal information on a wide screen, so it stays lit there
            const here = p.href === current || current.startsWith(p.href + "/");
            const on = here || (list && p.href === settingsPages[0].href);
            return (
              <li key={p.href} className={"split" in p && !q ? "mt-2 border-t border-ink/10 pt-2.5" : ""}>
                <Link
                  href={p.href}
                  aria-current={p.href === current ? "page" : here ? "true" : undefined}
                  className={`flex h-12 items-center gap-4 rounded-full px-4 text-[15px] transition duration-200 ease-out active:scale-[0.99] pointer-coarse:h-14 ${here ? "bg-ink/[0.07] font-medium" : on ? "lg:bg-ink/[0.07] lg:font-medium" : "hover:bg-ink/[0.05]"}`}
                >
                  <p.Icon aria-hidden weight={here ? "fill" : "regular"} className="size-[22px] shrink-0" />
                  <span className="shrink-0">{t[p.name]}</span>
                  {p.name === "profile" && me && <span className="ml-auto min-w-0 truncate text-sm font-normal text-ink/65">@{me.username}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        {!found.length && <p className="px-4 py-6 text-sm text-ink/65">{t.none(q.trim())}</p>}
      </nav>
      {/* each page eases in as you move through the list */}
      <div key={current} className={`min-w-0 transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 lg:border-l lg:border-ink/10 ${list ? "max-lg:hidden" : ""}`}>
        {children}
      </div>
    </div>
  );
}

// A settings page's bar: its title in the middle and, on a phone or a page under another, a back arrow on the left
// (to the list, or to `back`). The title is the page's h1.
export function SettingsHeader({ title, back }: { title: string; back?: string }) {
  const t = text[useLang()];
  return (
    <header className="sticky top-14 z-20 grid h-14 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center bg-surface/90 px-2 backdrop-blur-md sm:px-4 lg:top-0 lg:rounded-tr-[22px]">
      <Link
        href={back ?? "/settings"}
        aria-label={t.back}
        className={`grid size-11 place-items-center rounded-full text-ink transition hover:bg-ink/[0.06] active:scale-95 ${back ? "" : "lg:invisible"}`}
      >
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <h1 className={`${serif} truncate text-center text-[1.375rem] leading-none tracking-[-0.01em]`}>{title}</h1>
    </header>
  );
}

// A topic on a settings page (X's rows): its icon, its name, one line on what's in it, and a caret to its page
export function SettingsRow({ href, Icon, title, hint, value }: { href: string; Icon?: Icon; title: string; hint?: string; value?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-4 rounded-2xl px-3 py-3 transition duration-200 ease-out hover:bg-ink/[0.05] active:scale-[0.99]">
        {/* the icon sits on the title's line, with or without a hint under it */}
        <span className="flex min-w-0 flex-1 items-start gap-4">
          {Icon && <Icon aria-hidden className="size-[22px] shrink-0 text-ink/80" />}
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium leading-[22px]">{title}</span>
            {hint && <span className="block text-[13px] leading-snug text-ink/65">{hint}</span>}
          </span>
        </span>
        {value && <span className="text-[15px] text-ink/65">{value}</span>}
        <CaretRight aria-hidden className="size-4 shrink-0 text-ink/65" />
      </Link>
    </li>
  );
}

// a settings page's radio (Display language): a ring that thickens into the accent when picked
export const radio =
  "size-5 shrink-0 cursor-[inherit] appearance-none rounded-full border-2 border-ink/35 transition-[border] duration-200 ease-out checked:border-[6px] checked:border-accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text motion-reduce:transition-none";

// the rows while the account loads
export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <ul aria-busy className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-3 py-4">
          <span className="size-[22px] shrink-0 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
          <span className="grid flex-1 gap-2">
            <span className="h-3.5 w-40 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
            <span className="h-3 w-64 max-w-full animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
          </span>
        </li>
      ))}
    </ul>
  );
}

// a setting's row, laid out as SettingsRow (icon, name, a line on it) with a regular-sized switch in place of the
// caret: 44px to tap, the track its usual size
export function SwitchRow({ id, Icon, title, hint, on, onChange, thumb }: { id: string; Icon: Icon; title: string; hint?: string; on: boolean; onChange: (on: boolean) => void; thumb?: ReactNode }) {
  return (
    <div className="flex min-h-16 items-center gap-3 px-3 py-3">
      {/* the icon sits on the title's line, with or without a hint under it */}
      <span className="flex min-w-0 flex-1 items-start gap-4">
        <Icon aria-hidden className="size-[22px] shrink-0 text-ink/80" />
        <span className="min-w-0 flex-1">
          <span id={`${id}-label`} className="block text-[15px] font-medium leading-[22px]">{title}</span>
          {hint && <span id={`${id}-hint`} className="block text-[13px] leading-snug text-ink/65">{hint}</span>}
        </span>
      </span>
      <Switch.Root
        checked={on}
        onCheckedChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="relative flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 ease-out after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none"
      >
        <Switch.Thumb className="grid size-6 place-items-center rounded-full bg-white text-ink/70 shadow-[0_2px_6px_-1px_rgb(22_27_34/0.35)] transition-transform duration-200 ease-out data-checked:translate-x-5 data-checked:text-accent-deep motion-reduce:transition-none">
          {thumb}
        </Switch.Thumb>
      </Switch.Root>
    </div>
  );
}
