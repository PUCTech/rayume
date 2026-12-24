"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Switch } from "@base-ui/react/switch";
import { usePath } from "@/lib/path";
import { ArrowLeft, CaretRight, MagnifyingGlass, type Icon } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { plain } from "@/lib/utils";
import { useLang } from "../lang";
import { isSettings, settingsPages } from "../resumes/shared";
import { useMe, usePlan } from "../resumes/store";

const text = copy({
  en: {
    settings: "Settings",
    search: "Search settings",
    none: (q: string) => `Nothing in settings matches “${q}”.`,
    back: "Back",
    profile: "Personal information",
    apps: "Connected apps",
    account: "Account and data",
    plan: "Plan",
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
    plan: "Plano",
    extension: "Extensão",
    languages: "Idiomas",
    appearance: "Aparência",
  },
});

// Settings as X lays it out: a column of its pages with a search on top, and the page beside it under a bar with
// its title in the middle. On a phone it's one thing at a time: /settings is the list, a page fills the screen
// with a back arrow to it. /settings/experience is a section of its own, so it passes through bare.
export function SettingsFrame({ children }: { children: ReactNode }) {
  const current = usePath();
  const lang = useLang();
  const t = text[lang];
  const me = useMe();
  const [q, setQ] = useState("");
  const onSale = usePlan(isSettings(current)).data?.on_sale;
  if (!isSettings(current)) return children;
  const list = current === "/settings";
  const found = settingsPages.filter((p) => (p.name !== "plan" || onSale) && plain(`${t[p.name]} ${p.words}`).includes(plain(q.trim())));
  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-1rem)] lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <nav aria-label={t.settings} className={`px-5 pt-8 sm:px-8 lg:sticky lg:top-2 lg:self-start lg:px-4 lg:pb-8 lg:pt-12 ${list ? "" : "max-lg:hidden"}`}>
        <h1 className="font-heading pb-5 text-[30px] leading-tight tracking-[-0.015em] sm:text-[34px] lg:hidden">{t.settings}</h1>
        <p className="px-2.5 pb-3 text-[13px] text-ink/70 max-lg:hidden">{t.settings}</p>
        <div role="search" className="flex h-10 items-center gap-2.5 rounded-full bg-ink/[0.04] px-3.5 transition focus-within:bg-surface focus-within:shadow-card focus-within:ring-2 focus-within:ring-accent-text pointer-coarse:h-11">
          <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-ink/65" />
          <label htmlFor="settings-search" className="sr-only">{t.search}</label>
          <input
            id="settings-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/50 sm:text-[14px] [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <ul className="mt-3 flex flex-col gap-0.5 max-lg:divide-y max-lg:divide-ink/10 max-lg:rounded-2xl max-lg:bg-surface max-lg:shadow-card lg:gap-0.5">
          {found.map((p) => {
            // /settings is Personal information on a wide screen, so it stays lit there
            const here = p.href === current || current.startsWith(p.href + "/");
            const on = here || (list && p.href === settingsPages[0].href);
            return (
              <li key={p.href} className={"split" in p && !q ? "lg:mt-2 lg:border-t lg:border-ink/10 lg:pt-2.5" : ""}>
                <Link
                  href={p.href}
                  aria-current={p.href === current ? "page" : here ? "true" : undefined}
                  className={`flex h-12 items-center gap-3 px-4 text-[15px] transition duration-200 ease-out active:scale-[0.99] lg:h-9 lg:rounded-lg lg:px-2.5 lg:text-[14px] pointer-coarse:h-14 ${here ? "font-medium lg:bg-ink/[0.06]" : on ? "lg:bg-ink/[0.06] lg:font-medium" : "lg:text-ink/75 lg:hover:bg-ink/[0.04] lg:hover:text-ink"}`}
                >
                  <p.Icon aria-hidden weight={here ? "fill" : "regular"} className="size-5 shrink-0 lg:size-[18px]" />
                  <span className="shrink-0">{t[p.name]}</span>
                  {p.name === "profile" && me && <span className="ml-auto min-w-0 truncate text-[13px] font-normal text-ink/70 lg:hidden">@{me.username}</span>}
                  <CaretRight aria-hidden className={`size-4 shrink-0 text-ink/50 lg:hidden ${p.name === "profile" && me ? "" : "ml-auto"}`} />
                </Link>
              </li>
            );
          })}
        </ul>
        {!found.length && <p className="px-2.5 py-6 text-[14px] text-ink/70">{t.none(q.trim())}</p>}
      </nav>
      {/* each page eases in as you move through the list */}
      <div key={current} className={`min-w-0 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0 lg:border-l lg:border-ink/10 ${list ? "max-lg:hidden" : ""}`}>
        {children}
      </div>
    </div>
  );
}

