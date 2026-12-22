"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { usePath } from "@/lib/path";
import { Drawer } from "./drawer";
import { OpenDetail } from "./open";
import type { Template } from "./api";
import { matchesQuery } from "./search";
import { label } from "./labels";
import { Card } from "./cards";
import { templateOf } from "./data";
import { useSignedIn } from "./mine";
import { Filters, Sheet, groups, type Key, type Picked } from "./filters";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { reducedMotion } from "@/lib/motion";
import { buttonClass } from "@/components/site";

const text = copy({
  en: {
    all: "All templates",
    sorts: { popular: "Most popular", name: "Name" },
    search: "Search templates",
    filters: "Filters",
    count: (shown: number, all: number) => `${shown} of ${all}`,
    total: (n: number) => `${n} templates`,
    sortBy: "Sort by",
    show: (n: number) => (n === 1 ? "Show 1 template" : `Show ${n} templates`),
    remove: (v: string) => `Remove ${v}`,
    ats: "ATS-friendly",
    none: "No templates match.",
    noneLead: "Try fewer filters or a shorter search.",
    clearAll: "Clear search and filters",
  },
  "pt-BR": {
    all: "Todos os modelos",
    sorts: { popular: "Mais populares", name: "Nome" },
    search: "Buscar modelos",
    filters: "Filtros",
    count: (shown: number, all: number) => `${shown} de ${all}`,
    total: (n: number) => `${n} modelos`,
    sortBy: "Ordenar por",
    show: (n: number) => (n === 1 ? "Ver 1 modelo" : `Ver ${n} modelos`),
    remove: (v: string) => `Remover ${v}`,
    ats: "Bom para ATS",
    none: "Nenhum modelo encontrado.",
    noneLead: "Tente menos filtros ou uma busca mais curta.",
    clearAll: "Limpar busca e filtros",
  },
});


