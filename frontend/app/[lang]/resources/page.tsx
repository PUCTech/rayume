import Link from "next/link";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { Latest } from "./post-list";
import { primary, prose, TryRayume } from "./article";
import { Container, keepLast } from "@/components/site";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

const dot = <span aria-hidden className="mx-2 text-ink/30">·</span>;

// The resources index, laid out like a publication's front page, one rank per band: a quiet masthead; the first
// guide as the lead story (its title, dek, opening paragraphs and contents, on a wash); the other guides as a ruled
// table of contents in reading order; then the blog (no section at all until there is a post); then the call.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  const [first, ...rest] = guides[lang];
  const opening = first.sections[0];
  const meta = (g: typeof first) => [w.minutes(g.minutes), w.sectionsN(g.sections.length), ...(g.sources?.length ? [w.sourcesN(g.sources.length)] : [])];
  return (
    <div className="pb-24">
      {/* the masthead stays small, so the lead story is the biggest thing on the page */}
      <Container className="pt-16 lg:pt-24">
        <header className="flex flex-col gap-3 border-b border-ink/10 pb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h1 className={`${rise} font-heading text-[34px] leading-tight tracking-[-0.015em] sm:text-[40px]`}>{w.resources}</h1>
          <p className={`${rise} max-w-[52ch] text-[15px] leading-relaxed text-ink/70 motion-safe:delay-100 lg:pb-1.5`}>{w.indexLead}</p>
        </header>
      </Container>

      {/* the lead story: the guide the hunt starts with */}
      <article aria-labelledby="lead-h" className="mt-10 border-y border-ink/[0.06] bg-wash lg:mt-14">
        <Container className="py-14 lg:py-20">
          <p className={`${rise} text-[14px] text-ink/70 motion-safe:delay-150`}>
            <span className="font-medium text-accent-text">{w.startHere}</span>
            {meta(first).map((m) => (
              <span key={m}>
                {dot}
                {m}
              </span>
            ))}
          </p>
          <h2
            id="lead-h"
            className={`${rise} font-heading mt-4 max-w-[17ch] text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.025em] motion-safe:delay-150`}
          >
            <Link href={`/resources/${first.slug}`} className="transition hover:text-ink/80">
              {keepLast(first.title)}
            </Link>
          </h2>
          <p className={`${rise} mt-6 max-w-[46ch] text-[18px] leading-[1.55] text-ink/70 motion-safe:delay-200 sm:text-[20px]`}>{first.description}</p>

          <div className="mt-12 grid grid-cols-1 gap-12 border-t border-ink/10 pt-10 lg:mt-16 lg:grid-cols-12 lg:gap-8 lg:pt-12">
            {/* the opening, as written: the writing sells the guide better than a summary would. Capped and faded
                into the wash; source marks are hidden because their sources live on the guide's page */}
            <div className={`${rise} min-w-0 motion-safe:delay-300 lg:col-span-7`}>
              <div className="max-h-[26rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)] lg:max-h-[30rem]">
                <h3 className="font-heading text-[26px] leading-tight tracking-[-0.015em]">{opening.title}</h3>
                <div className={`${prose} mt-4 max-w-[62ch] [&_sup]:hidden`}>{opening.body}</div>
              </div>
              <Link href={`/resources/${first.slug}`} className={`${primary} mt-2`}>
                {w.readGuide}
              </Link>
            </div>

            {/* what's in it: the guide's own contents, each a way straight into that section */}
            <nav aria-labelledby="inside-h" className={`${rise} motion-safe:delay-500 lg:col-span-4 lg:col-start-9`}>
              <h3 id="inside-h" className="text-[14px] font-medium">
                {w.inThisGuide}
              </h3>
              <ol className="mt-4 border-t border-ink/10">
                {first.sections.map((s, i) => (
                  <li key={s.id}>
                    <Link
                      href={`/resources/${first.slug}#${s.id}`}
                      className="group grid min-h-11 grid-cols-[1.75rem_minmax(0,1fr)] items-baseline border-b border-ink/10 py-2.5 text-[14px] leading-snug"
                    >
                      <span aria-hidden className="tabular-nums text-ink/50 transition group-hover:text-accent-text">
                        {i + 1}
                      </span>
                      <span className="text-balance text-ink/80 transition group-hover:text-ink">
                        <span className="draw-line">{s.title}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              {first.sources?.length ? (
                <p className="mt-4 text-[13px] text-ink/70">
                  {w.sourcesN(first.sources.length)}
                  {dot}
                  {w.updated} <time dateTime={first.updated}>{day(first.updated, lang)}</time>
                </p>
              ) : null}
            </nav>
          </div>
        </Container>
      </article>

      {/* the other guides, in the order the hunt needs them: a ruled contents page, title and dek leading */}
      <Container className="mt-24 lg:mt-32">
        <section aria-labelledby="rest-h">
          <h2 id="rest-h" className="font-heading max-w-[20ch] text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em]">
            {w.restTitle}
          </h2>
          <ol className="mt-10 border-t border-ink/15 lg:mt-14">
            {rest.map((g, i) => (
              <li key={g.slug} className="border-b border-ink/10">
                <Link
                  href={`/resources/${g.slug}`}
                  className="group grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 py-8 sm:grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-12 lg:gap-x-8 lg:py-10"
                >
                  <span aria-hidden className="pt-1.5 text-[14px] tabular-nums text-ink/50 transition group-hover:text-accent-text lg:col-span-1">
                    {i + 2}
                  </span>
                  <span className="min-w-0 lg:col-span-6">
                    <span className="font-heading block max-w-[24ch] text-[24px] leading-[1.15] tracking-[-0.015em] sm:text-[28px]">
                      <span className="draw-line">{keepLast(g.title)}</span>
                    </span>
                  </span>
                  <span className="col-start-2 mt-3 min-w-0 lg:col-span-5 lg:col-start-8 lg:mt-1">
                    <span className="block max-w-[52ch] text-[15px] leading-relaxed text-ink/70">{g.description}</span>
                    <span className="mt-3 block text-[13px] text-ink/70">{meta(g).join(" · ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <Latest posts={posts[lang]} />

        <TryRayume className="mt-24 lg:mt-32" />
      </Container>
    </div>
  );
}