// A settings page's title, left-aligned like every page title in the app, and its lead under it. On a phone, or on a
// page under another, a back link above it (to the list, or to `back`). The title is the page's h1.
export function SettingsHeader({ title, back, lead }: { title: string; back?: string; lead?: ReactNode }) {
  const t = text[useLang()];
  const parent = back ? settingsPages.find((p) => p.href === back) : undefined;
  return (
    <header className="px-5 pb-6 pt-6 sm:px-8 lg:px-10 lg:pt-12">
      <Link
        href={back ?? "/settings"}
        className={`-ml-2 mb-3 inline-flex h-9 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-[14px] text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] pointer-coarse:h-11 ${back ? "" : "lg:hidden"}`}
      >
        <ArrowLeft aria-hidden className="size-4" />
        {parent ? t[parent.name] : back ? t.back : t.settings}
      </Link>
      <h1 className="font-heading max-w-[22ch] text-[30px] leading-tight tracking-[-0.015em] sm:text-[34px]">{title}</h1>
      {lead && <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink/70">{lead}</p>}
    </header>
  );
}

// a settings page's body, left-aligned under its title
export const settingsMain = "max-w-3xl px-5 pb-24 sm:px-8 lg:px-10";
// rows grouped on a white card, a hairline between them
export const group = "flex flex-col divide-y divide-ink/10 rounded-2xl bg-surface shadow-card";

// A topic on a settings page (X's rows): its icon, its name, one line on what's in it, and a caret to its page
export function SettingsRow({ href, Icon, title, hint, value }: { href: string; Icon?: Icon; title: string; hint?: string; value?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-4 px-4 py-3.5 transition-colors duration-200 ease-out first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.025] [li:first-child>&]:rounded-t-2xl [li:last-child>&]:rounded-b-2xl">
        {/* the icon sits on the title's line, with or without a hint under it */}
        <span className="flex min-w-0 flex-1 items-start gap-4">
          {Icon && <Icon aria-hidden className="size-5 shrink-0 translate-y-px text-ink/75" />}
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium leading-[22px]">{title}</span>
            {hint && <span className="mt-0.5 block text-[13px] leading-snug text-ink/70">{hint}</span>}
          </span>
        </span>
        {value && <span className="text-right text-[14px] text-ink/70">{value}</span>}
        <CaretRight aria-hidden className="size-4 shrink-0 text-ink/50" />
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
    <ul aria-busy className="flex flex-col divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-4 py-4">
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
    <div className="flex min-h-16 items-center gap-3 px-4 py-3.5">
      {/* the icon sits on the title's line, with or without a hint under it */}
      <span className="flex min-w-0 flex-1 items-start gap-4">
        <Icon aria-hidden className="size-5 shrink-0 translate-y-px text-ink/75" />
        <span className="min-w-0 flex-1">
          <span id={`${id}-label`} className="block text-[15px] font-medium leading-[22px]">{title}</span>
          {hint && <span id={`${id}-hint`} className="mt-0.5 block text-[13px] leading-snug text-ink/70">{hint}</span>}
        </span>
      </span>
      <Switch.Root
        checked={on}
        onCheckedChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="relative flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 ease-out after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none"
      >
        <Switch.Thumb className="grid size-6 place-items-center rounded-full bg-white text-ink/70 shadow-card transition-transform duration-200 ease-out data-checked:translate-x-5 data-checked:text-accent-deep motion-reduce:transition-none">
          {thumb}
        </Switch.Thumb>
      </Switch.Root>
    </div>
  );
}
