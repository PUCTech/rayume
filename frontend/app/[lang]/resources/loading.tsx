import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const bone = "bg-ink/[0.06]";

// The index's own frame as bones: the masthead, the lead card (cover beside the text) and the grid of guide cards.
// Guides and posts load their own article skeleton (each has its own loading.tsx or falls back to the page).
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <LoadingLabel />
      <div aria-hidden>
        <div className="flex flex-col gap-3 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <Skeleton className={`h-12 w-56 rounded-xl lg:h-14 lg:w-72 ${bone}`} />
          <Skeleton className={`h-5 w-72 rounded-full lg:w-[28rem] ${bone}`} />
        </div>
        <div className="grid grid-cols-1 overflow-hidden rounded-[20px] bg-surface shadow-card lg:grid-cols-12">
          <div className="p-5 sm:p-8 lg:col-span-5">
            <Skeleton className={`aspect-[32/22] w-full rounded-card ${bone}`} />
          </div>
          <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <Skeleton className={`h-4 w-56 rounded-full ${bone}`} />
            <Skeleton className={`mt-4 h-10 w-4/5 rounded-xl ${bone}`} />
            <Skeleton className={`mt-3 h-10 w-3/5 rounded-xl ${bone}`} />
            <Skeleton className={`mt-5 h-4 w-full rounded-full ${bone}`} />
            <Skeleton className={`mt-2 h-4 w-2/3 rounded-full ${bone}`} />
          </div>
        </div>
        <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-surface shadow-card">
              <div className="p-4">
                <Skeleton className={`aspect-[32/22] w-full rounded-card ${bone}`} />
              </div>
              <div className="p-5">
                <Skeleton className={`h-3 w-40 rounded-full ${bone}`} />
                <Skeleton className={`mt-3 h-6 w-4/5 rounded-lg ${bone}`} />
                <Skeleton className={`mt-3 h-4 w-full rounded-full ${bone}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
