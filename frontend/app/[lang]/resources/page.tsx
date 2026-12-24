import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { TryRayume } from "./article";
import { PageSky } from "../page-sky";
import { Shelf } from "./shelf";
import { List } from "./post-list";
import { ButtonLink, Container, pageTitle } from "@/components/site";
import { words } from "./words";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

// The resources index: every guide, in job-hunt order, then the newest posts by date.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  return (
    <div className="relative isolate">
    <PageSky />
    <Container className="pb-20 pt-4 lg:pt-8">
      <h1 className={pageTitle}>{w.resources}</h1>
      <p className="mb-8 mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px] lg:mb-10">{w.lead}</p>
      <Shelf read={w.readGuide} guides={guides[lang].map((g) => ({ slug: g.slug, title: g.title, description: g.description, meta: w.minutes(g.minutes) }))} />
      <section aria-labelledby="blog-h" className="mt-20 lg:mt-28">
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
