"use client";

import Link from "next/link";
import { useState } from "react";
import { Cover } from "./cover";

type Guide = { slug: string; title: string; description: string; meta: string };

// The index's opening: guides standing side by side across the whole window, behind the nav. The one you point at (or
// tab to) opens and sets its title large; the others keep theirs small. Below lg they stack, the first one tall.
export function Shelf({ guides, read }: { guides: Guide[]; read: string }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="flex flex-col lg:h-[calc(100svh-9.5rem)] lg:min-h-[34rem] lg:flex-row">
      {guides.map((g, i) => {
        const on = open === i;
        return (
          <li key={g.slug} className={`transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:min-w-0 lg:basis-0 ${on ? "lg:grow-[5]" : "lg:grow"}`}>
            <Link
              href={`/resources/${g.slug}`}
              onPointerEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              className={`relative isolate flex h-full flex-col justify-end overflow-hidden text-white outline-offset-[-4px] focus-visible:outline-2 focus-visible:outline-white ${i ? "min-h-32 max-lg:justify-center" : "min-h-[78svh] lg:min-h-0"}`}
            >
              {/* on a phone a closed guide is a band: its words on the left, the shape on the right */}
              <Cover slug={g.slug} priority={i === 0} sizes="(min-width: 1024px) 60vw, 100vw" className={`-z-10 ${i ? "max-lg:hidden" : ""}`} />
              {i > 0 && <Cover slug={g.slug} wide sizes="100vw" className="-z-10 lg:hidden [&_img]:origin-left [&_img]:scale-120" />}

              <span aria-hidden={on || undefined} className={`font-heading absolute inset-x-0 bottom-0 hyphens-auto p-3 [hyphenate-limit-chars:12_4_4] pb-5 wrap-break-word xl:p-6 text-[clamp(1.05rem,1.35vw,1.5rem)] leading-[1.15] tracking-[-0.01em] transition-opacity max-lg:hidden ${on ? "opacity-0 duration-150" : "delay-300 duration-300"}`}>
                {g.title}
              </span>
              {/* set at the open width from the start, so its lines don't reflow while the panel opens */}
              <span aria-hidden={!on || undefined} className={`block p-5 transition-opacity sm:p-8 lg:w-[55vw] lg:p-8 ${i ? "max-lg:max-w-[62%]" : ""} ${on ? "lg:delay-200 lg:duration-500" : "lg:opacity-0 lg:duration-150"}`}>
                <span className={`font-heading block text-balance tracking-[-0.03em] ${g.title.length > 45 ? "lg:max-w-[17ch] lg:text-[clamp(2.4rem,4.4vw,5rem)]" : "lg:max-w-[12ch] lg:text-[clamp(3rem,6.4vw,7.5rem)]"} lg:leading-[0.95] ${i ? "text-[1.3rem] leading-[1.12]" : "text-[clamp(2.75rem,13vw,4.5rem)] leading-[0.95]"}`}>{g.title}</span>
                <span className={`mt-5 block max-w-[46ch] text-[16px] leading-relaxed text-white/90 ${i ? "max-lg:hidden" : ""}`}>{g.description}</span>
                <span className={`flex items-center gap-4 text-[14px] text-white/90 ${i ? "mt-1.5 lg:mt-6" : "mt-6"}`}>
                  <span className={`h-11 items-center rounded-full bg-white px-5 font-medium text-black ${i ? "hidden lg:flex" : "flex"}`}>{read}</span>
                  {g.meta}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
