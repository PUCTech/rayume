"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { ArrowSquareOut, Briefcase, CaretUpDown, DotsThree, FileText, Gear, Keyboard, Lifebuoy, MagnifyingGlass, MenuIcon, Plugs, Plus, PuzzlePiece, Question, SignOut, Stack, User, UserGear } from "@/components/icons";
import { CommandMenu, openCommand } from "../command";
import { Toaster } from "../toast";
import { Mark } from "../logo";
import type { Posting } from "../app/data";
import { useExperiences, useJobs, useMe, useResumes } from "./store";
import { UserPhoto } from "../user-photo";
import { logout } from "@/lib/auth";
import { copy, intl, localize, pageLang } from "@/lib/i18n";
import { useLang } from "../lang";
import { LangSwitch } from "../lang-switch";

const text = copy({
  en: {
    resumes: "Resumes",
    jobs: "Jobs",
    experience: "Experience",
    profile: "Personal information",
    apps: "Connected apps",
    account: "Account and data",
    yourAccount: (name: string) => `Your account, ${name}`,
    signOut: "Sign out",
    help: "Help",
    shortcuts: "Keyboard shortcuts",
    extension: "Get the browser extension",
    contact: "Contact us",
    legal: "Terms and privacy",
    keys: [
      ["⌘ K", "Search and jump anywhere"],
      ["⌘ J", "Ask Rayume about the line you're on (editor)"],
      ["⌘ Z  ·  ⇧ ⌘ Z", "Undo and redo (editor)"],
      ["⌥ ↑  ·  ⌥ ↓", "Move a bullet up or down (editor)"],
      ["Esc", "Close a menu or dialog"],
    ] as [string, string][],
    done: "Done",
    search: "Search",
    newResume: "New resume",
    app: "App",
    settings: "Settings",
    saveJobs: "Save jobs from LinkedIn",
    saveJobsBody: "The browser extension saves a posting and tailors a resume in one click.",
    home: "Rayume home",
    openMenu: "Open menu",
    menu: "Menu",
  },
  "pt-BR": {
    resumes: "Currículos",
    jobs: "Vagas",
    experience: "Experiência",
    profile: "Dados pessoais",
    apps: "Apps conectados",
    account: "Conta e dados",
    yourAccount: (name: string) => `Sua conta, ${name}`,
    signOut: "Sair",
    help: "Ajuda",
    shortcuts: "Atalhos de teclado",
    extension: "Baixar a extensão do navegador",
    contact: "Fale com a gente",
    legal: "Termos e privacidade",
    keys: [
      ["⌘ K", "Buscar e ir para qualquer lugar"],
      ["⌘ J", "Perguntar ao Rayume sobre a linha em que você está (editor)"],
      ["⌘ Z  ·  ⇧ ⌘ Z", "Desfazer e refazer (editor)"],
      ["⌥ ↑  ·  ⌥ ↓", "Mover um tópico para cima ou para baixo (editor)"],
      ["Esc", "Fechar um menu ou janela"],
    ],
    done: "Pronto",
    search: "Buscar",
    newResume: "Novo currículo",
    app: "App",
    settings: "Configurações",
    saveJobs: "Salve vagas do LinkedIn",
    saveJobsBody: "A extensão do navegador salva uma vaga e adapta um currículo com um clique.",
    home: "Início do Rayume",
    openMenu: "Abrir menu",
    menu: "Menu",
  },
});

// What the signed-in pages share: the app shell and page header, the class strings, a company's logo, the dates, the menus,
// and starting a resume from the master.

