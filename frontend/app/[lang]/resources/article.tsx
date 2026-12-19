import Link from "next/link";
import type { Article } from "./content";
import { Toc } from "./toc";
import { Cover } from "./cover";
import { ButtonLink, keepLast } from "@/components/site";
import { getLang } from "../server-lang";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";

export { day };


// Tailwind Typography in the tokens (prose-rayume in globals.css), as on the legal pages: a plain, mature document
// quotes stay upright and use the marks the writing already has, so the plugin's own quote marks are off
// Body at 17px (18 from lg) with a 1.75 line, so a line holds about 66 characters in the reading column. A quote
// that stands alone is set as a pull-quote: serif, larger, on a hairline, still upright (Geist Serif has no italic)
export const prose =
  "prose prose-rayume max-w-none wrap-break-word text-[17px] lg:text-[18px] prose-h2:font-heading prose-h2:text-[clamp(1.6rem,2.4vw,2.05rem)] prose-h2:font-normal prose-h2:leading-[1.12] prose-h2:tracking-[-0.018em] prose-h3:text-[1.05em] prose-h3:font-medium prose-blockquote:my-10 prose-blockquote:border-l prose-blockquote:border-ink/20 prose-blockquote:pl-6 prose-blockquote:font-heading prose-blockquote:text-[1.3em] prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:leading-[1.35] prose-blockquote:tracking-[-0.01em] prose-blockquote:text-ink prose-code:rounded-md prose-code:bg-ink/[0.05] prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[0.86em] prose-code:font-medium prose-code:before:content-none prose-code:after:content-none [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none";

import { buttonClass } from "@/components/site";
export const primary = buttonClass({ size: "lg" });

// "www.harvard.edu/x" as "harvard.edu": where a source lives, so a reader can judge it before they click
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

type Crumb = { href: string; label: string };
type Neighbour = Crumb & { title: string };

