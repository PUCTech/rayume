"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sheetSizes } from "../precache";
import { Drawer } from "./drawer";
import { OpenDetail } from "./open";
import type { Template } from "./api";
import { usable } from "./data";
import { matchesQuery } from "./search";
import { label } from "./labels";
import { copy, localize, unprefix, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    groups: { layout: "Layout", color: "Colour", density: "Density", language: "Language" },
    sorts: { popular: "Most popular", name: "Name" },
    ats: "ATS-friendly",
    search: "Search templates",
    filter: "Filter templates",
    count: (shown: number, all: number) => `${shown} of ${all}`,
    total: (n: number) => `${n} templates`,
    clear: "Clear all",
    sortBy: "Sort by",
    alt: (name: string) => `Lucas Mendes's resume in the ${name} template`,
    preview: (name: string) => `Preview ${name}`,
    use: "Use this template",
    none: "No templates match.",
    clearAll: "Clear search and filters",
  },
  "pt-BR": {
    groups: { layout: "Layout", color: "Cor", density: "Densidade", language: "Idioma" },
    sorts: { popular: "Mais populares", name: "Nome" },
    ats: "Bom para ATS",
    search: "Buscar modelos",
    filter: "Filtrar modelos",
    count: (shown: number, all: number) => `${shown} de ${all}`,
    total: (n: number) => `${n} modelos`,
    clear: "Limpar tudo",
    sortBy: "Ordenar por",
    alt: (name: string) => `O currículo de Lucas Mendes no modelo ${name}`,
    preview: (name: string) => `Ver ${name}`,
    use: "Usar este modelo",
    none: "Nenhum modelo encontrado.",
    clearAll: "Limpar busca e filtros",
  },
});

