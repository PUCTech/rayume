import Link from "next/link";
import { getLang } from "../server-lang";
import { day } from "./words";
import "./motion/motion.css";

type Item = { slug: string; href: string; title: string; updated: string; description?: string };

// Writing as a list of changes: the day, the title and, if given, a line about it.
export async function List({ items }: { items: Item[] }) {
  const lang = await getLang();
  return (
    <ul className="divide-y divide-ink/10 border-y border-ink/10">
      {items.map((p) => (
        <li key={p.slug}>
          <Link href={p.href} className="group grid min-h-12 grid-cols-1 items-baseline gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
            <time dateTime={p.updated} className="text-[13px] text-ink/70">
              {day(p.updated, lang)}
            </time>
            <span className="min-w-0 text-[16px] leading-snug">
              <span className="block text-balance"><span className="draw-line">{p.title}</span></span>
              {p.description && <span className="mt-1 block max-w-[62ch] text-[15px] leading-relaxed text-ink/70">{p.description}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
