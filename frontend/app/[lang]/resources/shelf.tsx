import Link from "next/link";
import { buttonClass } from "@/components/site";
import { Cover } from "./cover";

type Guide = { slug: string; title: string; description: string; meta: string };

const focus = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent-text";

// Every guide, in job-hunt order, on one ruled sheet: the first one large, then two and three to a row.
export function Shelf({ guides: [first, ...rest], read }: { guides: Guide[]; read: string }) {
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-6">
      <Link href={`/resources/${first.slug}`} className={`group relative isolate flex flex-col items-start bg-surface p-6 pb-[20rem] sm:col-span-2 sm:p-10 sm:pb-[20rem] lg:col-span-6 lg:min-h-[30rem] lg:justify-center lg:p-14 lg:pr-[50%] ${focus}`}>
        <Cover wide slug={first.slug} className="-z-10" />
        <h2 className="max-w-[14ch] font-heading text-[34px] leading-[1.06] tracking-[-0.04em] md:text-[52px]">{first.title}</h2>
        <p className="mt-4 max-w-[40ch] text-[17px] leading-[1.55] text-ink/80">{first.description}</p>
        <p className="mt-7 flex items-center gap-4 text-[14px] text-ink/80">
          <span className={buttonClass({ size: "lg", className: "group-hover:-translate-y-px group-hover:bg-accent-hover" })}>{read}</span>
          {first.meta}
        </p>
      </Link>
      {rest.map((g, i) => (
        <Link key={g.slug} href={`/resources/${g.slug}`} className={`group flex flex-col bg-surface ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"} ${i === 4 ? "sm:max-lg:col-span-2" : ""} ${focus}`}>
          <span className="relative block h-[21rem]">
            <Cover slug={g.slug} />
          </span>
          <span className="flex flex-1 flex-col p-6 sm:p-8">
            <span className="block max-w-[26ch] text-balance font-heading text-[22px] leading-[1.18] tracking-[-0.02em] transition-colors duration-200 group-hover:text-accent-text">{g.title}</span>
            <span className="mt-2.5 block max-w-[48ch] text-[15px] leading-[1.55] text-ink/70">{g.description}</span>
            <span className="mt-auto block pt-5 text-[13px] text-ink/70">{g.meta}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
