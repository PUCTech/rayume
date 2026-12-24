import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const bone = "bg-ink/[0.06]";

// The gallery's own frame as bones: the head, then the bar, the filter column and the grid.
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <div aria-hidden>
        <div>
          <div className="mx-auto grid max-w-7xl grid-cols-1 px-5 sm:px-8 md:grid-cols-2 md:gap-24 lg:gap-8">
            <div className="py-8 md:self-center lg:py-14">
              <Skeleton className={`h-28 w-full max-w-md rounded-xl ${bone}`} />
              <Skeleton className={`mt-5 h-5 w-full max-w-sm rounded-full ${bone}`} />
            </div>
            <div className="flex h-48 justify-center overflow-hidden pt-6 md:h-72 lg:h-96">
              <Skeleton className={`h-full w-[13rem] rounded-b-none md:w-[11rem] rounded-t-[5px] lg:w-[17rem] ${bone}`} />
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8">
          <Skeleton className={`h-12 w-full rounded-full ${bone}`} />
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
