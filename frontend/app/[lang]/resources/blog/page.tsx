import { shareIn } from "../../share";
import { getLang } from "../../server-lang";
import { words } from "../words";
import { posts } from "../posts";
import { List } from "../post-list";
import { Crumbs } from "../article";
import { Cover } from "../cover";
import { rise } from "../motion/rise";
import { Container, pageTitle } from "@/components/site";


export const generateMetadata = shareIn({
  en: ["Blog · Rayume", "Notes from the Rayume team on resumes, applicant tracking systems and getting hired for your first tech job."],
  "pt-BR": ["Blog · Rayume", "Notas do time do Rayume sobre currículos, sistemas de recrutamento (ATS) e como conseguir o primeiro emprego em tecnologia."],
});

// A small place for the title, then the posts by date.
export default async function Blog() {
  const lang = await getLang();
  const w = words[lang];
  return (
    <Container className="pb-20">
      <header className="relative isolate rounded-[32px] p-6 pb-44 sm:min-h-[22rem] sm:p-10 lg:p-14">
        <Cover slug="blog" words ray="bottom-0 right-3 w-40 sm:right-[8%] sm:w-64" className="-z-10" />
        <Crumbs trail={[{ href: "/resources", label: w.resources }]} />
        <h1 className={`${pageTitle} ${rise} mt-1`}>{w.blog}</h1>
        <p className={`${rise} mt-4 max-w-[42ch] text-[17px] leading-[1.6] text-ink/80 motion-safe:delay-100 sm:text-[18px]`}>{w.blogLead}</p>
      </header>
      <div className="mt-12 lg:mt-16">
        <List items={posts[lang].map((p) => ({ slug: p.slug, title: p.title, description: p.description, updated: p.updated, href: `/resources/blog/${p.slug}` }))} />
      </div>
    </Container>
  );
}
