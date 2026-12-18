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

// a column of posts as rows: date, title, description; the blog page shows the date in its own column and the
// post's cover beside it (above it on a phone)
export async function PostList({ posts, compact = false }: { posts: Article[]; compact?: boolean }) {
  const lang = await getLang();
  const w = words[lang];
  return (
    <ul className={`divide-y divide-ink/10 ${compact ? "-mt-6 lg:-mt-6" : "border-t border-ink/10"}`}>
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/resources/blog/${p.slug}`} className={`group grid gap-2 py-6 ${compact ? "" : "py-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[10rem_minmax(0,1fr)_18rem] lg:items-start"}`}>
            {!compact && (
              <Tilt className={`mb-3 shadow-card sm:col-span-2 sm:mb-0 lg:order-last lg:col-span-1 ${lift}`}>
                <Cover slug={p.slug} />
              </Tilt>
            )}
            <time dateTime={p.updated} className="text-[13px] text-ink/70 sm:pt-1.5">
              {day(p.updated, lang)}
            </time>
            <span className="min-w-0">
              <span className={`font-heading block max-w-[30ch] leading-tight tracking-[-0.015em] ${compact ? "text-[20px]" : "text-[22px] lg:text-[24px]"}`}>
                <span className="draw-line">{keepLast(p.title)}</span>
              </span>
              <span className={`mt-2 block max-w-[56ch] text-[15px] leading-relaxed text-ink/70 ${compact ? "line-clamp-2" : ""}`}>{p.description}</span>
              {!compact && <span className="mt-3 block text-[13px] text-ink/70">{w.minutes(p.minutes)}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// the index's blog section: the newest post as the lead, up to three more beside it, nothing without posts
export async function Latest({ posts }: { posts: Article[] }) {
  const lang = await getLang();
  const w = words[lang];
  const [lead, ...more] = posts;
  const rest = more.slice(0, 3);
  if (!lead) return null;
  return (
    <section aria-labelledby="blog-h" className="mt-24 lg:mt-32">
      <div className="flex items-end justify-between gap-6">
        <h2 id="blog-h" className="font-heading text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em]">
          {w.fromBlog}
        </h2>
        <Link href={"/resources/blog"} className={buttonClass({ variant: "secondary" })}>
          {w.allPosts}
        </Link>
      </div>
      <div className={`mt-10 grid grid-cols-1 gap-10 lg:mt-12 lg:gap-14 ${rest.length ? "lg:grid-cols-[1.25fr_1fr]" : ""}`}>
        <Link href={`/resources/blog/${lead.slug}`} className="group flex flex-col">
          <Tilt className={`shadow-card ${lift}`}>
            <Cover slug={lead.slug} />
          </Tilt>
          <p className="mt-6 text-[13px] text-ink/70">
            <time dateTime={lead.updated}>{day(lead.updated, lang)}</time>
            <span aria-hidden className="mx-2 text-ink/30">·</span>
            {w.minutes(lead.minutes)}
          </p>
          <h3 className="font-heading mt-3 max-w-[26ch] text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.1] tracking-[-0.02em]">
            <span className="draw-line">{keepLast(lead.title)}</span>
          </h3>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink/70">{lead.description}</p>
        </Link>
        {rest.length > 0 && <PostList posts={rest} compact />}
      </div>
    </section>
  );
}