// each group lists the values present in the data, most common first (so English leads the languages);
// a null shape field (a template imported but not curated) isn't a value to filter by
const valuesOf = (templates: Template[], k: Key) => {
  const counts = new Map<string, number>();
  for (const t of templates) if (t[k]) counts.set(t[k], (counts.get(t[k]) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
};
const none: Picked = { layout: [], color: [], density: [], language: [] };
type Sort = "popular" | "name";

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
  if (!document.startViewTransition || reducedMotion()) return update();
  nameVisible();
  document.startViewTransition(() => {
    flushSync(update);
    nameVisible(); // the cards that are on screen once the grid changed
  });
}

// Opening a card pushes /templates/{slug} onto the history and shows it in a drawer over the grid; Back
// or closing pops it. A direct visit or refresh renders [id]/page.tsx. This replaced an intercepting
// route, because next dev 16.4 re-adds interception rewrites on every rebuild until the click 404s.
// The page reads top down: every template under a search bar that sticks
// under the nav, with the filters in a column beside the grid (a sheet on phones).
export function Browser({ templates }: { templates: Template[] }) {
  const signedIn = useSignedIn();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(none);
  const [ats, setAts] = useState(false);
  const [sort, setSort] = useState<Sort>("popular");
  const [sheet, setSheet] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePath();
  const lang = useLang();
  const t = text[lang];
  const open = templates.find((tpl) => pathname === `/templates/${tpl.slug}`);
  // the server renders the Mac hint; other platforms swap to Ctrl after hydration
  const mod = useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl "), () => "⌘");

  // Cmd/Ctrl+K jumps to the search bar from anywhere on the page; an open drawer or sheet owns the keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("[aria-modal=true]")) {
        e.preventDefault();
        bar.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
        input.current?.focus({ preventScroll: true });
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const hits = q ? templates.filter((tpl) => matchesQuery(tpl, q, lang)) : templates;
  // every filter but the one left out; the counts beside a value use it to say what ticking that value would show
  const passes = (tpl: Template, except?: Key | "ats") =>
    (except === "ats" || !ats || tpl.ats) && groups.every((key) => key === except || !picked[key].length || picked[key].includes(tpl[key] ?? ""));
  // unranked templates (popular 0) sort after the ranked ones, the ones Rayume can fill first
  const rank = (tpl: Template) => tpl.popular || (templateOf(tpl.slug) ? 1e6 : 1e7);
  const shown = hits.filter((tpl) => passes(tpl)).sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : rank(a) - rank(b)));
  const ticked = groups.flatMap((key) => picked[key].map((v) => [key, v] as const));
  const filtered = Boolean(q || ats || ticked.length);
  const values = Object.fromEntries(groups.map((k) => [k, valuesOf(templates, k)])) as Record<Key, string[]>;
  const count = (k: Key, v: string) => hits.filter((tpl) => tpl[k] === v && passes(tpl, k)).length;
  const atsCount = hits.filter((tpl) => tpl.ats && passes(tpl, "ats")).length;

  const toggle = (k: Key, v: string) =>
    transition(() => setPicked((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] })));
  const toggleAts = () => transition(() => setAts((a) => !a));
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
    history.pushState(null, "", `/templates/${tpl.slug}`);
  };

  // in the drawer, another template takes the open one's place, so Back and closing still return to the grid
  const swap = (slug: string) => history.replaceState(null, "", `/templates/${slug}`);
  const at = shown.findIndex((tpl) => tpl.slug === open?.slug);
  const beside = (by: number) => {
    const to = at < 0 ? undefined : shown[at + by];
    return to && (() => swap(to.slug));
  };

  const filters = <Filters values={values} picked={picked} ats={ats} count={count} atsCount={atsCount} onToggle={toggle} onAts={toggleAts} onClear={clear} filtered={filtered} />;
  const sortSelect = (id: string, className = "") => (
    <>
      <label className="sr-only" htmlFor={id}>{t.sortBy}</label>
      <select id={id} value={sort} onChange={(e) => transition(() => setSort(e.target.value as Sort))} className={`h-11 rounded-full bg-surface pl-4 pr-2 text-[14px] text-ink/80 shadow-card outline-none transition hover:text-ink focus-visible:ring-2 focus-visible:ring-accent-text ${className}`}>
        {Object.entries(t.sorts).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </>
  );

  return (
    <>
      <section aria-labelledby="tpl-all">
        {/* sticks under the nav pill; its paper reaches up behind the pill (before:), so cards never show between them */}
        <div
          ref={bar}
          className="sticky top-[4.5rem] z-30 scroll-mt-[4.5rem] bg-paper pt-2 before:absolute before:inset-x-0 before:bottom-full before:h-[4.5rem] before:bg-paper sm:top-20 sm:scroll-mt-20 sm:before:h-20"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 pb-3 sm:px-8 lg:gap-4">
            <h2 id="tpl-all" className="sr-only lg:not-sr-only lg:mr-6 lg:w-56 lg:shrink-0 lg:font-heading lg:text-[22px] lg:leading-tight lg:tracking-[-0.01em]">
              {t.all}
            </h2>
            <div role="search" className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-surface px-4 shadow-card transition duration-200 focus-within:shadow-[0_0_0_2px_var(--color-accent-text),0_0_0_6px_var(--color-sky)]">
              <svg aria-hidden viewBox="0 0 20 20" className="size-[18px] shrink-0 text-ink/60" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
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
                className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-ink/50 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label={t.clearAll} className="-mr-2 grid size-8 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink">
                  <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="m6 6 8 8M14 6l-8 8" />
                  </svg>
                </button>
              ) : (
                <kbd aria-hidden className="hidden shrink-0 rounded-md bg-ink/[0.05] px-2 py-0.5 font-sans text-xs text-ink/70 sm:block">
                  {mod}K
                </kbd>
              )}
            </div>
            <p aria-live="polite" className="hidden whitespace-nowrap text-[14px] tabular-nums text-ink/70 md:block">
              {filtered ? t.count(shown.length, templates.length) : t.total(templates.length)}
            </p>
            <div className="hidden sm:block">{sortSelect("tpl-sort")}</div>
            <button
              type="button"
              onClick={() => setSheet(true)}
              aria-haspopup="dialog"
              className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] font-medium transition active:scale-[0.97] lg:hidden ${ticked.length || ats ? "bg-tint text-accent-text" : "bg-surface text-ink shadow-card"}`}
            >
              <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3.5 6h13M6 10h8M8.5 14h3" />
              </svg>
              {t.filters}
              {ticked.length + (ats ? 1 : 0) > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-accent-deep px-1.5 text-[12px] tabular-nums text-white">{ticked.length + (ats ? 1 : 0)}</span>}
            </button>
          </div>
          <div aria-hidden className="h-px bg-ink/10" />
        </div>

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 pb-20 pt-6 sm:px-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 lg:pt-8">
          <aside className="max-lg:hidden">
            <div className="sticky top-[10rem] -mx-2.5 max-h-[calc(100dvh-11rem)] overflow-y-auto overscroll-contain px-0 pb-6 [scrollbar-width:thin]">{filters}</div>
          </aside>

          {/* no scroll anchoring: when the card in view disappears Chrome would scroll to keep another in place */}
          <div className="min-w-0 [overflow-anchor:none]">
            {(ticked.length > 0 || ats) && (
              <ul aria-label={t.filters} className="-mt-2 mb-6 flex flex-wrap gap-2 lg:hidden">
                {ats && (
                  <li>
                    <button type="button" onClick={toggleAts} aria-label={t.remove(t.ats)} className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-mint pl-3 pr-2 text-[13px] font-medium text-success-text transition active:scale-[0.97]">
                      {t.ats}
                      <X />
                    </button>
                  </li>
                )}
                {ticked.map(([k, v]) => (
                  <li key={`${k}-${v}`}>
                    <button type="button" onClick={() => toggle(k, v)} aria-label={t.remove(label(lang, v))} className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-tint pl-3 pr-2 text-[13px] font-medium text-accent-text transition active:scale-[0.97]">
                      {label(lang, v)}
                      <X />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {shown.length ? (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:gap-x-7 lg:gap-y-12">
                {shown.map((tpl, i) => (
                  <Card key={tpl.slug} tpl={tpl} i={i} onOpen={preview} mine={signedIn && !!templateOf(tpl.slug)} />
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl bg-wash px-6 py-16 shadow-card sm:px-10 sm:py-20">
                <p className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{t.none}</p>
                <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed text-ink/70">{t.noneLead}</p>
                <button type="button" onClick={clear} className={buttonClass({ variant: "secondary", className: "mt-7" })}>
                  {t.clearAll}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {sheet && (
        <Sheet
          onClose={() => setSheet(false)}
          footer={
            <div className="flex items-center gap-3">
              <div className="sm:hidden">{sortSelect("tpl-sort-sheet")}</div>
              <button type="button" data-close className={buttonClass({ size: "lg", className: "flex-1" })}>
                {t.show(shown.length)}
              </button>
            </div>
          }
        >
          {filters}
        </Sheet>
      )}

      {open && (
        <Drawer prev={beside(-1)} next={beside(1)}>
          <OpenDetail key={open.slug} t={open} />
        </Drawer>
      )}
    </>
  );
}

function X() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="m6 6 8 8M14 6l-8 8" />
    </svg>
  );
}
