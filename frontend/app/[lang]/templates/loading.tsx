import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const bone = "bg-ink/[0.06]";

// The gallery's own frame as bones: the wash head, the four picks, then the bar, the filter column and the grid.
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <div aria-hidden>
        <div className="border-b border-ink/[0.06] bg-wash pt-28 sm:pt-32">
          <div className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8 lg:pb-16 lg:pt-12">
            <Skeleton className={`h-14 w-56 rounded-xl lg:h-[4.5rem] lg:w-96 ${bone}`} />
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 lg:pt-20">
          <Skeleton className={`h-8 w-40 rounded-full ${bone}`} />
          <div className="mt-7 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-1 rounded-2xl bg-surface p-2.5 shadow-card sm:block">
                <Skeleton className="aspect-[4/5] w-[42%] shrink-0 rounded-xl bg-tint sm:aspect-[5/4] sm:w-auto" />
                <div className="flex-1 px-3 py-2 sm:px-2 sm:pb-2.5 sm:pt-4">
                  <Skeleton className={`h-4 w-1/2 rounded-full ${bone}`} />
                  <Skeleton className={`mt-3 h-3 w-4/5 rounded-full ${bone}`} />
                  <Skeleton className={`mt-2 h-3 w-3/5 rounded-full ${bone}`} />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className={`mt-24 h-12 w-full rounded-full ${bone}`} />
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <div className="flex flex-col gap-3 max-lg:hidden">
              {["w-32", "w-40", "w-36", "w-28", "w-40", "w-32"].map((w, i) => (
                <Skeleton key={i} className={`h-4 rounded-full ${w} ${bone}`} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i}>
                  <Skeleton className={`aspect-[8.5/11] rounded-xl ${bone}`} />
                  <Skeleton className={`mt-3.5 h-4 w-3/4 rounded-full ${bone}`} />
                  <Skeleton className={`mt-2 h-3 w-1/2 rounded-full ${bone}`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
