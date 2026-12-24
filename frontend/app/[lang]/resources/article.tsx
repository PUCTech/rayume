import Link from "next/link";
import type { Article } from "./content";
import { Toc } from "./toc";
import { Cover } from "./cover";
import { StageCanvas } from "../(home)/stage-canvas";
import { ButtonLink, Container, buttonClass, pageTitle } from "@/components/site";
import { getLang } from "../server-lang";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import { JsonLd, articleLd } from "../json-ld";
import "./motion/motion.css";

export { day };

// Tailwind Typography in the tokens (prose-rayume in globals.css), as on the legal pages: a plain, mature document
// quotes stay upright and use the marks the writing already has, so the plugin's own quote marks are off
// Body at 17px (18 from lg) with a 1.75 line, so a line holds about 75 characters in the reading column. A quote
// that stands alone is set as a pull-quote: serif, larger, on a hairline, still upright (Geist Serif has no italic)
export const prose =
  "prose prose-rayume max-w-none wrap-break-word text-[17px] lg:text-[18px] prose-h2:font-heading prose-h2:text-[clamp(1.5rem,2.1vw,1.8rem)] prose-h2:font-normal prose-h2:leading-[1.12] prose-h2:tracking-[-0.018em] prose-h3:text-[1.05em] prose-h3:font-medium prose-blockquote:my-10 prose-blockquote:border-l prose-blockquote:border-ink/20 prose-blockquote:pl-6 prose-blockquote:font-heading prose-blockquote:text-[1.3em] prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:leading-[1.35] prose-blockquote:tracking-[-0.01em] prose-blockquote:text-ink prose-code:rounded-md prose-code:bg-ink/[0.05] prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[0.86em] prose-code:font-medium prose-code:before:content-none prose-code:after:content-none [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none";

export const primary = buttonClass({ size: "lg" });

// "www.harvard.edu/x" as "harvard.edu": where a source lives, so a reader can judge it before they click
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

type Crumb = { href: string; label: string };
// cover: the guide whose cover the link is set on
type Neighbour = Crumb & { title: string; cover?: string };

