import Link from "next/link";
import type { Article } from "./content";
import { Toc } from "./toc";
import { ButtonLink, keepLast } from "@/components/site";
import { getLang } from "../server-lang";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";

export { day };


// Tailwind Typography in the tokens (prose-rayume in globals.css), as on the legal pages: a plain, mature document
// quotes stay upright and use the marks the writing already has, so the plugin's own quote marks are off
export const prose =
  "prose prose-rayume max-w-none wrap-break-word prose-h2:font-heading prose-h2:text-[clamp(1.6rem,2.4vw,2rem)] prose-h2:font-normal prose-h2:leading-[1.12] prose-h2:tracking-[-0.018em] prose-h3:text-[17px] prose-h3:font-medium prose-blockquote:font-normal prose-blockquote:not-italic [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none";

import { buttonClass } from "@/components/site";
export const primary = buttonClass({ size: "lg" });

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
    <article className="mx-auto max-w-6xl px-5 pb-24 pt-16 sm:px-8 lg:pt-24 print:block print:pt-0">
      {/* the header spans the page, so a long title sets in a wide measure; the reading column starts under it */}
      <header className="max-w-[46rem] lg:ml-[calc(13rem+4rem)]">
        <Crumbs trail={trail} />
        <h1 className={`${rise} font-heading mt-3 max-w-[20ch] text-[clamp(2.4rem,4.6vw,3.6rem)] leading-[1.04] tracking-[-0.025em]`}>{keepLast(a.title)}</h1>
        <p className={`${rise} mt-6 max-w-[52ch] text-[18px] leading-[1.6] text-ink/70 motion-safe:delay-100 sm:text-[19px]`}>{a.description}</p>
        <p className={`${rise} mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink/10 pt-5 text-[14px] text-ink/70 motion-safe:delay-150`}>
          <span>{w.by(a.author)}</span>
          <span aria-hidden className="hidden text-ink/30 sm:inline">·</span>
          <span>
            {w.updated} <time dateTime={a.updated}>{day(a.updated, lang)}</time>
          </span>
          <span aria-hidden className="hidden text-ink/30 sm:inline">·</span>
          <span>{w.minutes(a.minutes)}</span>
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-16 lg:mt-14 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <Toc items={toc} />

      <div className="min-w-0 max-w-[42rem]">

        {/* the side contents is desktop only, so smaller screens get it folded here */}
        {toc.length > 1 && (
          <details className="group rounded-2xl bg-surface shadow-card lg:hidden print:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-6 font-medium [&::-webkit-details-marker]:hidden">
              {w.onPage}
              <span aria-hidden className="text-ink/70 transition duration-200 group-open:rotate-45">+</span>
            </summary>
            <ol className="px-6 pb-4 text-[15px]">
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
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={`group/s mt-14 scroll-mt-28 first-of-type:mt-0 max-lg:first-of-type:mt-12 ${prose}`}>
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

        {a.sources?.length ? (
          <section id="sources" aria-labelledby="sources-h" className="mt-20 scroll-mt-28 border-t border-ink/10 pt-8">
            <h2 id="sources-h" className="font-heading text-[22px] leading-tight tracking-[-0.01em]">
              {w.sources}
            </h2>
            <ol className="mt-5 list-decimal space-y-2.5 pl-5 text-[14px] leading-relaxed text-ink/70 marker:tabular-nums marker:text-ink/50">
              {a.sources.map((s, i) => (
                <li key={s.url} id={`source-${i + 1}`} className="scroll-mt-28 rounded-lg pl-1 target:bg-accent/10">
                  <a href={s.url} rel="noopener noreferrer" className="font-medium text-ink underline decoration-ink/25 underline-offset-[3px] transition wrap-anywhere hover:text-accent-text hover:decoration-current">
                    {s.title}
                  </a>
                  , {s.publisher}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {(prev || next) && (
          <nav aria-label={w.keepReading} className="mt-16 grid grid-cols-1 gap-3 sm:grid-cols-2 print:hidden">
            {[prev, next].map(
              (n, i) =>
                n && (
                  <Link
                    key={n.href}
                    href={n.href}
                    // the rule darkens on hover, and the title leans the way the link goes (back for previous, on for next)
                    className={`group flex min-h-28 flex-col rounded-2xl bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-px hover:shadow-float active:scale-[0.99] ${i === 1 ? "sm:col-start-2 sm:items-end sm:text-right" : ""}`}
                  >
                    <span className="block text-[13px] text-ink/70">{n.label}</span>
                    <span
                      className={`font-heading mt-auto block max-w-[28ch] pt-3 text-[19px] leading-snug tracking-[-0.01em] transition-transform duration-300 ${i === 1 ? "motion-safe:group-hover:translate-x-0.5" : "motion-safe:group-hover:-translate-x-0.5"}`}
                    >
                      <span className="draw-line">{keepLast(n.title)}</span>
                    </span>
                  </Link>
                ),
            )}
          </nav>
        )}
        <TryRayume className="mt-16" />
      </div>
      </div>
    </article>
  );
}

// the closing call to try Rayume, shared by every article and the resources index
export async function TryRayume({ className = "" }: { className?: string }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <aside aria-labelledby="try-h" className={`rounded-[20px] bg-surface px-6 py-10 shadow-card sm:px-10 sm:py-12 lg:flex lg:items-end lg:justify-between lg:gap-10 print:hidden ${className}`}>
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
