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
      <header className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <Crumbs trail={[{ href: "/resources", label: w.resources }]} />
          <h1 className={`font-heading ${rise} mt-2 text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.025em]`}>{w.blog}</h1>
        </div>
        <p className={`${rise} max-w-[46ch] text-[17px] leading-[1.6] text-ink/70 motion-safe:delay-150 sm:text-[18px] lg:col-span-5 lg:col-start-8 lg:self-end`}>
          {w.blogLead}
        </p>
      </header>

      {posts[lang].length > 0 && (
        <div className="mt-12 lg:mt-16">
          <PostList posts={posts[lang]} />
        </div>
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