// Each chip group lists the values present in the data; nothing ticked in a group means it doesn't filter.
// ATS-friendly is a toggle of its own: it only ever narrows.
const groups = [{ key: "layout" }, { key: "color" }, { key: "density" }, { key: "language" }] as const;
type Key = (typeof groups)[number]["key"];
// a null shape field (a template imported but not curated) isn't a value to filter by
// most common first, so English leads the languages
const values = (templates: Template[], k: Key) => {
  const counts = new Map<string, number>();
  for (const t of templates) if (t[k]) counts.set(t[k], (counts.get(t[k]) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
};
const none: Record<Key, string[]> = { layout: [], color: [], density: [], language: [] };
type Sort = "popular" | "name";

const chip = "shrink-0 rounded-full px-3.5 py-1.5 text-sm transition pointer-coarse:py-2.5";
const facts = (t: Template, lang: Lang) =>
  [t.layout && label(lang, t.layout), t.ats && text[lang].ats, t.color && label(lang, t.color)].filter(Boolean).join(" · ");

const noop = () => () => {};

// Names only the cards on or near the screen for the transition: the browser snapshots every named element, and
// naming all ~330 made a filter click take ~300 ms to paint; off-screen cards have nothing to animate anyway.
function nameVisible() {
  const margin = innerHeight / 2;
  for (const li of document.querySelectorAll<HTMLElement>("li[data-slug]")) {
    const { top, bottom } = li.getBoundingClientRect();
    li.style.viewTransitionName = bottom > -margin && top < innerHeight + margin ? `tpl-${li.dataset.slug}` : "";
  }
}

// Animate the grid between states where the View Transitions API exists; elsewhere just update.
function transition(update: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  nameVisible();
  document.startViewTransition(() => {
    flushSync(update);
    nameVisible(); // the cards that are on screen once the grid changed
  });
}

// Opening a card pushes /templates/{slug} onto the history and shows it in a drawer over the grid; Back
// or closing pops it. A direct visit or refresh renders [id]/page.tsx. This replaced an intercepting
// route, because next dev 16.4 re-adds interception rewrites on every rebuild until the click 404s.
// The heading comes in as children, with the search beside it; the filters stick under the nav as you
// scroll, so a dense grid (four across on wide screens, two on phones) starts high on the page.
export function Browser({ templates, children }: { templates: Template[]; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(none);
  const [ats, setAts] = useState(false);
  const [sort, setSort] = useState<Sort>("popular");
  const bar = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const lang = useLang();
  const t = text[lang];
  const open = templates.find((tpl) => unprefix(pathname) === `/templates/${tpl.slug}`);
  // the server renders the Mac hint; other platforms swap to Ctrl after hydration
  const mod = useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl "), () => "⌘");

  // Cmd/Ctrl+K jumps to the search bar from anywhere on the page; an open template drawer owns the keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("[aria-modal=true]")) {
        e.preventDefault();
        bar.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        input.current?.focus({ preventScroll: true });
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const matches = (tpl: Template) =>
    matchesQuery(tpl, q, lang) && (!ats || tpl.ats) && groups.every(({ key }) => !picked[key].length || picked[key].includes(tpl[key] ?? ""));
  // unranked templates (popular 0) sort after the ranked ones
  const rank = (tpl: Template) => tpl.popular || Number.MAX_SAFE_INTEGER;
  const shown = templates.filter(matches).sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : rank(a) - rank(b)));
  const filtered = q || ats || groups.some(({ key }) => picked[key].length);

  const toggle = (k: Key, v: string) =>
    transition(() => setPicked((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] })));
  const clear = () =>
    transition(() => {
      setQuery("");
      setPicked(none);
      setAts(false);
    });
  const preview = (e: MouseEvent, tpl: Template) => {
    // a plain click opens the drawer; modifier clicks still open the full page in a new tab
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null, "", localize(lang, `/templates/${tpl.slug}`));
  };

  return (
    <>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        {children}
        <div ref={bar} role="search" className="flex w-full items-center gap-3 rounded-full bg-surface px-4 ring-1 ring-ink/10 transition focus-within:ring-2 focus-within:ring-accent-text lg:max-w-sm">
          <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0 text-ink/45" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <label htmlFor="tpl-search" className="sr-only">{t.search}</label>
          <input
            ref={input}
            id="tpl-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && !query && e.currentTarget.blur()}
            placeholder={t.search}
            className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-ink/45 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd aria-hidden className="hidden shrink-0 rounded-md border border-ink/10 bg-paper px-2 py-0.5 font-sans text-xs text-ink/55 sm:block">
            {mod}K
          </kbd>
        </div>
      </div>

      {/* scrolls away with the page; one row that scrolls sideways on phones instead of wrapping */}
      <div className="-mx-4 mt-6 border-b border-ink/10 px-4 py-3 sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-4">
          <div role="group" aria-label={t.filter} className="-my-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none]">
            <button type="button" aria-pressed={ats} onClick={() => transition(() => setAts((a) => !a))} className={`${chip} inline-flex items-center gap-1.5 ${ats ? "bg-ink text-on-ink" : "bg-surface text-ink/75 ring-1 ring-ink/10 hover:text-ink"}`}>
              <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 10.5 3.2 3L15 7" />
              </svg>
              {t.ats}
            </button>
            {groups.map(({ key }) => (
              <fieldset key={key} className="contents">
                <legend className="sr-only">{t.groups[key]}</legend>
                <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-ink/15" />
                {values(templates, key).map((v) => {
                  const on = picked[key].includes(v);
                  return (
                    <button key={v} type="button" aria-pressed={on} onClick={() => toggle(key, v)} className={`${chip} ${on ? "bg-ink text-on-ink" : "text-ink/70 hover:bg-surface hover:text-ink"}`}>
                      {label(lang, v)}
                    </button>
                  );
                })}
              </fieldset>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <p aria-live="polite" className="hidden text-ink/55 sm:block">
              {filtered ? t.count(shown.length, templates.length) : t.total(templates.length)}
            </p>
            {filtered && (
              <button type="button" onClick={clear} className="font-medium text-accent-text">
                {t.clear}
              </button>
            )}
            <label className="sr-only" htmlFor="tpl-sort">{t.sortBy}</label>
            <select id="tpl-sort" value={sort} onChange={(e) => transition(() => setSort(e.target.value as Sort))} className="rounded-full bg-surface py-1.5 pl-3 pr-2 text-sm text-ink/75 ring-1 ring-ink/10 outline-none focus-visible:ring-2 focus-visible:ring-accent-text">
              {Object.entries(t.sorts).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* no scroll anchoring: when the card in view disappears Chrome would scroll to keep another in place */}
      <div className="[overflow-anchor:none]">
        {shown.length ? (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {shown.map((tpl, i) => (
              <li key={tpl.slug} data-slug={tpl.slug} className="group">
                <div className="relative aspect-[8.5/11] overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_2px_4px_rgb(22_27_34/0.08),0_24px_48px_-20px_rgb(22_27_34/0.4)] motion-reduce:group-hover:translate-y-0">
                  {tpl.preview_url ? (
                    <Image
                      src={tpl.preview_url}
                      alt={t.alt(tpl.name)}
                      fill
                      draggable={false}
                      loading={i < 4 ? "eager" : undefined}
                      sizes={sheetSizes.gallery}
                      className="object-cover"
                    />
                  ) : (
                    // a template without a render (imported, not yet typeset) shows its source, not a page
                    <div className="flex h-full w-full items-center justify-center bg-mist">
                      <svg aria-hidden viewBox="0 0 24 24" className="size-8 text-ink/25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 3h9l4 4v14H6z" />
                        <path d="M14 3v4h4M9 12h6M9 16h6" />
                      </svg>
                    </div>
                  )}
                  {/* the whole preview opens it; the button sits above that link, not inside it */}
                  <Link href={localize(lang, `/templates/${tpl.slug}`)} onClick={(e) => preview(e, tpl)} aria-label={t.preview(tpl.name)} className="absolute inset-0 rounded-xl" />
                  {usable.has(tpl.slug) && (
                  <div data-theme="light" className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-ink/25 to-transparent p-3 pt-10 opacity-0 transition duration-300 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                    <Link
                      href={localize(lang, `/signup?template=${tpl.slug}`)}
                      className="pointer-events-auto rounded-full bg-accent-deep px-4 py-2 text-[13px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97]"
                    >
                      {t.use}
                    </Link>
                  </div>
                  )}
                </div>
                <div className="mt-3 px-1">
                  <h2 className="text-[15px] font-medium">{tpl.name}</h2>
                  {facts(tpl, lang) && <p className="mt-0.5 text-[13px] text-ink/55">{facts(tpl, lang)}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 rounded-[28px] bg-mist px-6 py-20 text-center">
            <p className="font-medium">{t.none}</p>
            <button type="button" onClick={clear} className="mt-3 text-sm font-medium text-accent-text">
              {t.clearAll}
            </button>
          </div>
        )}
      </div>

      {open && (
        <Drawer key={open.slug}>
          <OpenDetail t={open} />
        </Drawer>
      )}
    </>
  );
}
