import type { ReactNode } from "react";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { legal } from "./info";

const serif = GeistSerifRegular.className;

export type Section = { id: string; title: string; body: ReactNode };

export function LegalDoc({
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
  return (
    <article className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[14rem_1fr] lg:pt-24">
      <nav aria-label="On this page" className="hidden lg:block">
        {/* scrolls on its own when twelve sections outgrow a short laptop screen */}
        <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto">
          <Link href="/legal" className="text-sm text-ink/50 transition hover:text-ink">
            Legal
          </Link>
          <ol className="mt-4 space-y-2 border-l border-ink/10 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-0.5 pl-4 text-ink/60 transition hover:border-accent hover:text-ink">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <div className="min-w-0 max-w-[44rem]">
        <p className="text-sm text-ink/50">Last updated {updated}</p>
        <h1 className={`${serif} mt-3 text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em]`}>{title}</h1>
        {/* a plain document: Tailwind Typography's prose, in the tokens (prose-rayume in globals.css) */}
        <div className="prose prose-rayume mt-8 max-w-none wrap-break-word">
          <div className="text-lg">{intro}</div>

          <h2>The short version</h2>
          <ul>
            {summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          {/* the side contents is desktop only, so smaller screens get it folded here */}
          <details className="not-prose group mt-8 rounded-[28px] ring-1 ring-ink/10 lg:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-6 font-medium [&::-webkit-details-marker]:hidden">
            On this page
            <span aria-hidden className="text-ink/45 transition group-open:rotate-45">+</span>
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
    </article>
  );
}

// A table for data inventories: prose rules its lines; it scrolls sideways on its own on a phone. The first
// column names the row.
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[36rem]">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="text-left font-medium text-ink">
                    {c}
                  </th>
                ) : (
                  <td key={j}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
