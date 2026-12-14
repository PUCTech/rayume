"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { Briefcase, CaretUpDown, DotsThree, FileText, Lifebuoy, MagnifyingGlass, MenuIcon, Plugs, SignOut, Stack, User, X } from "@/components/icons";
import { Mark } from "../logo";
import type { Posting } from "../app/data";
import { useMe } from "./store";
import { UserPhoto } from "../user-photo";
import { logout } from "@/lib/auth";

// What the signed-in pages share: the app shell and page header, the class strings, a company's logo, the dates, the menus,
// and starting a resume from the master.

export const serif = GeistSerifRegular.className;
export const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dateYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
// the day something happened, as YYYY-MM-DD in the person's own time zone: a day is kept as it is, a full
// time (2026-11-17T00:30Z) becomes the day it was where they are
export const localDay = (iso: string) => (iso.length === 10 ? iso : new Date(iso).toLocaleDateString("en-CA"));
// "Nov 12" this year, "Nov 12, 2025" another
export const day = (iso: string) => {
  const d = localDay(iso);
  return (d.slice(0, 4) === String(new Date().getFullYear()) ? date : dateYear).format(new Date(d));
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

// The monogram tiles, picked by the company's name so a company keeps its colour everywhere: tints of the
// accent family and of ink, each with a letter that passes AA on it (docs/design/README.md#logo-tiles).
const tiles = [
  "bg-[color-mix(in_oklab,var(--color-accent)_16%,var(--color-surface))] text-accent-text",
  "bg-[color-mix(in_oklab,var(--color-accent)_30%,var(--color-surface))] text-accent-text",
  "bg-accent-deep text-white",
  "bg-ink text-on-ink",
  "bg-[color-mix(in_oklab,var(--color-ink)_12%,var(--color-surface))] text-ink",
  "bg-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-ink))] text-white",
];
const tileOf = (name: string) => tiles[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % tiles.length];

// a company's logo, or its initial on a coloured tile when there is none (a job saved by hand)
export function Logo({ p, className }: { p: Pick<Posting, "company" | "logo">; className: string }) {
  return p.logo ? (
    <Image src={`/logos/${p.logo}.svg`} alt="" width={24} height={24} unoptimized className={`${className} shrink-0 rounded-md`} />
  ) : (
    <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-md text-[0.8em] font-semibold ${tileOf(p.company)}`}>
      <span className="text-[11px] leading-none">{p.company.trim()[0]?.toUpperCase()}</span>
    </span>
  );
}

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

const sections = [
  { href: "/resumes", name: "Resumes", Icon: FileText },
  { href: "/jobs", name: "Jobs", Icon: Briefcase },
] as const;
// what every resume is built from
const profile = [
  { href: "/settings/experience", name: "Experience", Icon: Stack },
  { href: "/settings/profile", name: "Personal information", Icon: User },
  { href: "/settings/apps", name: "Connected apps", Icon: Plugs },
] as const;
const menuItem = "flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink/80 outline-none select-none data-highlighted:bg-ink/5 data-highlighted:text-ink pointer-coarse:py-3";
// the current page is the accent pill (its icon filled); the rest ease to a light wash on hover
const navItem = (on: boolean) =>
  `flex h-10 items-center gap-2.5 rounded-full px-3.5 text-sm transition duration-200 ease-out pointer-coarse:h-11 ${on ? "bg-accent-deep font-medium text-white shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--color-accent)_80%,transparent)]" : "text-ink/65 hover:bg-ink/5 hover:text-ink active:scale-[0.98]"}`;

// Your account, at the foot of the sidebar: your photo (or initials), name and email, opening help and the
// legal pages, and signing out. The account is GET /me's (signed out, lib/api.ts sends the page to sign-in).
function Account() {
  const me = useMe() ?? { name: "", email: "", picture_url: null };
  const router = useRouter();
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Your account, ${me.name}`}
        className="flex w-full items-center gap-3 rounded-full p-1.5 pr-3 text-left transition hover:bg-ink/5 data-popup-open:bg-ink/5 pointer-coarse:py-2"
      >
        <UserPhoto name={me.name} src={me.picture_url} className="size-9" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{me.name}</span>
          <span className="block truncate text-xs text-ink/55">{me.email}</span>
        </span>
        <CaretUpDown aria-hidden className="size-4 shrink-0 text-ink/45" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={8} className="z-60 outline-none">
          <Menu.Popup className="w-56 origin-(--transform-origin) rounded-2xl bg-surface p-1.5 shadow-[0_16px_40px_-14px_rgb(22_27_34/0.4)] ring-1 ring-ink/10 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Menu.Item render={<Link href="/legal" />} className={menuItem}>
              <Lifebuoy aria-hidden className="size-4 text-ink/50" />
              Help and legal
            </Menu.Item>
            <Menu.Item onClick={() => logout().then(() => router.push("/login"))} className={menuItem}>
              <SignOut aria-hidden className="size-4 text-ink/50" />
              Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

// The brand, the sections, your profile, then your account. onNavigate closes the phone sheet.
function Sidebar({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  const group = useId();
  const links = (list: typeof sections | typeof profile) =>
    list.map(({ href, name, Icon }) => (
      <li key={href}>
        <Link href={href} onClick={onNavigate} aria-current={href === current ? "page" : undefined} className={navItem(href === current)}>
          <Icon aria-hidden weight={href === current ? "fill" : "regular"} className="size-[18px] shrink-0" />
          {name}
        </Link>
      </li>
    ));
  return (
    <div className="flex h-full flex-col gap-8 px-3 py-5">
      <Link href="/" className="inline-flex w-fit items-center gap-2 rounded-full px-2.5" aria-label="Rayume home">
        <Mark className="h-6 w-auto" />
        <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
      </Link>
      <nav aria-label="App" className="flex flex-col gap-6">
        <ul className="flex flex-col gap-0.5">{links(sections)}</ul>
        <div>
          <p id={group} className="px-3.5 pb-1.5 text-xs font-medium text-ink/55">
            Your profile
          </p>
          <ul aria-labelledby={group} className="flex flex-col gap-0.5">
            {links(profile)}
          </ul>
        </div>
      </nav>
      <div className="mt-auto">
        <Account />
      </div>
    </div>
  );
}

const shellRoutes: string[] = [...sections, ...profile].map((s) => s.href);

// The signed-in app's frame, for /resumes, /jobs and the two profile pages: a fixed sidebar from lg, and on a
// phone a slim bar whose menu button opens the same sidebar as a sheet from the left. The /jobs and /settings
// layouts set it; the resumes home sets it itself (app/resumes/layout.tsx says why).
export function AppShell({ children }: { children: ReactNode }) {
  const current = usePathname();
  const [open, setOpen] = useState(false);
  const shell = shellRoutes.includes(current);
  return (
    <div className={`min-h-dvh bg-paper font-sans text-ink antialiased ${shell ? "lg:pl-64" : ""}`}>
      {shell && (
        <>
          <aside className="fixed inset-y-0 left-0 w-64 border-r border-ink/10 max-lg:hidden">
            <Sidebar current={current} />
          </aside>
          <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/10 bg-paper/95 pl-4 pr-2 lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2" aria-label="Rayume home">
              <Mark className="h-6 w-auto" />
              <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
            </Link>
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger aria-label="Open menu" className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                <MenuIcon aria-hidden className="size-5" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
                <Dialog.Popup className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-paper shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)] outline-none transition-transform duration-200 ease-out data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full motion-reduce:transition-none">
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <Dialog.Close aria-label="Close menu" className="absolute right-2 top-3 grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                    <X aria-hidden className="size-5" />
                  </Dialog.Close>
                  <Sidebar current={current} onNavigate={() => setOpen(false)} />
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </>
      )}
      {children}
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
