import Link from "next/link";
import type { Article } from "./content";
import { getLang } from "../server-lang";
import { day, words } from "./words";
import { Cover } from "./cover";
import { Tilt } from "./motion/tilt";
import "./motion/motion.css";
import { keepLast } from "@/components/site";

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
