import type { ReactNode } from "react";
import Link from "next/link";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { primary, TryRayume } from "./article";
import { Cover } from "./cover";
import { ButtonLink, Container, keepLast } from "@/components/site";
import { day, words } from "./words";
import { rise } from "./motion/rise";
import "./motion/motion.css";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

// The resources index: one guide leads, big, with the page's one large cover; everything after it is the same ruled
// row under a heading on its left (IndexSection), the other guides with a small cover each, the blog in words alone.
// So there's one place to start and one way to read the rest, on any screen.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  const [first, ...rest] = guides[lang];
  return (
    <Container className="pb-20 pt-8 lg:pt-14">
      <header>
        <h1 className={`${rise} font-heading text-[clamp(2.75rem,5.5vw,4.5rem)] leading-[1] tracking-[-0.03em]`}>{w.resources}</h1>
        <p className={`${rise} mt-4 max-w-[54ch] text-[17px] leading-[1.55] text-ink/70 motion-safe:delay-100`}>{w.indexLead}</p>
      </header>

      {/* the lead: the guide the hunt starts with */}
      <article aria-labelledby="lead-h" className={`${rise} mt-10 motion-safe:delay-150 lg:mt-14`}>
        <Link href={`/resources/${first.slug}`} className="group grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-12 lg:items-center">
          <Cover slug={first.slug} priority sizes="(min-width: 1024px) 720px, 100vw" className="shadow-card transition-shadow duration-300 group-hover:shadow-float max-lg:aspect-[16/9] lg:order-last lg:col-span-7" />
          <span className="block lg:col-span-5 lg:pr-6">
            <span className="block text-[14px] text-ink/70">
              <span className="font-medium text-accent-text">{w.startHere}</span>
              <span aria-hidden className="mx-2 text-ink/30">·</span>
              {w.minutes(first.minutes)}
            </span>
            <h2 id="lead-h" className="font-heading mt-3 max-w-[18ch] text-[clamp(2.1rem,3.8vw,3.25rem)] leading-[1.04] tracking-[-0.022em]">
              {keepLast(first.title)}
            </h2>
            <span className="mt-4 block max-w-[44ch] text-[17px] leading-[1.55] text-ink/70">{first.description}</span>
            <span className={`${primary} mt-7`}>{w.readGuide}</span>
          </span>
        </Link>
      </article>

      {/* the other guides, in the order the hunt needs them */}
      <IndexSection id="rest-h" title={w.restTitle}>
        {rest.map((g) => (
          <IndexRow key={g.slug} href={`/resources/${g.slug}`} title={g.title} description={g.description} meta={w.minutes(g.minutes)} cover={g.slug} />
        ))}
      </IndexSection>

      {posts[lang].length > 0 && (
        <IndexSection id="blog-h" title={w.fromBlog} action={<ButtonLink href="/resources/blog" variant="secondary">{w.allPosts}</ButtonLink>}>
          {posts[lang].slice(0, 4).map((p) => (
            <IndexRow key={p.slug} href={`/resources/blog/${p.slug}`} title={p.title} description={p.description} meta={<time dateTime={p.updated}>{day(p.updated, lang)}</time>} />
          ))}
        </IndexSection>
      )}

      <TryRayume className="mt-20 lg:mt-28" />
    </Container>
  );
}

// a heading on the left from lg, staying in view beside its rows, over its rows below that
function IndexSection({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-20 grid grid-cols-1 gap-x-8 gap-y-6 lg:mt-28 lg:grid-cols-12">
      <div className="flex items-end justify-between gap-6 lg:col-span-4 lg:sticky lg:top-28 lg:flex-col lg:items-start lg:justify-start lg:self-start">
        <h2 id={id} className="font-heading max-w-[14ch] text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.08] tracking-[-0.02em]">
          {keepLast(title)}
        </h2>
        {action}
      </div>
      <ol className="divide-y divide-ink/10 border-y border-ink/10 lg:col-span-8">{children}</ol>
    </section>
  );
}

function IndexRow({ href, title, description, meta, cover }: { href: string; title: string; description: string; meta: ReactNode; cover?: string }) {
  return (
    <li>
      <Link href={href} className={`group grid items-start gap-x-4 py-6 sm:gap-x-7 ${cover ? "grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)]" : ""}`}>
        {cover && <Cover slug={cover} sizes="(min-width: 640px) 176px, 88px" className="shadow-card max-sm:mt-1 max-sm:aspect-square max-sm:rounded-xl" />}
        <span className="min-w-0">
          <span className="font-heading block max-w-[30ch] text-[21px] leading-[1.15] tracking-[-0.015em] sm:text-[25px]">
            <span className="draw-line">{keepLast(title)}</span>
          </span>
          <span className="mt-2 block max-w-[56ch] text-[15px] leading-relaxed text-ink/70">{description}</span>
          <span className="mt-2.5 block text-[13px] text-ink/70">{meta}</span>
        </span>
      </Link>
    </li>
  );
}
