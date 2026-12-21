import Link from "next/link";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { Latest } from "./post-list";
import { primary, TryRayume } from "./article";
import { Cover } from "./cover";
import { Container, keepLast } from "@/components/site";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

const dot = <span aria-hidden className="mx-2 text-ink/30">·</span>;

// The resources index, dense like a good magazine's contents page: a one-line masthead; the first guide as the
// lead, a wide card with its cover, title, dek and the whole contents at a glance; the other guides as a grid of
// cover cards in reading order; then the blog and the call. The covers (cover.tsx) are drawn per guide in code.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  const [first, ...rest] = guides[lang];
  const meta = (g: typeof first) => [w.minutes(g.minutes), w.sectionsN(g.sections.length), ...(g.sources?.length ? [w.sourcesN(g.sources.length)] : [])];
  return (
    <Container className="pb-20 pt-8 lg:pt-12">
      <header className="flex flex-col gap-3 pb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <h1 className={`${rise} font-heading text-[clamp(2.4rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.025em]`}>{w.resources}</h1>
        <p className={`${rise} max-w-[52ch] text-[16px] leading-[1.55] text-ink/70 motion-safe:delay-100 lg:pb-1.5`}>{w.indexLead}</p>
      </header>

      {/* the lead: the guide the hunt starts with */}
      <article aria-labelledby="lead-h" className={`${rise} grid grid-cols-1 overflow-hidden rounded-[20px] bg-surface shadow-card motion-safe:delay-150 lg:grid-cols-12`}>
        <Link href={`/resources/${first.slug}`} tabIndex={-1} aria-hidden className="block border-ink/10 max-lg:border-b lg:col-span-5 lg:border-r">
          <Cover slug={first.slug} tall priority className="aspect-[32/22] rounded-none lg:aspect-auto lg:h-full" />
        </Link>
        <div className="flex flex-col p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <p className="text-[14px] text-ink/70">
            <span className="font-medium text-accent-text">{w.startHere}</span>
            {meta(first).map((m) => (
              <span key={m} className="whitespace-nowrap">
                {dot}
                {m}
              </span>
            ))}
          </p>
          <h2 id="lead-h" className="font-heading mt-3 max-w-[18ch] text-[clamp(2rem,3.6vw,3rem)] leading-[1.04] tracking-[-0.022em]">
            <Link href={`/resources/${first.slug}`} className="transition hover:text-ink/80">
              {keepLast(first.title)}
            </Link>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.55] text-ink/70">{first.description}</p>

          {/* the whole contents, two columns, each a way straight into that section */}
          <nav aria-labelledby="inside-h" className="mt-6 border-t border-ink/10 pt-5">
            <h3 id="inside-h" className="sr-only">
              {w.inThisGuide}
            </h3>
            <ol className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {first.sections.map((s, i) => (
                <li key={s.id}>
                  <Link href={`/resources/${first.slug}#${s.id}`} className="group grid min-h-10 grid-cols-[1.5rem_minmax(0,1fr)] items-baseline py-1.5 text-[14px] leading-snug">
                    <span aria-hidden className="tabular-nums text-ink/50 transition group-hover:text-accent-text">
                      {i + 1}
                    </span>
                    <span className="text-ink/80 transition group-hover:text-ink">
                      <span className="draw-line">{s.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-6">
            <Link href={`/resources/${first.slug}`} className={primary}>
              {w.readGuide}
            </Link>
            {first.sources?.length ? (
              <p className="text-[13px] text-ink/70">
                {w.updated} <time dateTime={first.updated}>{day(first.updated, lang)}</time>
              </p>
            ) : null}
          </div>
        </div>
      </article>

      {/* the other guides, in the order the hunt needs them */}
      <section aria-labelledby="rest-h" className="mt-16 lg:mt-20">
        <h2 id="rest-h" className="font-heading text-[clamp(1.75rem,2.8vw,2.25rem)] leading-[1.08] tracking-[-0.02em]">
          {w.restTitle}
        </h2>
        <ol className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-8 lg:grid-cols-6">
          {rest.map((g, i) => (
            <li key={g.slug} className={`${i < 3 ? "lg:col-span-2" : "lg:col-span-3"} ${i === rest.length - 1 && rest.length % 2 ? "sm:max-lg:col-span-2" : ""}`}>
              <Link
                href={`/resources/${g.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-float"
              >
                <span className="block border-b border-ink/10">
                  <Cover slug={g.slug} className="rounded-none" />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-[13px] tabular-nums text-ink/60">
                    {i + 2}
                    {dot}
                    {meta(g).join(" · ")}
                  </span>
                  <span className="font-heading mt-2 block text-[22px] leading-[1.15] tracking-[-0.012em]">
                    <span className="draw-line">{keepLast(g.title)}</span>
                  </span>
                  <span className="mt-2 block text-[14px] leading-relaxed text-ink/70">{g.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <Latest posts={posts[lang]} />

      <TryRayume className="mt-16 lg:mt-20" />
    </Container>
  );
}
