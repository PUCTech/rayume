import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { guides } from "./articles";
import { posts } from "./posts";
import { TryRayume } from "./article";
import { Shelf } from "./shelf";
import { List } from "./post-list";
import { ButtonLink, Container } from "@/components/site";
import { words } from "./words";
import { underNav } from "./under-nav";


export const generateMetadata = shareIn({
  en: ["Resources · Rayume", "Free guides for your first tech job: writing the resume, getting it past applicant tracking systems, and preparing for the interview."],
  "pt-BR": ["Conteúdos · Rayume", "Guias gratuitos para o seu primeiro emprego em tecnologia: escrever o currículo, passar pelos sistemas de recrutamento (ATS) e se preparar para a entrevista."],
});

const onShelf = 5;

// The resources index: the first five guides fill the window (Shelf), and everything else is a plain list by date right
// under them, its first lines already on the first screen, so the whole of it is seen at once.
export default async function ResourcesIndex() {
  const lang = await getLang();
  const w = words[lang];
  const rest = [
    ...guides[lang].slice(onShelf).map((g) => ({ slug: g.slug, title: g.title, updated: g.updated, href: `/resources/${g.slug}`, kind: w.guide })),
    ...posts[lang].map((p) => ({ slug: p.slug, title: p.title, updated: p.updated, href: `/resources/blog/${p.slug}`, kind: w.post })),
  ].sort((a, b) => b.updated.localeCompare(a.updated));
  return (
    <div className={`${underNav} pb-20`}>
      <h1 className="sr-only">{w.resources}</h1>
      <Shelf read={w.readGuide} guides={guides[lang].slice(0, onShelf).map((g) => ({ slug: g.slug, title: g.title, description: g.description, meta: w.minutes(g.minutes) }))} />
      <section aria-labelledby="rest-h" className="px-5 pt-5 sm:px-8">
        <div className="flex items-center justify-between gap-6 pb-3">
          <h2 id="rest-h" className="text-[17px] font-medium">
            {w.rest}
          </h2>
          <ButtonLink href="/resources/blog" variant="secondary">
            {w.blog}
          </ButtonLink>
        </div>
        {/* the ten newest; older posts are on the blog */}
        <List items={rest.slice(0, 10)} />
      </section>
      <Container>
        <TryRayume className="mt-20 lg:mt-28" />
      </Container>
    </div>
  );
}