export const serif = GeistSerifRegular.className;
// in the page's language: the signed-in pages only draw in the browser (behind Gate), where <html lang> is set
const formats = (year: boolean) => new Intl.DateTimeFormat(intl[pageLang()], { month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
// the day something happened, as YYYY-MM-DD in the person's own time zone: a day is kept as it is, a full
// time (2026-11-17T00:30Z) becomes the day it was where they are
export const localDay = (iso: string) => (iso.length === 10 ? iso : new Date(iso).toLocaleDateString("en-CA"));
// "Nov 12" this year, "Nov 12, 2025" another
export const day = (iso: string) => {
  const d = localDay(iso);
  return formats(d.slice(0, 4) !== String(new Date().getFullYear())).format(new Date(d));
};

export const primary =
  "inline-flex items-center gap-1.5 rounded-full bg-accent-deep px-4 py-2 text-sm font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97]";
export const item = "block w-full rounded-lg px-3 py-2 text-left text-sm text-ink/80 transition hover:bg-ink/5 hover:text-ink";
// a card's menu, under its ••• button
export const menuPanel =
  "absolute right-0 top-full z-20 mt-1 w-44 rounded-xl bg-surface p-1 shadow-[0_12px_32px_-12px_rgb(22_27_34/0.35)] ring-1 ring-ink/10 transition duration-200 ease-out starting:-translate-y-1 starting:opacity-0";
export const tabTrack = "flex rounded-full bg-ink/5 p-1";
export const tabButton = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm transition pointer-coarse:py-2.5 ${on ? "bg-surface font-medium text-ink shadow-sm" : "text-ink/60 hover:text-ink"}`;

export function More({ label, open, onClick }: { label: string; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      onClick={onClick}
      className="-mr-1 grid size-8 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11"
    >
      <DotsThree aria-hidden weight="bold" className="size-4" />
    </button>
  );
}

export { Logo } from "./company";

// Which menu or popover is open (one at a time, by name). It closes on Escape or a click anywhere outside
// its [data-menu] box; Escape hands focus back to the box's first button, the one that opened it.
export function useMenu() {
  const [menu, setMenu] = useState<string | null>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        document.activeElement?.closest("[data-menu]")?.querySelector("button")?.focus();
        setMenu(null);
      } else if (!(e.target as Element).closest("[data-menu]")) setMenu(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);
  return [menu, setMenu] as const;
}

// A new resume written from your experience, tailored to a job when one is given (/resumes/new, which calls
// POST /resumes and opens the editor on what it returns).
export function useTailor() {
  const router = useRouter();
  return (job?: Posting) => router.push(job ? `/resumes/new?job=${encodeURIComponent(job.id)}` : "/resumes/new");
}

// the app's sections, with what each count says (left out until it's known)
const sections = [
  { href: "/resumes", name: "resumes", Icon: FileText },
  { href: "/jobs", name: "jobs", Icon: Briefcase },
  { href: "/settings/experience", name: "experience", Icon: Stack },
] as const;
// Settings' pages: one Settings item in the sidebar, then these in the rail beside the page (SettingsFrame).
// A new settings page is one row here.
export const settingsPages = [
  { href: "/settings/profile", name: "profile", Icon: User },
  { href: "/settings/apps", name: "apps", Icon: Plugs },
  { href: "/settings/account", name: "account", Icon: UserGear },
] as const;
const menuItem = "flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink/80 outline-none select-none data-highlighted:bg-ink/5 data-highlighted:text-ink pointer-coarse:py-3";
const menuPopup =
  "w-60 origin-(--transform-origin) rounded-2xl bg-surface p-1.5 shadow-[0_16px_40px_-14px_rgb(22_27_34/0.4)] ring-1 ring-ink/10 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";
// the current page is the accent pill (its icon filled); the rest ease to a light wash on hover
const navItem = (on: boolean) =>
  `group flex h-9 items-center gap-2.5 rounded-xl px-3 text-sm transition duration-200 ease-out pointer-coarse:h-11 ${on ? "bg-accent-deep font-medium text-white shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--color-accent)_80%,transparent)]" : "text-ink/70 hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98]"}`;
// the built zip itself: the release page also lists GitHub's "Source code" zips, which people grab by mistake
const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";

// You, at the top of the sidebar (as a workspace switcher sits in Linear or Notion): your photo, name and email,
// opening your settings, help and signing out. The account is GET /me's.
function Account() {
  const me = useMe();
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={t.yourAccount(me?.name ?? "")}
        className="flex w-full items-center gap-2.5 rounded-xl p-1.5 pr-2 text-left transition hover:bg-ink/[0.05] data-popup-open:bg-ink/[0.05] pointer-coarse:py-2"
      >
        {me ? <UserPhoto name={me.name} src={me.picture_url} className="size-8" /> : <span className="size-8 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{me?.name ?? " "}</span>
          <span className="block truncate text-xs text-ink/55">{me?.email ?? " "}</span>
        </span>
        <CaretUpDown aria-hidden className="size-4 shrink-0 text-ink/45" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="start" sideOffset={6} className="z-60 outline-none">
          <Menu.Popup className={menuPopup}>
            <Menu.Item render={<Link href="/settings/profile" />} className={menuItem}>
              <User aria-hidden className="size-4 text-ink/50" />
              {t.profile}
            </Menu.Item>
            <Menu.Item render={<Link href="/settings/account" />} className={menuItem}>
              <UserGear aria-hidden className="size-4 text-ink/50" />
              {t.account}
            </Menu.Item>
            <div className="my-1 h-px bg-ink/10" />
            <Menu.Item onClick={() => logout().then(() => router.push(localize(lang, "/login")))} className={menuItem}>
              <SignOut aria-hidden className="size-4 text-ink/50" />
              {t.signOut}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

// Help at the foot of the sidebar: the keyboard shortcuts, the extension, contact and the legal pages
function Help({ onShortcuts }: { onShortcuts: () => void }) {
  const lang = useLang();
  const t = text[lang];
  return (
    <Menu.Root>
      <Menu.Trigger className={`${navItem(false)} w-full data-popup-open:bg-ink/[0.05]`}>
        <Question aria-hidden className="size-[18px] shrink-0" />
        {t.help}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={6} className="z-60 outline-none">
          <Menu.Popup className={menuPopup}>
            <Menu.Item onClick={onShortcuts} className={menuItem}>
              <Keyboard aria-hidden className="size-4 text-ink/50" />
              {t.shortcuts}
            </Menu.Item>
            <Menu.Item render={<a href={extensionUrl} target="_blank" rel="noreferrer noopener" />} className={menuItem}>
              <PuzzlePiece aria-hidden className="size-4 text-ink/50" />
              {t.extension}
              <ArrowSquareOut aria-hidden className="ml-auto size-3.5 text-ink/40" />
            </Menu.Item>
            <Menu.Item render={<Link href={localize(lang, "/contact")} />} className={menuItem}>
              <Lifebuoy aria-hidden className="size-4 text-ink/50" />
              {t.contact}
            </Menu.Item>
            <Menu.Item render={<Link href={localize(lang, "/legal")} />} className={menuItem}>
              <FileText aria-hidden className="size-4 text-ink/50" />
              {t.legal}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Shortcuts({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = text[useLang()];
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[70] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[22px] bg-surface p-6 shadow-[0_32px_80px_-24px_rgb(22_27_34/0.5)] ring-1 ring-ink/10 outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <Dialog.Title className={`${serif} text-2xl`}>{t.shortcuts}</Dialog.Title>
          <dl className="mt-4 divide-y divide-ink/10">
            {t.keys.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <dt className="text-ink/75">{v}</dt>
                <dd>
                  <kbd className="whitespace-nowrap rounded-md bg-ink/[0.06] px-2 py-1 font-sans text-[12px] text-ink/75">{k}</kbd>
                </dd>
              </div>
            ))}
          </dl>
          <Dialog.Close className="mt-5 rounded-full px-4 py-2 text-sm font-medium text-ink/70 ring-1 ring-ink/15 transition hover:bg-ink/5 pointer-coarse:min-h-11">{t.done}</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// a count beside a section, once it's known
function Count({ n, on }: { n?: number; on: boolean }) {
  if (n === undefined || n === 0) return null;
  return <span className={`ml-auto rounded-full px-1.5 text-[11px] tabular-nums leading-5 ${on ? "bg-white/20 text-white" : "text-ink/45"}`}>{n}</span>;
}

// Account, search, New resume, the sections with their counts, the settings, then the extension and help.
// onNavigate closes the phone sheet.
function Sidebar({ current, onNavigate, onShortcuts }: { current: string; onNavigate?: () => void; onShortcuts: () => void }) {
  const resumes = useResumes();
  const jobs = useJobs();
  const experiences = useExperiences();
  const t = text[useLang()];
  const counts: Record<string, number | undefined> = {
    "/resumes": resumes?.length,
    // jobs still to apply to
    "/jobs": jobs?.filter((j) => !j.applied).length,
    "/settings/experience": experiences?.length,
  };
  // on: the item is lit (Settings stays lit on each of its pages)
  const link = ({ href, name, Icon }: { href: string; name: keyof typeof t; Icon: typeof FileText }, on = href === current) => (
    <li key={href}>
      <Link href={href} onClick={onNavigate} aria-current={href === current ? "page" : on ? "true" : undefined} className={navItem(on)}>
        <Icon aria-hidden weight={on ? "fill" : "regular"} className="size-[18px] shrink-0" />
        <span className="truncate">{t[name] as string}</span>
        <Count n={counts[href]} on={on} />
      </Link>
    </li>
  );
  return (
    <div className="flex h-full flex-col px-3 py-3">
      <Account />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => (onNavigate?.(), openCommand())}
          className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl bg-surface px-3 text-sm text-ink/55 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/20 pointer-coarse:h-11"
        >
          <MagnifyingGlass aria-hidden className="size-4 shrink-0" />
          <span className="flex-1 text-left">{t.search}</span>
          <kbd className="rounded-md bg-ink/[0.06] px-1.5 font-sans text-[11px] leading-5 text-ink/50 max-lg:hidden">⌘K</kbd>
        </button>
        <Link href="/resumes/new" onClick={onNavigate} aria-label={t.newResume} title={t.newResume} className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-deep text-white shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--color-accent)_80%,transparent)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-95 pointer-coarse:size-11">
          <Plus aria-hidden weight="bold" className="size-4" />
        </Link>
      </div>
      <nav aria-label={t.app} className="mt-5 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
        <ul className="flex flex-col gap-0.5">{sections.map((s) => link(s))}</ul>
        <ul className="flex flex-col gap-0.5">{link({ href: settingsPages[0].href, name: "settings", Icon: Gear }, isSettings(current))}</ul>
      </nav>
      <div className="mt-3 flex flex-col gap-2">
        <a
          href={extensionUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="group rounded-2xl bg-[color-mix(in_oklab,var(--color-accent)_9%,var(--color-surface))] p-3 ring-1 ring-accent/15 transition hover:ring-accent/30"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-accent-text">
            <PuzzlePiece aria-hidden weight="duotone" className="size-[18px]" />
            {t.saveJobs}
          </span>
          <span className="mt-1 block text-xs leading-snug text-ink/60">{t.saveJobsBody}</span>
        </a>
        <Help onShortcuts={onShortcuts} />
        <LangSwitch className="px-1 text-xs text-ink/55" />
      </div>
    </div>
  );
}

const shellRoutes: string[] = [...sections, ...settingsPages].map((s) => s.href);
const isSettings = (path: string) => settingsPages.some((p) => p.href === path);

// Settings as one page: a rail of its pages beside the content (a row of pills above it on a phone), the frame
// GitHub and Linear use for settings. /settings/experience is a section of its own, so it passes through bare.
export function SettingsFrame({ children }: { children: ReactNode }) {
  const current = usePathname();
  const t = text[useLang()];
  if (!isSettings(current)) return children;
  return (
    <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <nav aria-label={t.settings} className="px-4 pt-6 sm:px-6 lg:sticky lg:top-2 lg:self-start lg:pr-0 lg:pt-9">
        <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wide text-ink/45 max-lg:sr-only">{t.settings}</p>
        <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0.5">
          {settingsPages.map(({ href, name, Icon }) => {
            const on = href === current;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-2.5 text-sm transition duration-200 ease-out active:scale-[0.98] max-lg:h-11 max-lg:rounded-full max-lg:px-4 max-lg:ring-1 lg:h-9 lg:rounded-xl lg:px-3 ${on ? "bg-ink/[0.07] font-medium text-ink max-lg:ring-ink/15" : "text-ink/65 hover:bg-ink/[0.04] hover:text-ink max-lg:ring-ink/10"}`}
                >
                  <Icon aria-hidden weight={on ? "fill" : "regular"} className="size-[18px] shrink-0" />
                  {t[name]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* each page eases in as you move through the rail */}
      <div key={current} className="min-w-0 transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0">
        {children}
      </div>
    </div>
  );
}