// where the page sits, as links up to the resources index; the page itself isn't repeated
export async function Crumbs({ trail }: { trail: Crumb[] }) {
  const lang = await getLang();
  return (
    <nav aria-label={words[lang].crumbs} className="print:hidden">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-ink/70">
        {trail.map((t, i) => (
          <li key={t.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className="opacity-50">/</span>}
            <Link href={t.href} className="inline-flex min-h-11 items-center transition hover:text-ink">
              {t.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

// One page for a guide or a blog post: header, sections, sources, what to read next, a call to try Rayume. A guide (art)
// opens on its cover, has its contents beside the text and ends on the next
// guide's cover. A post is words only, in one column.
export async function ArticlePage({ article: a, trail, prev, next, art = false }: { article: Article; trail: Crumb[]; prev?: Neighbour; next?: Neighbour; art?: boolean }) {
  const lang = await getLang();
  const w = words[lang];
  // a guide sits under /resources, a post under /resources/blog: the trail's last link is the page's parent
  const path = `${trail.at(-1)!.href}/${a.slug}`;
  const toc = [...a.sections.map((s) => ({ id: s.id, title: s.title })), ...(a.sources?.length ? [{ id: "sources", title: w.sources }] : [])];
  const dot = <span aria-hidden className="hidden opacity-40 sm:inline">·</span>;
  const byline = (
    <>
      <span>{w.by(a.author)}</span>
      {dot}
      <span>
        {w.updated} <time dateTime={a.updated}>{day(a.updated, lang)}</time>
      </span>
      {dot}
      <span>{w.minutes(a.minutes)}</span>
      {a.sources?.length ? (
        <>
          {dot}
          <a href="#sources" className="underline decoration-current/40 underline-offset-[3px] transition hover:decoration-current">
            {w.sourcesN(a.sources.length)}
          </a>
        </>
      ) : null}
    </>
  );

  return (
    <article className="print:block">
      <JsonLd data={articleLd(a, path, trail, lang)} />
      {art ? (
        // printed, the cover goes and the words stay
        <Container className="print:p-0">
          <header className="relative isolate rounded-2xl p-6 pb-[22rem] sm:p-10 sm:pb-[22rem] lg:min-h-[34rem] lg:p-14 lg:pr-[50%] print:min-h-0 print:p-0">
            <Cover wide slug={a.slug} className="-z-10 print:hidden" />
            <Crumbs trail={trail} />
            <h1 className={`${rise} ${pageTitle} mt-3 max-w-[18ch]`}>{a.title}</h1>
            <p className={`${rise} mt-5 max-w-[44ch] text-[17px] leading-[1.6] text-ink/80 motion-safe:delay-100 sm:text-[18px]`}>{a.description}</p>
            <p className={`${rise} mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink/80 motion-safe:delay-150`}>{byline}</p>
          </header>
        </Container>
      ) : (
        <header className="mx-auto box-content max-w-[44rem] px-5 pt-8 sm:px-8 lg:pt-12 print:p-0">
          <Crumbs trail={trail} />
          <h1 className={`${rise} ${pageTitle} mt-4 text-balance`}>{a.title}</h1>
          <p className={`${rise} mt-4 text-[18px] leading-[1.55] text-ink/70 motion-safe:delay-100`}>{a.description}</p>
          <p className={`${rise} mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink/10 pb-6 text-[14px] text-ink/70 motion-safe:delay-150`}>{byline}</p>
        </header>
      )}

      {/* the text is in the middle of the window; a guide's contents take the margin on its left */}
      <div className={`mt-10 px-5 sm:px-8 lg:mt-16 ${art ? "mx-auto max-w-7xl lg:grid lg:grid-cols-[minmax(11rem,1fr)_minmax(0,46rem)_minmax(0,1fr)] lg:gap-x-12" : ""}`}>
      {art && <Toc items={toc} minutes={a.minutes} />}

      {/* the reading column: about 75 characters a line at 18px (Geist's ch is narrower than its average letter,
          so the measure is in rem) */}
      <div className={`mx-auto w-full min-w-0 ${art ? "max-w-[46rem]" : "max-w-[44rem]"}`}>

        {/* the side contents is desktop only, so smaller screens get it folded here */}
        {art && toc.length > 1 && (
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
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={`group/s scroll-mt-28 first-of-type:mt-0 ${art ? "mt-16 max-lg:first-of-type:mt-12 lg:mt-24" : "mt-12 lg:mt-14"} ${prose} ${art ? "prose-h2:text-[clamp(1.8rem,3vw,2.6rem)] prose-h2:tracking-[-0.024em]" : ""}`}>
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
                  <span className="tabular-nums text-ink/70">{i + 1}</span>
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

        {/* the neighbours, as two plain lines; a guide's next one gets its cover below instead */}
        {(prev || (next && !next.cover)) && (
          <nav aria-label={w.keepReading} className="mt-20 divide-y divide-ink/10 border-y border-ink/10 print:hidden">
            {[!next?.cover && next, prev].map(
              (n) =>
                n && (
                  <Link key={n.href} href={n.href} className="grid min-h-14 grid-cols-1 items-baseline gap-x-6 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <span className="text-[13px] text-ink/70">{n.label}</span>
                    <span className="text-[16px] leading-snug">
                      <span className="draw-line">{n.title}</span>
                    </span>
                  </Link>
                ),
            )}
          </nav>
        )}
        {!next?.cover && <TryRayume className="mt-16" />}
      </div>
      </div>

      {next?.cover && (
        <Container className="mt-20 lg:mt-28 print:hidden">
          <Link href={next.href} className="group relative isolate block min-h-[24rem] rounded-2xl p-6 pb-[22rem] outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-text sm:p-10 sm:pb-[22rem] lg:min-h-[28rem] lg:p-14 lg:pr-[50%]">
            <Cover wide slug={next.cover} className="-z-10" />
            <span className="text-[15px] text-ink/80">{next.label}</span>
            <span className="font-heading mt-3 block max-w-[18ch] text-balance text-[28px] leading-[1.14] tracking-[-0.03em] md:text-[40px] md:leading-[1.1]">
              <span className="draw-line">{next.title}</span>
            </span>
          </Link>
          <TryRayume className="mt-6" />
        </Container>
      )}
    </article>
  );
}

// the closing call to try Rayume, shared by every article and the resources index
export async function TryRayume({ className = "" }: { className?: string }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <aside aria-labelledby="try-h" className={`relative isolate overflow-hidden rounded-2xl border border-ink/10 px-6 pb-52 pt-8 sm:px-10 sm:pt-10 print:hidden ${className}`}>
      <StageCanvas piece="field" className="absolute inset-x-0 bottom-0 -z-10 h-72 w-full [mask-image:linear-gradient(transparent,black_45%)]" />
      <div>
        <h2 id="try-h" className="font-heading max-w-[18ch] text-[28px] leading-[1.14] tracking-[-0.03em] md:text-[40px] md:leading-[1.1]">
          {w.tryTitle}
        </h2>
        <p className="mt-3 max-w-[46ch] text-[16px] leading-[1.55] text-ink/75">{w.tryBody}</p>
      </div>
      <ButtonLink href="/signup" size="lg" className="mt-6">
        {w.build}
      </ButtonLink>
    </aside>
  );
}
