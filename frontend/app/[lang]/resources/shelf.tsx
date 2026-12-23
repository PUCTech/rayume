import Link from "next/link";
import { Stagger, StaggerItem } from "@/components/site";
import { buttonClass } from "@/components/site";
import { Cover } from "./cover";

type Guide = { slug: string; title: string; description: string; meta: string };

const focus = "outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-text";

// Every guide, in job-hunt order: the first one large, with its words in the sky, and the rest as cards under it, two
// then three to a row.
export function Shelf({ guides: [first, ...rest], read }: { guides: Guide[]; read: string }) {
  return (
    <>
      <Link href={`/resources/${first.slug}`} className={`group relative isolate flex min-h-[34rem] flex-col items-start rounded-[32px] p-6 sm:p-10 lg:min-h-[32rem] lg:p-14 ${focus}`}>
        <Cover slug={first.slug} words ray="bottom-2 right-2 w-52 sm:right-[6%] sm:w-72 lg:bottom-[8%] lg:right-[8%] lg:w-[24rem]" className="-z-10" />
        <h2 className="font-heading max-w-[13ch] text-[clamp(2.4rem,5vw,4.5rem)] leading-[1] tracking-[-0.03em]">{first.title}</h2>
        <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.55] text-ink/80 sm:text-[18px]">{first.description}</p>
        <p className="mt-7 flex items-center gap-4 text-[14px] text-ink/80">
          <span className={buttonClass({ size: "lg", className: "group-hover:-translate-y-px group-hover:bg-accent-hover" })}>{read}</span>
          {first.meta}
        </p>
      </Link>
      <Stagger className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {rest.map((g, i) => (
          <StaggerItem key={g.slug} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}>
            <Link href={`/resources/${g.slug}`} className={`flex h-full flex-col rounded-[28px] bg-surface p-2 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-float ${focus}`}>
              <span className={`relative block rounded-[22px] ${i < 2 ? "h-56 lg:h-64" : "h-56 lg:h-52"}`}>
                <Cover slug={g.slug} ray={i % 2 ? "bottom-1 left-[10%] w-44" : "bottom-1 right-[10%] w-44"} />
              </span>
              <span className="flex flex-1 flex-col px-4 pb-5 pt-5">
                <span className="font-heading block max-w-[26ch] text-balance text-[24px] leading-[1.12] tracking-[-0.015em]">{g.title}</span>
                <span className="mt-2 block max-w-[52ch] text-[15px] leading-relaxed text-ink/70">{g.description}</span>
                <span className="mt-auto block pt-4 text-[13px] text-ink/70">{g.meta}</span>
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </>
  );
}
