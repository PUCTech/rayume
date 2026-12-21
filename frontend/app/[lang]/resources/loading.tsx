import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";
import { underNav } from "./under-nav";

// The index's own frame as bones: the shelf with its first panel open, then the list.
// Guides and posts load their own article skeleton (each has its own loading.tsx).
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className={`${underNav} pb-20`}>
      <LoadingLabel />
      <div aria-hidden>
        <div className="flex flex-col gap-px lg:h-[calc(100svh-9.5rem)] lg:min-h-[34rem] lg:flex-row">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`flex flex-col justify-end bg-mist p-5 lg:basis-0 lg:p-8 ${i ? "min-h-32 lg:grow" : "min-h-[78svh] lg:min-h-0 lg:grow-[5]"}`}>
              <Skeleton className={`rounded-xl bg-ink/[0.08] ${i ? "h-6 w-2/3 lg:w-full" : "h-[clamp(2.75rem,6.4vw,7rem)] w-4/5"}`} />
            </div>
          ))}
        </div>
        <div className="px-5 pt-5 sm:px-8">
          <Skeleton className="mb-6 h-5 w-40 rounded-full bg-ink/[0.06]" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="border-t border-ink/10 py-4">
              <Skeleton className="h-4 w-full max-w-[36rem] rounded-full bg-ink/[0.06]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
