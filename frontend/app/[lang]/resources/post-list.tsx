import Link from "next/link";
import type { Article } from "./content";
import { getLang } from "../server-lang";
import { day, words } from "./words";
import { Cover } from "./cover";
import { Tilt } from "./motion/tilt";
import "./motion/motion.css";
import { buttonClass, keepLast } from "@/components/site";

// a cover rises off the page with its link's hover or focus (the tilt itself is in motion/tilt.tsx)
const lift = "transition-[translate,box-shadow] duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-focus-visible:-translate-y-1 group-hover:shadow-float";

// The blog as a ruled list, text first: date, then the title and dek, with the cover as a small plate beside them
// from sm (a phone gives the words the whole width).
export async function PostList({ posts }: { posts: Article[] }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <ul className={"divide-y divide-ink/10 border-y border-ink/10"}>
      {posts.map((p, i) => (
        <li key={p.slug}>
          <Link
            href={`/resources/blog/${p.slug}`}
            className="group grid grid-cols-1 gap-x-5 py-8 sm:grid-cols-[9rem_minmax(0,1fr)_12rem] sm:gap-x-8 lg:grid-cols-[11rem_minmax(0,1fr)_15rem] lg:py-10"
          >
            <time dateTime={p.updated} className="text-[13px] text-ink/70 sm:pt-2">
              {day(p.updated, lang)}
            </time>
            <span className="mt-2 min-w-0 sm:mt-0">
              <span className="font-heading block max-w-[28ch] text-[22px] leading-[1.15] tracking-[-0.015em] sm:text-[26px]">
                <span className="draw-line">{keepLast(p.title)}</span>
              </span>
              <span className="mt-2.5 block max-w-[56ch] text-[15px] leading-relaxed text-ink/70">{p.description}</span>
              <span className="mt-3 block text-[13px] text-ink/70">
                {[w.minutes(p.minutes), ...(p.sources?.length ? [w.sourcesN(p.sources.length)] : [])].join(" · ")}
              </span>
            </span>
            <Tilt className={`self-start shadow-card max-sm:hidden ${lift}`}>
              <Cover slug={p.slug} priority={i === 0} />
            </Tilt>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// the index's blog section: the newest post leads in words with its cover beside it, the next three in a row of
// columns under it; nothing without posts
export async function Latest({ posts }: { posts: Article[] }) {
  const lang = await getLang();
  const w = words[lang];
  const [lead, ...more] = posts;
  const rest = more.slice(0, 3);
  if (!lead) return null;
  return (
    <section aria-labelledby="blog-h" className="mt-16 lg:mt-20">
      <div className="flex items-end justify-between gap-6">
        <h2 id="blog-h" className="font-heading text-[clamp(1.75rem,2.8vw,2.25rem)] leading-[1.08] tracking-[-0.02em]">
          {w.fromBlog}
        </h2>
        <Link href={"/resources/blog"} className={buttonClass({ variant: "secondary" })}>
          {w.allPosts}
        </Link>
      </div>
      <Link
        href={`/resources/blog/${lead.slug}`}
        className="group mt-6 grid grid-cols-1 gap-8 border-t border-ink/15 pt-6 lg:mt-8 lg:grid-cols-12 lg:gap-8 lg:pt-8"
      >
        <span className="min-w-0 lg:col-span-7">
          <span className="block text-[13px] text-ink/70">
            <time dateTime={lead.updated}>{day(lead.updated, lang)}</time>
            <span aria-hidden className="mx-2 text-ink/30">·</span>
            {w.minutes(lead.minutes)}
          </span>
          <span className="font-heading mt-3 block max-w-[22ch] text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.08] tracking-[-0.02em]">
            <span className="draw-line">{keepLast(lead.title)}</span>
          </span>
          <span className="mt-4 block max-w-[52ch] text-[17px] leading-[1.6] text-ink/70">{lead.description}</span>
        </span>
        <Tilt className={`max-w-[26rem] self-start shadow-card lg:col-span-4 lg:col-start-9 lg:max-w-none ${lift}`}>
          <Cover slug={lead.slug} />
        </Tilt>
      </Link>
      {rest.length > 0 && (
        <ul className="mt-8 grid grid-cols-1 divide-y divide-ink/10 border-t border-ink/10 lg:mt-10 lg:grid-cols-3 lg:gap-8 lg:divide-y-0">
          {rest.map((p) => (
            <li key={p.slug} className="lg:border-t-0">
              <Link href={`/resources/blog/${p.slug}`} className="group block py-6 lg:pt-8">
                <time dateTime={p.updated} className="block text-[13px] text-ink/70">
                  {day(p.updated, lang)}
                </time>
                <span className="font-heading mt-2 block max-w-[24ch] text-[21px] leading-[1.15] tracking-[-0.015em]">
                  <span className="draw-line">{keepLast(p.title)}</span>
                </span>
                <span className="mt-2.5 block max-w-[44ch] text-[15px] leading-relaxed text-ink/70">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
