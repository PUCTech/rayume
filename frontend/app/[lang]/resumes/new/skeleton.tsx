import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../../loading-label";

// /resumes/new while the session loads: its bar, a title and the steps, beside the sheet from lg
export function NewSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex min-h-dvh flex-col bg-paper">
      <LoadingLabel />
      <div aria-hidden className="contents">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-ink/10 px-2.5 sm:px-4">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-4 w-28 rounded-full" />
        </div>
        <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-20 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
          <div>
            <Skeleton className="h-9 w-[min(22rem,90%)] rounded-full" />
            <div className="mt-9 grid gap-4">
              {["w-48", "w-56", "w-64", "w-32"].map((w) => (
                <div key={w} className="flex items-center gap-3.5">
                  <Skeleton className="size-6 rounded-full" />
                  <Skeleton className={`h-3.5 ${w} rounded-full`} />
                </div>
              ))}
            </div>
          </div>
          <Skeleton className="aspect-[8.5/11] w-full rounded-[3px] max-lg:hidden" />
        </div>
      </div>
    </div>
  );
}
