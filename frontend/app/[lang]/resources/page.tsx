import Link from "next/link";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { Latest } from "./post-list";
import { primary, prose, TryRayume } from "./article";
import { keepLast } from "@/components/site";
import { words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});


// The resources index: the first guide's opening beside the list of every guide, then the newest posts
// (no blog section at all until there is a post), then the call to try Rayume.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  const first = guides[lang][0];
  // the opening the preview shows; the rest fades out
  const opening = first.sections.slice(0, 2);
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-16 sm:px-8 lg:pt-24">
      <header className="grid grid-cols-1 gap-5 border-b border-ink/10 pb-10 lg:grid-cols-12 lg:gap-8 lg:pb-14">
        <h1 className={`${rise} font-heading text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.025em] lg:col-span-7`}>
          {w.resources}
        </h1>
        <p className={`${rise} max-w-[46ch] text-[17px] leading-[1.6] text-ink/70 motion-safe:delay-150 sm:text-[18px] lg:col-span-5 lg:col-start-8 lg:self-end`}>
          {w.indexLead}
        </p>
      </header>

      {/* phone: the preview, then the list; desktop: the list as a sticky sidebar left of the preview */}
      <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-16 lg:mt-16 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* the guides are read in order, so the page opens on the first one: its header and opening, fading out
            into the link to read on */}
        <article aria-labelledby="first-h" className="min-w-0 lg:col-start-2 lg:row-start-1">
          <p className={`${rise} text-[14px] text-ink/70 motion-safe:delay-200`}>
            <span className="font-medium text-accent-text">{w.startHere}</span>
            <span aria-hidden className="mx-2 text-ink/30">·</span>
            {w.minutes(first.minutes)}
          </p>
          <h2 id="first-h" className={`font-heading ${rise} mt-3 max-w-[20ch] text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em] motion-safe:delay-200`}>
            <Link href={`/resources/${first.slug}`} className="transition hover:text-ink/80">
              {keepLast(first.title)}
            </Link>
          </h2>
          <p className={`${rise} mt-5 max-w-[52ch] text-[17px] leading-[1.6] text-ink/70 motion-safe:delay-300`}>{first.description}</p>
          {/* the opening sections, capped and masked into the paper; source marks are hidden because the sources
              they point to live on the guide's own page */}
          <div
            className={`${rise} mt-10 max-h-[30rem] max-w-[42rem] overflow-hidden border-t border-ink/10 pt-8 [mask-image:linear-gradient(to_bottom,black_50%,transparent)] motion-safe:delay-300 lg:max-h-[36rem]`}
          >
            {opening.map((sec, k) => (
              <section key={sec.id} aria-labelledby={`${sec.id}-h`} className={k ? "mt-12" : ""}>
                <h3 id={`${sec.id}-h`} className="font-heading text-[26px] leading-tight tracking-[-0.015em]">
                  {sec.title}
                </h3>
                <div className={`${prose} mt-3 [&_sup]:hidden`}>{sec.body}</div>
              </section>
            ))}
          </div>
          <Link href={`/resources/${first.slug}`} className={`${primary} mt-2`}>
            {w.readGuide}
          </Link>
        </article>

        <nav aria-labelledby="guides-h" className="lg:sticky lg:top-28 lg:col-start-1 lg:row-start-1 lg:self-start">
          <h2 id="guides-h" className="font-heading text-[22px] leading-tight tracking-[-0.01em]">
            {w.allGuides}
          </h2>
          <ol className="mt-4 border-t border-ink/10">
            {guides[lang].map((g, i) => (
              // staggered in on load, in reading order
              <li key={g.slug} className={`${rise} border-b border-ink/10`} style={{ animationDelay: `${300 + i * 70}ms` }}>
                {/* hover or focus: a mist panel settles behind the row, the number steps forward, the title
                    underlines. The previewed guide keeps its panel */}
                <Link
                  href={`/resources/${g.slug}`}
                  aria-current={i === 0 ? "true" : undefined}
                  className={`group relative isolate grid min-h-11 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 py-3.5 before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-xl before:bg-ink/[0.04] before:transition-opacity before:duration-200 hover:before:opacity-100 focus-visible:before:opacity-100 motion-reduce:before:transition-none ${i === 0 ? "" : "before:opacity-0"}`}
                >
                  <span aria-hidden className="pt-px text-[13px] tabular-nums text-ink/50 transition duration-200 group-hover:text-accent-text motion-safe:group-hover:translate-x-0.5">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-balance text-[15px] font-medium leading-snug">
                      <span className="draw-line">{keepLast(g.title)}</span>
                    </span>
                    <span className="mt-1 block text-[13px] text-ink/70">{w.minutes(g.minutes)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <Latest posts={posts[lang]} />

      <TryRayume className="mt-24 lg:mt-32" />
    </div>
  );
}
