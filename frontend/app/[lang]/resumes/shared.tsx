"use client";

import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { extensionUrl } from "@/lib/extension";
import { usePath } from "@/lib/path";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { ArrowSquareOut, Briefcase, CalendarBlank, CaretUpDown, CircleHalf, DotsThree, FileText, Gear, House, Keyboard, Lifebuoy, MagnifyingGlass, Plugs, Plus, PuzzlePiece, Question, Receipt, SignOut, Stack, Translate, User, UserGear, X } from "@/components/icons";
import { darkMode } from "@/lib/flags";
import { CommandMenu, openCommand } from "../command";
import { Confirm } from "../confirm";
import { Toaster } from "../toast";
import { Restored } from "../restored";
import { UsageNotice } from "../usage";
import { Mark } from "../logo";
import { PlanRing } from "../plan-ring";
import type { Posting } from "../app/data";
import { useExperiences, useJobs, useMe, usePast, usePlan, useResumes } from "./store";
import { UserPhoto } from "../user-photo";
import { logout } from "@/lib/auth";
import { copy, intl, pageLang } from "@/lib/i18n";
import { Bell } from "../bell";
import { SkipLink } from "../skip";
import { useLang } from "../lang";

const text = copy({
  en: {
    start: "Home",
    resumes: "Resumes",
    jobs: "Jobs",
    calendar: "Calendar",
    experience: "Experience",
    profile: "Personal information",
    apps: "Connected apps",
    account: "Account and data",
    languages: "Languages",
    yourAccount: "Your account",
    plans: { free: "Free", plus: "Plus", pro: "Pro" },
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
    saveJobs: "Save jobs from any page",
    hideTip: "Hide this",
    home: "Rayume home",
  },
  "pt-BR": {
    start: "Início",
    resumes: "Currículos",
    jobs: "Vagas",
    calendar: "Calendário",
    experience: "Experiência",
    profile: "Dados pessoais",
    apps: "Apps conectados",
    account: "Conta e dados",
    languages: "Idiomas",
    yourAccount: "Sua conta",
    plans: { free: "Grátis", plus: "Plus", pro: "Pro" },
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
    saveJobs: "Salve vagas de qualquer site",
    hideTip: "Esconder",
    home: "Início do Rayume",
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

// the app's one main action per view (the site's primary Button, a size down for dense UI)
export const primary =
  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent-deep px-4 text-[14px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(22_27_34/0.18)] transition duration-200 ease-out hover:-translate-y-px hover:bg-accent-hover active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 pointer-coarse:h-11";
// a quiet button beside it: white with a hairline
export const secondary =
  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-4 text-[14px] font-medium text-ink shadow-card transition duration-200 ease-out hover:-translate-y-px hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_14%,transparent),0_4px_12px_-4px_rgb(22_27_34/0.12)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 pointer-coarse:h-11";
export const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] text-ink/80 transition-colors duration-150 hover:bg-ink/[0.05] hover:text-ink focus-visible:bg-ink/[0.05] pointer-coarse:py-3";
// a card's menu, under its ••• button: it grows out of the button's corner
export const menuPanel =
  "absolute right-0 top-full z-20 mt-1.5 w-48 origin-top-right rounded-xl bg-surface p-1 shadow-float transition duration-150 ease-out starting:scale-95 starting:opacity-0 motion-reduce:transition-none";
export const tabTrack = "flex rounded-full bg-ink/[0.05] p-1";
export const tabButton = (on: boolean) =>
  `whitespace-nowrap rounded-full px-3.5 py-1.5 text-[14px] transition duration-200 ease-out pointer-coarse:py-2.5 ${on ? "bg-surface font-medium text-ink shadow-card" : "text-ink/70 hover:text-ink"}`;

// Grid or list, board or list: icons only, named for screen readers and on hover
export function ViewToggle<T extends string>({ label, value, onChange, options, className = "" }: { className?: string; label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; Icon: typeof FileText }[] }) {
  return (
    <div role="group" aria-label={label} className={`${tabTrack} shrink-0 ${className}`}>
      {options.map(({ value: v, label: name, Icon }) => (
        <button key={v} type="button" aria-pressed={value === v} aria-label={name} title={name} onClick={() => onChange(v)} className={`${tabButton(value === v)} px-2.5! pointer-coarse:px-3!`}>
          <Icon aria-hidden weight={value === v ? "fill" : "regular"} className="size-4" />
        </button>
      ))}
    </div>
  );
}