// The signed-in app's frame: a sidebar from lg and the page on a raised panel beside it (the frame Linear, Vercel
// and Notion use); on a phone, a slim bar with search and a menu that opens the same sidebar as a sheet. It also
// mounts what every signed-in page shares: the command menu (⌘K), the toasts and the shortcuts dialog.
export function AppShell({ children }: { children: ReactNode }) {
  const current = usePathname();
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState(false);
  const lang = useLang();
  const t = text[lang];
  const shell = shellRoutes.includes(current);
  return (
    <div className={`min-h-dvh bg-paper font-sans text-ink antialiased ${shell ? "lg:pl-64" : ""}`}>
      {shell && (
        <>
          <aside className="fixed inset-y-0 left-0 w-64 max-lg:hidden">
            <Sidebar current={current} onShortcuts={() => setKeys(true)} />
          </aside>
          <div className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-ink/10 bg-paper/90 pl-4 pr-2 backdrop-blur-md lg:hidden">
            <Link href={localize(lang, "/")} className="mr-auto inline-flex items-center gap-2" aria-label={t.home}>
              <Mark className="h-6 w-auto" />
              <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
            </Link>
            <button type="button" onClick={openCommand} aria-label={t.search} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
              <MagnifyingGlass aria-hidden className="size-5" />
            </button>
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger aria-label={t.openMenu} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                <MenuIcon aria-hidden className="size-5" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
                <Dialog.Popup className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-paper shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)] outline-none transition-transform duration-200 ease-out data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full motion-reduce:transition-none">
                  <Dialog.Title className="sr-only">{t.menu}</Dialog.Title>
                  <Sidebar current={current} onNavigate={() => setOpen(false)} onShortcuts={() => (setOpen(false), setKeys(true))} />
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </>
      )}
      {shell ? (
        // the page on its panel; on a phone the panel is the screen
        <div className="lg:py-2 lg:pr-2">
          <div className="min-h-[calc(100dvh-3.5rem)] bg-surface pb-px lg:min-h-[calc(100dvh-1rem)] lg:rounded-[22px] lg:shadow-[0_1px_2px_rgb(22_27_34/0.05),0_24px_60px_-36px_rgb(22_27_34/0.3)] lg:ring-1 lg:ring-ink/[0.07]">{children}</div>
        </div>
      ) : (
        children
      )}
      <CommandMenu />
      <Toaster />
      <Shortcuts open={keys} onOpenChange={setKeys} />
    </div>
  );
}

// A shell page's header row: its title on the left, its search and main action on the right. On a phone the
// search drops to its own full-width row under the title.
export function PageHeader({ title, label, query, onQuery, className = "max-w-7xl", children }: { title: string; label?: string; query?: string; onQuery?: (q: string) => void; className?: string; children?: ReactNode }) {
  return (
    <header className={`mx-auto flex flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-8 sm:px-6 ${className}`}>
      <h1 className={`${serif} mr-auto text-[2rem] leading-none tracking-[-0.02em]`}>{title}</h1>
      {onQuery && (
        <div role="search" className="flex w-full items-center gap-2.5 rounded-full bg-surface px-4 ring-1 ring-ink/10 focus-within:ring-2 focus-within:ring-accent-text max-sm:order-last sm:w-72">
          <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-ink/45" />
          <label htmlFor="page-search" className="sr-only">{label}</label>
          <input
            id="page-search"
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={label}
            className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-ink/45 sm:text-sm pointer-coarse:py-3 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
      )}
      {children}
    </header>
  );
}
