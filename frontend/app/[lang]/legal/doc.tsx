import type { ReactNode } from "react";
import Link from "next/link";
import { legal } from "./info";
import { copy, intl, } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { Toc } from "../resources/toc";
import { prose } from "../resources/article";
import { pageTitle } from "@/components/site";

// info.ts keeps its dates in English ("December 14, 2026"); a Brazilian page shows "14 de dezembro de 2026"
const ptDate = (d: string) => new Date(d).toLocaleDateString(intl["pt-BR"], { day: "numeric", month: "long", year: "numeric" });

const text = copy({
  en: { onPage: "On this page", legal: "Legal", updated: (d: string) => `Last updated ${d}`, short: "The short version" },
  "pt-BR": { onPage: "Nesta página", legal: "Legal", updated: (d: string) => `Atualizado em ${ptDate(d)}`, short: "Em resumo" },
});



export type Section = { id: string; title: string; body: ReactNode };

export async function LegalDoc({
  title,
  intro,
  summary,
  sections,
  updated = legal.updated,
}: {
  updated?: string;
  title: string;
  intro: ReactNode;
  summary: string[];
  sections: Section[];
}) {
  const lang = await getLang();
  const t = text[lang];
  return (
    <article className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <header className="max-w-[46rem] lg:ml-[calc(13rem+4rem)]">
        <Link href={"/legal"} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[14px] font-medium text-ink/70 transition hover:text-ink">
          <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15 7 10l5-5" />
          </svg>
          {t.legal}
        </Link>
        <h1 className={`${pageTitle} mt-3 max-w-[18ch]`}>{title}</h1>
        <p className="mt-6 border-t border-ink/10 pt-5 text-[14px] text-ink/70">{t.updated(updated)}</p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-16 lg:mt-14 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <Toc items={sections.map((s, i) => ({ id: s.id, title: `${i + 1}. ${s.title}` }))} />

      <div className="min-w-0 max-w-[42rem]">
        {/* a plain document: Tailwind Typography's prose, in the tokens (prose-rayume in globals.css) */}
        <div className={`${prose} prose-h2:scroll-mt-28`}>
          <div className="text-[18px] leading-[1.6] text-ink/80 [&>p:first-child]:mt-0">{intro}</div>

          <div className="not-prose my-10 rounded-2xl bg-surface p-6 shadow-card sm:p-7">
          <h2 className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{t.short}</h2>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-ink/80">
            {summary.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden className="mt-[0.7em] size-1 shrink-0 rounded-full bg-ink/40" />
                {line}
              </li>
            ))}
          </ul>
          </div>

          {/* the side contents is desktop only, so smaller screens get it folded here */}
          <details className="not-prose group mt-8 rounded-2xl bg-surface shadow-card lg:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-6 font-medium [&::-webkit-details-marker]:hidden">
            {t.onPage}
            <span aria-hidden className="text-ink/70 transition duration-200 group-open:rotate-45">+</span>
          </summary>
            <ol className="px-6 pb-4 text-[15px]">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block py-2 text-ink/70 transition hover:text-ink">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-28">
              <h2 id={`${s.id}-h`}>
                {i + 1}. {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
      </div>
    </article>
  );
}

// A table for data inventories: prose rules its lines. The first column names the row. On a phone each row is a stack,
// every cell under its column's name; the roles are written out because Safari drops a table's when it isn't laid out as one.
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="sm:overflow-x-auto">
      <table role="table" className="max-sm:block sm:min-w-[36rem]">
        <thead role="rowgroup" className="max-sm:sr-only">
          <tr role="row">
            {head.map((h) => (
              <th key={h} role="columnheader" scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-sm:block">
          {rows.map((r, i) => (
            <tr key={i} role="row" className="max-sm:block max-sm:py-4">
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} role="rowheader" scope="row" className="text-left font-medium text-ink max-sm:block max-sm:p-0">
                    {c}
                  </th>
                ) : (
                  <td key={j} role="cell" className="max-sm:mt-2 max-sm:block max-sm:p-0">
                    <span aria-hidden className="block text-[13px] text-ink/65 sm:hidden">{head[j]}</span>
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
