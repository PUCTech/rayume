import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import type { Article } from "./content";
import { Toc } from "./toc";
import { FollowGlow } from "./motion-article/follow-glow";
import { localize } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { day, words } from "./words";

export { day };

const serif = GeistSerifRegular.className;

// Tailwind Typography in the tokens (prose-rayume in globals.css), as on the legal pages: a plain, mature document
// quotes stay upright and use the marks the writing already has, so the plugin's own quote marks are off
export const prose =
  "prose prose-rayume max-w-none wrap-break-word prose-blockquote:font-normal prose-blockquote:not-italic [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none";

const btn = "inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-medium transition active:scale-[0.97]";
export const primary = `${btn} bg-accent-deep text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))]`;

type Crumb = { href: string; label: string };
type Neighbour = Crumb & { title: string };

// where the page sits, as links up to the resources index; the page itself isn't repeated
export async function Crumbs({ trail }: { trail: Crumb[] }) {
  const lang = await getLang();
  return (
    <nav aria-label={words[lang].crumbs} className="print:hidden">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-ink/55">
        {trail.map((t, i) => (
          <li key={t.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className="text-ink/30">/</span>}
            <Link href={localize(lang, t.href)} className="inline-flex min-h-11 items-center transition hover:text-ink">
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
    <article className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[14rem_1fr] lg:pt-24 print:block print:pt-0">
      <Toc items={toc} />

      <div className="min-w-0 max-w-[44rem]">
        <Crumbs trail={trail} />
        <h1 lang="en" className={`${serif} mt-2 text-[clamp(2.1rem,3.6vw,3rem)] leading-[1.05] tracking-[-0.03em]`}>{a.title}</h1>
        <p lang="en" className="mt-6 text-[19px] leading-[1.55] text-ink/75">{a.description}</p>
        <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink/55">
          <span>{w.by(a.author)}</span>
          <span>
            {w.updated} <time dateTime={a.updated}>{day(a.updated, lang)}</time>
          </span>
          <span>{w.minutes(a.minutes)}</span>
        </p>
        {w.english && <p className="mt-6 rounded-2xl bg-accent/10 px-4 py-3 text-sm text-accent-text">{w.english}</p>}

        {/* the side contents is desktop only, so smaller screens get it folded here */}
        {toc.length > 1 && (
          <details className="group mt-10 rounded-[28px] ring-1 ring-ink/10 lg:hidden print:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-6 font-medium [&::-webkit-details-marker]:hidden">
              {w.onPage}
              <span aria-hidden className="text-ink/45 transition group-open:rotate-45">+</span>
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
          <section key={s.id} id={s.id} lang="en" aria-labelledby={`${s.id}-h`} className={`group/s mt-12 scroll-mt-28 ${prose}`}>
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
          <section id="sources" aria-labelledby="sources-h" className="mt-16 scroll-mt-28 border-t border-ink/10 pt-8">
            <h2 id="sources-h" className="font-medium">
              {w.sources}
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink/70 marker:text-ink/45">
              {a.sources.map((s, i) => (
                <li key={s.url} id={`source-${i + 1}`} className="scroll-mt-28 rounded-lg pl-1 target:bg-accent/10">
                  <a href={s.url} rel="noopener noreferrer" className="font-medium text-accent-text underline underline-offset-2 wrap-anywhere">
                    {s.title}
                  </a>
                  , {s.publisher}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {(prev || next) && (
          <nav aria-label={w.keepReading} className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 print:hidden">
            {[prev, next].map(
              (n, i) =>
                n && (
                  <Link
                    key={n.href}
                    href={localize(lang, n.href)}
                    // the rule darkens on hover, and the title leans the way the link goes (back for previous, on for next)
                    className={`group border-t border-ink/15 pt-4 pb-2 transition hover:border-ink/40 ${i === 1 ? "sm:col-start-2 sm:text-right" : ""}`}
                  >
                    <span className="block text-sm text-ink/55">{n.label}</span>
                    <span
                      className={`mt-1 block font-medium transition-transform duration-300 group-hover:underline group-hover:underline-offset-4 ${i === 1 ? "motion-safe:group-hover:translate-x-1" : "motion-safe:group-hover:-translate-x-1"}`}
                    >
                      <span lang="en">{n.title}</span>
                    </span>
                  </Link>
                ),
            )}
          </nav>
        )}
        <TryRayume className="mt-10" />
      </div>
    </article>
  );
}

// the closing call to try Rayume, shared by every article and the resources index
export async function TryRayume({ className = "" }: { className?: string }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <aside aria-labelledby="try-h" data-theme="light" className={`relative overflow-hidden rounded-[28px] bg-ink px-6 py-12 text-white sm:px-10 print:hidden ${className}`}>
      <FollowGlow />
      <h2 id="try-h" className={`${serif} relative max-w-md text-[clamp(1.6rem,2.8vw,2.1rem)] leading-[1.1] tracking-[-0.02em]`}>
        {w.tryTitle}
      </h2>
      <p className="relative mt-4 max-w-md text-white/70">
        {w.tryBody}
      </p>
      <Link href={localize(lang, "/signup")} className={`${primary} relative mt-8`}>
        {w.build}
      </Link>
    </aside>
  );
}
