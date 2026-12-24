import Link from "next/link";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { TryRayume } from "./article";
import { PageSky } from "../page-sky";
import { checks } from "./checks";
import { Path } from "./path";
import { Phrases } from "./phrases";
import { List } from "./post-list";
import { ButtonLink, Container, pageTitle } from "@/components/site";
import { words } from "./words";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

// The resources index: every guide as one numbered path, words to copy, then the newest posts by date.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  return (
    <div className="relative isolate">
    <PageSky />
    <Container className="pb-20 pt-4 lg:pt-8">
      <h1 className={`${pageTitle} max-w-[16ch]`}>{w.title}</h1>
      <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-ink/80 sm:text-[18px]">{w.lead}</p>
      <nav aria-label={w.now} className="mb-8 mt-6 flex flex-wrap items-center gap-2 lg:mb-10">
        <span aria-hidden className="mr-2 text-[15px] text-ink/80 max-sm:w-full">{w.now}</span>
        {w.starts.map(([label, href]) => (
          <Link key={href} href={href} className="inline-flex min-h-10 items-center rounded-full bg-surface px-4 text-[15px] font-medium shadow-card transition hover:text-accent-text active:scale-[0.98] pointer-coarse:min-h-11">
            {label}
          </Link>
        ))}
      </nav>
      <Path guides={guides[lang].map((g) => ({ slug: g.slug, title: g.title, meta: w.minutes(g.minutes), checks: checks(g) }))} />
      <Phrases />
      <section aria-labelledby="blog-h" className="mt-24 lg:mt-36">
        <div className="flex items-center justify-between gap-6 pb-6">
          <h2 id="blog-h" className="font-heading text-[28px] leading-[1.14] tracking-[-0.03em] md:text-[40px]">
            {w.blog}
          </h2>
          <ButtonLink href="/resources/blog" variant="secondary">
            {w.readBlog}
          </ButtonLink>
        </div>
        {/* the newest; older posts are on the blog */}
        <List items={posts[lang].slice(0, 5).map((p) => ({ slug: p.slug, title: p.title, updated: p.updated, href: `/resources/blog/${p.slug}` }))} />
      </section>
      <TryRayume className="mt-20 lg:mt-28" />
    </Container>
    </div>
  );
}
