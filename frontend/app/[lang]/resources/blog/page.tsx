import { shareIn } from "../../share";
import { getLang } from "../../server-lang";
import { words } from "../words";
import { posts } from "../posts";
import { List } from "../post-list";
import { Crumbs } from "../article";
import { rise } from "../motion/rise";


export const generateMetadata = shareIn({
  en: ["Blog · Rayume", "Notes from the Rayume team on resumes, applicant tracking systems and getting hired for your first tech job."],
  "pt-BR": ["Blog · Rayume", "Notas do time do Rayume sobre currículos, sistemas de recrutamento (ATS) e como conseguir o primeiro emprego em tecnologia."],
});

// The blog is words only: a title, a line about it, and the posts by date.
export default async function Blog() {
  const lang = await getLang();
  const w = words[lang];
  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <Crumbs trail={[{ href: "/resources", label: w.resources }]} />
      <h1 className={`font-heading ${rise} mt-1 text-[34px] leading-tight tracking-[-0.015em] sm:text-[40px]`}>{w.blog}</h1>
      <p className={`${rise} mb-10 mt-2 max-w-[56ch] text-[16px] leading-relaxed text-ink/70 motion-safe:delay-100`}>{w.blogLead}</p>
      <List items={posts[lang].map((p) => ({ slug: p.slug, title: p.title, description: p.description, updated: p.updated, href: `/resources/blog/${p.slug}` }))} />
    </div>
  );
}