export function More({ label, open, ...props }: { label: string; open: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      aria-expanded={open}
      className="-mr-1 grid size-8 place-items-center rounded-full text-ink/70 transition duration-150 hover:bg-ink/[0.06] hover:text-ink active:scale-95 aria-expanded:bg-ink/[0.06] aria-expanded:text-ink pointer-coarse:size-11"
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
  { href: "/home", name: "start", Icon: House },
  { href: "/resumes", name: "resumes", Icon: FileText },
  { href: "/jobs", name: "jobs", Icon: Briefcase },
  { href: "/calendar", name: "calendar", Icon: CalendarBlank },
  { href: "/settings/experience", name: "experience", Icon: Stack },
] as const;
// Settings' pages: one Settings item in the sidebar, then these in the rail beside the page (settings/frame.tsx).
// A new settings page is one row here; its words are what Search settings finds it by, besides its name, and
// `split` draws a line above it (X's grouping: you and your data, then how Rayume looks to you).
export const settingsPages = [
  { href: "/settings/profile", name: "profile", Icon: User, words: "name username photo picture links phone city summary nome usuário foto telefone cidade resumo" },
  { href: "/settings/apps", name: "apps", Icon: Plugs, words: "mcp claude chatgpt tokens api ai ia" },
  { href: "/settings/account", name: "account", Icon: UserGear, words: "password email download export delete usage analytics privacy senha baixar excluir apagar dados uso privacidade" },
  // only once the plans are on sale (settings/frame.tsx, command.tsx)
  { href: "/settings/plan", name: "plan", Icon: Receipt, words: "plan plus pro free limit usage payment buy price plano grátis limite uso pagamento comprar preço" },
  { href: "/settings/extension", name: "extension", Icon: PuzzlePiece, words: "extension chrome browser linkedin template tailor save button extensão navegador modelo adaptar salvar botão" },
  { href: "/settings/languages", name: "languages", Icon: Translate, words: "language display english portuguese idioma exibição inglês português", split: true },
  // only while dark mode is behind its flag (lib/flags.ts); settings/appearance 404s without it
  ...(darkMode ? ([{ href: "/settings/appearance", name: "appearance", Icon: CircleHalf, words: "theme dark light mode contrast underline links motion animation colorblind color blind colours accessibility tema escuro claro modo contraste sublinhar movimento animação daltonismo cores acessibilidade" }] as const) : []),
] as const;
export const menuItem = "flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink/80 outline-none select-none data-highlighted:bg-ink/5 data-highlighted:text-ink pointer-coarse:py-3";
export const menuPopup =
  "w-60 origin-(--transform-origin) rounded-2xl bg-surface p-1.5 shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";
// the current page is a white chip on the paper (its icon filled); the rest ease to a light wash on hover
const navItem = (on: boolean) =>
  `group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] transition duration-200 ease-out pointer-coarse:h-11 ${on ? "bg-ink/[0.07] font-medium text-ink" : "text-ink/70 hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98]"}`;

// You: your photo, first name and plan at the foot of the sidebar (compact: just the photo, in the phone's bar), opening
// your settings and signing out; on a phone it also holds what Help holds on a wide screen, and the language.
function Who({ name }: { name: string }) {
  const t = text[useLang()];
  const plan = usePlan().data?.plan;
  return (
    <span className="flex text-[14px] leading-tight">
      <span className="truncate font-medium">{name.split(" ")[0]}</span>
      {plan && <span className="shrink-0 whitespace-pre text-ink/70 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">{` · ${t.plans[plan]}`}</span>}
    </span>
  );
}

function Account({ compact }: { compact?: boolean }) {
  const me = useMe();
  const lang = useLang();
  const t = text[lang];
  const photo = me ? <UserPhoto name={me.name} src={me.picture_url} className="size-8" /> : <span className="size-8 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />;
  return (
    <Menu.Root>
      {/* its name is what it shows (first name, plan) plus "Your account", so voice control finds it by what's on screen */}
      <Menu.Trigger
        className={
          compact
            ? "grid size-11 place-items-center rounded-full transition active:scale-95 data-popup-open:bg-ink/[0.05]"
            : "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 pr-2 text-left transition duration-200 hover:bg-ink/[0.05] data-popup-open:bg-ink/[0.05] pointer-coarse:py-2"
        }
      >
        {photo}
        {!compact && (
          <span className="min-w-0 flex-1">
            {me && <Who name={me.name} />}
          </span>
        )}
        <span className="sr-only">{t.yourAccount}</span>
        {!compact && <CaretUpDown aria-hidden className="size-4 shrink-0 text-ink/65" />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side={compact ? "bottom" : "top"} align={compact ? "end" : "start"} sideOffset={6} className="z-60 outline-none">
          <Menu.Popup className={menuPopup}>
            {me && (
              <div className="px-2.5 pb-2 pt-1.5">
                {compact && <Who name={me.name} />}
                <span className="block truncate text-[13px] text-ink/70">{me.email}</span>
              </div>
            )}
            <Menu.Item render={<Link href="/settings/profile" />} className={menuItem}>
              <User aria-hidden className="size-4 text-ink/65" />
              {t.profile}
            </Menu.Item>
            <Menu.Item render={<Link href="/settings/account" />} className={menuItem}>
              <UserGear aria-hidden className="size-4 text-ink/65" />
              {t.account}
            </Menu.Item>
            {compact && (
              <>
                <Menu.Item render={<Link href="/settings" />} className={menuItem}>
                  <Gear aria-hidden className="size-4 text-ink/65" />
                  {t.settings}
                </Menu.Item>
                <Menu.Item render={<Link href="/settings/languages" />} className={menuItem}>
                  <Translate aria-hidden className="size-4 text-ink/65" />
                  {t.languages}
                </Menu.Item>
                <div className="my-1 h-px bg-ink/10" />
                <HelpItems />
              </>
            )}
            <div className="my-1 h-px bg-ink/10" />
            {/* a full load: nothing of this account stays in the tab for the next one */}
            <Menu.Item onClick={() => logout().then(() => window.location.assign("/login"))} className={menuItem}>
              <SignOut aria-hidden className="size-4 text-ink/65" />
              {t.signOut}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

// the extension, contact and the legal pages; with onShortcuts, the keyboard shortcuts first
function HelpItems({ onShortcuts }: { onShortcuts?: () => void }) {
  const t = text[useLang()];
  return (
    <>
      {onShortcuts && (
        <Menu.Item onClick={onShortcuts} className={menuItem}>
          <Keyboard aria-hidden className="size-4 text-ink/65" />
          {t.shortcuts}
        </Menu.Item>
      )}
      <Menu.Item render={<a href={extensionUrl} target="_blank" rel="noreferrer noopener" />} className={menuItem}>
        <PuzzlePiece aria-hidden className="size-4 text-ink/65" />
        {t.extension}
        <ArrowSquareOut aria-hidden className="ml-auto size-3.5 text-ink/40" />
      </Menu.Item>
      <Menu.Item render={<Link href="/contact" />} className={menuItem}>
        <Lifebuoy aria-hidden className="size-4 text-ink/65" />
        {t.contact}
      </Menu.Item>
      <Menu.Item render={<Link href="/legal" />} className={menuItem}>
        <FileText aria-hidden className="size-4 text-ink/65" />
        {t.legal}
      </Menu.Item>
    </>
  );
}

// Help at the foot of the sidebar
function Help({ onShortcuts }: { onShortcuts: () => void }) {
  const t = text[useLang()];
  return (
    <Menu.Root>
      <Menu.Trigger className={`${navItem(false)} w-full data-popup-open:bg-ink/[0.05]`}>
        <Question aria-hidden className="size-[18px] shrink-0" />
        {t.help}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={6} className="z-60 outline-none">
          <Menu.Popup className={menuPopup}>
            <HelpItems onShortcuts={onShortcuts} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

// The browser extension, in one line you can hide for good (on this device; Help and Settings keep the link).
// Storage is read at once: the shell only draws in the browser, behind Gate.
function ExtensionTip() {
  const t = text[useLang()];
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem("rayume:extension-tip") !== "off";
    } catch {
      return true;
    }
  });
  if (!on) return null;
  return (
    <div className="mb-2 flex items-center rounded-xl bg-surface pr-1 shadow-card">
      <a href={extensionUrl} target="_blank" rel="noreferrer noopener" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-2.5 pl-2.5 text-[13px] font-medium leading-snug transition hover:text-accent-text">
        <PuzzlePiece aria-hidden className="size-[18px] shrink-0 text-accent-text" />
        {t.saveJobs}
      </a>
      <button
        type="button"
        aria-label={t.hideTip}
        title={t.hideTip}
        onClick={() => {
          setOn(false);
          try {
            localStorage.setItem("rayume:extension-tip", "off");
          } catch {}
        }}
        className="grid size-8 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/[0.06] hover:text-ink pointer-coarse:size-11"
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </div>
  );
}

function Shortcuts({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = text[useLang()];
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-scrim transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[70] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface p-6 shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <Dialog.Title className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{t.shortcuts}</Dialog.Title>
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
          <Dialog.Close className={`${secondary} mt-5`}>{t.done}</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// a count beside a section, once it's known
function Count({ n, on }: { n?: number; on: boolean }) {
  if (n === undefined || n === 0) return null;
  return <span className={`ml-auto text-[12px] tabular-nums ${on ? "text-ink/70" : "text-ink/65"}`}>{n}</span>;
}

// Search and New resume, the sections with their counts; at the foot, settings, help and you
function Sidebar({ current, onShortcuts }: { current: string; onShortcuts: () => void }) {
  const resumes = useResumes();
  const jobs = useJobs();
  const experiences = useExperiences();
  const past = usePast();
  const t = text[useLang()];
  const counts: Record<string, number | undefined> = {
    "/resumes": resumes?.filter((r) => !past.resume(r)).length,
    // jobs still to apply to, in this search
    "/jobs": jobs?.filter((j) => !j.applied && !past.job(j)).length,
    "/settings/experience": experiences?.length,
  };
  // on: the item is lit (Settings stays lit on each of its pages)
  const link = ({ href, name, Icon }: { href: string; name: keyof typeof t; Icon: typeof FileText }, on = href === current) => (
    <li key={href}>
      <Link href={href} aria-current={href === current ? "page" : on ? "true" : undefined} className={navItem(on)}>
        <Icon aria-hidden weight={on ? "fill" : "regular"} className="size-[18px] shrink-0" />
        <span className="truncate">{t[name] as string}</span>
        <Count n={counts[href]} on={on} />
      </Link>
    </li>
  );
  return (
    <div className="flex h-full flex-col px-3 pb-3 pt-3.5">
      <div className="mb-3.5 flex h-9 items-center justify-between pointer-coarse:h-11">
        <Link href="/" aria-label={t.home} className="inline-flex items-center gap-2 rounded-full px-2 transition hover:opacity-80">
          <Mark className="h-6 w-auto" />
          <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
        </Link>
        <Bell />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={openCommand}
          className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full bg-surface px-3 text-[14px] text-ink/70 shadow-card transition duration-200 hover:text-ink active:scale-[0.99] pointer-coarse:h-11"
        >
          <MagnifyingGlass aria-hidden className="size-4 shrink-0" />
          <span className="flex-1 text-left">{t.search}</span>
          <kbd className="rounded-md bg-ink/[0.05] px-1.5 font-sans text-[12px] leading-5 text-ink/70">⌘K</kbd>
        </button>
        <Link href="/resumes/new?choose" aria-label={t.newResume} title={t.newResume} className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-ink shadow-card transition duration-200 hover:text-accent-text active:scale-95 pointer-coarse:size-11">
          <Plus aria-hidden weight="bold" className="size-4" />
        </Link>
      </div>
      <nav aria-label={t.app} className="mt-5 flex min-h-0 flex-1 flex-col overflow-y-auto p-px">
        <ul className="flex flex-col gap-0.5">{sections.map((s) => link(s))}</ul>
        <ul className="mt-auto flex flex-col gap-0.5 pt-4">
          <li>
            <UsageNotice className="mb-2" />
          </li>
          <li>
            <ExtensionTip />
          </li>
          {link({ href: "/settings", name: "settings", Icon: Gear }, isSettings(current))}
          <li>
            <Help onShortcuts={onShortcuts} />
          </li>
        </ul>
      </nav>
      <div className="flex items-center gap-1 border-t border-ink/10 pt-2">
        <Account />
        <PlanRing />
      </div>
    </div>
  );
}

// The phone's sections, under the thumb; Settings is in the account's menu, at the top. A page that pins
// something to the bottom (a save bar, the toasts) lifts it by --tabbar, which only this shell sets.
function TabBar({ current }: { current: string }) {
  const t = text[useLang()];
  return (
    <nav aria-label={t.app} className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto grid h-15 max-w-lg grid-cols-5">
        {sections.map(({ href, name, Icon }) => {
          const on = href === current;
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex h-full flex-col items-center justify-center gap-1 text-[12px] leading-none max-[359px]:text-[10px] transition duration-200 active:scale-95 ${on ? "font-medium text-accent-text" : "text-ink/70"}`}>
                <Icon aria-hidden weight={on ? "fill" : "regular"} className="size-[22px]" />
                <span className="max-w-full truncate px-1 max-[359px]:px-0 max-[359px]:tracking-[-0.03em]">{t[name]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const shellRoutes: string[] = sections.map((s) => s.href);
// /settings and its pages, but not /settings/experience, a section of its own
export const isSettings = (path: string) => /^\/settings(?:\/|$)/.test(path) && !path.startsWith("/settings/experience");

// The signed-in app's frame: a sidebar from lg and the page on a raised panel beside it (the frame Linear, Vercel
// and Notion use); on a phone, a slim bar with search and you, and the sections as tabs at the bottom. It also mounts
// what every signed-in page shares: the command menu (⌘K), the toasts, the "are you sure" and the shortcuts dialog.
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePath();
  // a job's interview sheet is part of Jobs
  const current = path.startsWith("/prep/") ? "/jobs" : path;
  const [keys, setKeys] = useState(false);
  const lang = useLang();
  const t = text[lang];
  const shell = shellRoutes.includes(current) || isSettings(current);
  return (
    <div className={`min-h-dvh bg-paper font-sans text-ink antialiased ${shell ? "max-lg:[--tabbar:calc(3.75rem+env(safe-area-inset-bottom))] lg:pl-64" : ""}`}>
      {shell && (
        <>
          <SkipLink />
          <aside className="fixed inset-y-0 left-0 w-64 max-lg:hidden">
            <Sidebar current={current} onShortcuts={() => setKeys(true)} />
          </aside>
          <div className="phone-bar sticky top-0 z-[46] flex h-14 items-center border-b border-ink/10 bg-paper pl-5 pr-2 sm:bg-paper/90 sm:pl-8 sm:pr-5 sm:backdrop-blur-md lg:hidden">
            <Link href="/" className="mr-auto inline-flex h-11 items-center gap-2" aria-label={t.home}>
              <Mark className="h-6 w-auto" />
              <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
            </Link>
            <button type="button" onClick={openCommand} aria-label={t.search} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
              <MagnifyingGlass aria-hidden className="size-5" />
            </button>
            <Bell compact />
            <Account compact />
          </div>
        </>
      )}
      {shell ? (
        // the page on its panel; on a phone the panel is the screen, down to the tabs
        <div className="pb-(--tabbar) lg:py-2 lg:pr-2">
          <div id="content" tabIndex={-1} className="min-h-[calc(100dvh-3.5rem-var(--tabbar))] scroll-mt-14 bg-surface pb-px outline-none lg:scroll-mt-2 lg:min-h-[calc(100dvh-1rem)] lg:rounded-2xl lg:shadow-card">
            {/* a phone has no sidebar to ask in; the home page is one full-height screen, so not there */}
            {current !== "/home" && (
              <div className="px-5 pt-5 empty:hidden sm:px-8 lg:hidden">
                <UsageNotice />
              </div>
            )}
            {children}
          </div>
        </div>
      ) : (
        children
      )}
      {shell && <TabBar current={current} />}
      <CommandMenu />
      <Toaster />
      <Restored />
      <Confirm />
      <Shortcuts open={keys} onOpenChange={setKeys} />
    </div>
  );
}

// A shell page's header row: its title on the left, its search and main action on the right. On a phone the
// search drops to its own full-width row under the title.
export function PageHeader({ title, label, query, onQuery, className = "max-w-6xl", children }: { title: string; label?: string; query?: string; onQuery?: (q: string) => void; className?: string; children?: ReactNode }) {
  return (
    <header className={`mx-auto flex flex-wrap items-center gap-x-3 gap-y-4 px-5 pt-8 sm:px-8 lg:pt-12 ${className}`}>
      <h1 className="font-heading mr-auto text-[30px] leading-tight tracking-[-0.015em] sm:text-[34px]">{title}</h1>
      {onQuery && (
        <div role="search" className="flex h-10 w-full items-center gap-2.5 rounded-full bg-surface px-4 shadow-card transition focus-within:ring-2 focus-within:ring-accent-text max-sm:order-last sm:w-64 pointer-coarse:h-11">
          <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-ink/65" />
          <label htmlFor="page-search" className="sr-only">{label}</label>
          <input
            id="page-search"
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={label}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/50 sm:text-[14px] [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
      )}
      {children}
    </header>
  );
}