// where the page sits, as links up to the resources index; the page itself isn't repeated
export async function Crumbs({ trail }: { trail: Crumb[] }) {
  const lang = await getLang();
  return (
    <nav aria-label={words[lang].crumbs} className="print:hidden">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-ink/65">
        {trail.map((t, i) => (
          <li key={t.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className="text-ink/30">/</span>}
            <Link href={t.href} className="inline-flex min-h-11 items-center transition hover:text-ink">
              {t.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

// One page for a guide or a blog post: header, contents, sections, sources, what to read next, a call to try Rayume.
export async function ArticlePage({ article: a, trail, prev, next }: { article: Article; trail: Crumb[]; prev?: Neighbour; next?: Neighbour }) {
  const lang = await getLang();
  const w = words[lang];
  const toc = [...a.sections.map((s) => ({ id: s.id, title: s.title })), ...(a.sources?.length ? [{ id: "sources", title: w.sources }] : [])];

  return (
    <article className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12 print:block print:pt-0">
      {/* the header spans the page, so a long title sets in a wide measure; the reading column starts under it */}
      <header className="max-w-[48rem] lg:ml-[calc(13rem+4rem)]">
        <Crumbs trail={trail} />
        <h1 className={`${rise} font-heading mt-4 max-w-[19ch] text-[clamp(2.5rem,5vw,4rem)] leading-[1.03] tracking-[-0.025em]`}>{keepLast(a.title)}</h1>
        <p className={`${rise} mt-6 max-w-[48ch] text-[19px] leading-[1.55] text-ink/70 motion-safe:delay-100 sm:text-[21px]`}>{a.description}</p>
        <p className={`${rise} mt-8 flex max-w-[38rem] flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink/10 pt-5 text-[14px] text-ink/70 motion-safe:delay-150`}>
          <span>{w.by(a.author)}</span>
          <span aria-hidden className="hidden text-ink/30 sm:inline">·</span>
          <span>
            {w.updated} <time dateTime={a.updated}>{day(a.updated, lang)}</time>
          </span>
          <span aria-hidden className="hidden text-ink/30 sm:inline">·</span>
          <span>{w.minutes(a.minutes)}</span>
          {a.sources?.length ? (
            <>
              <span aria-hidden className="hidden text-ink/30 sm:inline">·</span>
              <a href="#sources" className="underline decoration-ink/25 underline-offset-[3px] transition hover:text-ink hover:decoration-current">
                {w.sourcesN(a.sources.length)}
              </a>
            </>
          ) : null}
        </p>
      </header>

      {/* three columns on wide screens: the contents, the reading column, and a rail with the guide's cover and the
          call, so the margins carry something instead of paper */}
      <div className="mt-10 grid grid-cols-1 gap-x-16 lg:mt-12 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,41rem)_minmax(0,1fr)]">
      <Toc items={toc} minutes={a.minutes} />

      {/* the reading column: about 66 to 72 characters a line at 18px (Geist's ch is narrower than its average letter,
          so the measure is in rem) */}
      <div className="min-w-0 max-w-[41rem]">

        {/* the side contents is desktop only, so smaller screens get it folded here */}
        {toc.length > 1 && (
          <details className="group border-y border-ink/10 text-[15px] lg:hidden print:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
              {w.onPage}
              <span aria-hidden className="text-ink/70 transition duration-200 group-open:rotate-45">+</span>
            </summary>
            <ol className="pb-4">
              {toc.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block py-2 text-ink/70 transition hover:text-ink">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}

        {a.sections.map((s) => (
          // the section is named by the title alone, so the anchor's label doesn't end up in it
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={`group/s mt-16 scroll-mt-28 first-of-type:mt-0 max-lg:first-of-type:mt-12 lg:mt-20 ${prose}`}>
            <h2 className="relative">
              <span id={`${s.id}-h`}>{s.title}</span>
              {/* a link to share this section, in the margin on desktop (hover or focus) so it never wraps the title; touch has no hover */}
              <a
                href={`#${s.id}`}
                aria-label={w.linkTo(s.title)}
                className="absolute -left-6 top-0 hidden font-normal text-ink/30 no-underline opacity-0 lg:block transition hover:text-accent-text focus-visible:opacity-100 group-hover/s:opacity-100 print:hidden"
              >
                #
              </a>
            </h2>
            {s.body}
          </section>
        ))}

        {/* the notes: numbered as cited, each with the site it's on, and lit when a mark in the text jumps to it */}
        {a.sources?.length ? (
          <section id="sources" aria-labelledby="sources-h" className="mt-24 scroll-mt-28 border-t border-ink/15 pt-8">
            <h2 id="sources-h" className="font-heading text-[24px] leading-tight tracking-[-0.01em]">
              {w.sources}
            </h2>
            <ol className="mt-6 space-y-1 text-[14px] leading-relaxed">
              {a.sources.map((s, i) => (
                <li
                  key={s.url}
                  id={`source-${i + 1}`}
                  className="-mx-3 grid scroll-mt-28 grid-cols-[2rem_minmax(0,1fr)] rounded-lg px-3 py-2 transition-colors duration-500 target:bg-tint"
                >
                  <span className="tabular-nums text-ink/50">{i + 1}</span>
                  <span className="min-w-0">
                    <a href={s.url} rel="noopener noreferrer" className="text-ink underline decoration-ink/25 underline-offset-[3px] transition wrap-anywhere hover:text-accent-text hover:decoration-current">
                      {s.title}
                    </a>
                    <span className="block text-[13px] text-ink/70">
                      {s.publisher}
                      <span aria-hidden className="mx-1.5 text-ink/30">·</span>
                      {host(s.url)}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* what to read next: ruled, not boxed, so the titles carry it; the title leans the way the link goes */}
        {(prev || next) && (
          <nav aria-label={w.keepReading} className="mt-20 grid grid-cols-1 border-t border-ink/15 sm:grid-cols-2 print:hidden">
            {[prev, next].map(
              (n, i) =>
                n && (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`group flex flex-col py-6 max-sm:border-b max-sm:border-ink/10 ${i === 1 ? "sm:col-start-2 sm:items-end sm:pl-8 sm:text-right" : "sm:pr-8"}`}
                  >
                    <span className="block text-[13px] text-ink/70">{n.label}</span>
                    <span
                      className={`font-heading mt-2 block max-w-[24ch] text-[22px] leading-[1.2] tracking-[-0.01em] transition-transform duration-300 ${i === 1 ? "motion-safe:group-hover:translate-x-0.5" : "motion-safe:group-hover:-translate-x-0.5"}`}
                    >
                      <span className="draw-line">{keepLast(n.title)}</span>
                    </span>
                  </Link>
                ),
            )}
          </nav>
        )}
        <TryRayume className="mt-20 xl:hidden" />
      </div>

      {/* the rail: the guide's cover, then the call, held in view while you read */}
      <aside className="hidden xl:block print:hidden">
        <div className="sticky top-28 space-y-5">
          <div className="rounded-2xl bg-mist/60 p-3">
            <Cover slug={a.slug} className="shadow-card" />
          </div>
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <p className="font-heading text-[22px] leading-tight tracking-[-0.012em]">{w.tryTitle}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink/70">{w.tryBody}</p>
            <ButtonLink href="/signup" className="mt-4 w-full">
              {w.build}
            </ButtonLink>
          </div>
        </div>
      </aside>
      </div>
    </article>
  );
}

// the closing call to try Rayume, shared by every article and the resources index
export async function TryRayume({ className = "" }: { className?: string }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <aside aria-labelledby="try-h" className={`rounded-[20px] bg-surface px-6 py-8 shadow-card sm:px-10 sm:py-10 lg:flex lg:items-end lg:justify-between lg:gap-10 print:hidden ${className}`}>
      <div>
        <h2 id="try-h" className="font-heading max-w-[18ch] text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.08] tracking-[-0.02em]">
          {w.tryTitle}
        </h2>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-ink/70">{w.tryBody}</p>
      </div>
      <ButtonLink href="/signup" size="lg" className="mt-8 lg:mt-0">
        {w.build}
      </ButtonLink>
    </aside>
  );
}
