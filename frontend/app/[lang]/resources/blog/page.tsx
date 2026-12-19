import Link from "next/link";
import { shareIn } from "../../share";
import { getLang } from "../../server-lang";
import { words } from "../words";
import { guides } from "../articles";
import { posts } from "../posts";
import { PostList } from "../post-list";
import { Crumbs } from "../article";
import { rise } from "../motion/rise";
import "../motion/motion.css";


export const generateMetadata = shareIn({
  en: ["Blog · Rayume", "Notes from the Rayume team on resumes, applicant tracking systems and getting hired for your first tech job."],
  "pt-BR": ["Blog · Rayume", "Notas do time do Rayume sobre currículos, sistemas de recrutamento (ATS) e como conseguir o primeiro emprego em tecnologia."],
});

export default async function Blog() {
  const lang = await getLang();
  const w = words[lang];
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-16 sm:px-8 lg:pt-24">
      {/* the same small masthead as the index, so the posts' own titles lead */}
      <header className="flex flex-col gap-3 pb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div>
          <Crumbs trail={[{ href: "/resources", label: w.resources }]} />
          <h1 className={`font-heading ${rise} text-[34px] leading-tight tracking-[-0.015em] sm:text-[40px]`}>{w.blog}</h1>
        </div>
        <p className={`${rise} max-w-[52ch] text-[15px] leading-relaxed text-ink/70 motion-safe:delay-100 lg:pb-1.5`}>{w.blogLead}</p>
      </header>

      {posts[lang].length > 0 && (
        <PostList posts={posts[lang]} />
      )}

      {/* the way back to the long-form half of resources; with no posts yet it is the whole page */}
      <section aria-labelledby="guides-h" className="mt-20 grid grid-cols-1 gap-6 border-t border-ink/10 pt-10 lg:mt-28 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <h2 id="guides-h" className="font-heading max-w-[16ch] text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.08] tracking-[-0.02em]">
            {posts[lang].length ? w.startGuides : w.noPosts}
          </h2>
          {!posts[lang].length && <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-ink/70">{w.beingWritten}</p>}
        </div>
        <ol className="divide-y divide-ink/10 border-y border-ink/10 lg:col-span-8">
          {guides[lang].map((g, i) => (
            <li key={g.slug}>
              <Link href={`/resources/${g.slug}`} className="group grid min-h-14 grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-4 transition">
                <span aria-hidden className="text-[13px] tabular-nums text-ink/50 transition group-hover:text-accent-text">
                  {i + 1}
                </span>
                <span className="text-[16px] font-medium leading-snug">
                  <span className="draw-line">{g.title}</span>
                </span>
                <span className="whitespace-nowrap text-[13px] text-ink/70">{w.minutes(g.minutes)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
