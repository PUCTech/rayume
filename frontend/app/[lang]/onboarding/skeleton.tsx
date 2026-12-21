import { Skeleton } from "@/components/ui/skeleton";

// Onboarding while the session is checked: the bar on top, the words on the left and the blank sheet beside them,
// as the first screen lays them out
export function DeskSkeleton() {
  return (
    <div aria-hidden className="flex min-h-dvh flex-col">
      <div className="flex h-16 items-center justify-between px-5 sm:px-8">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <Skeleton className="h-12 w-4/5 rounded-full" />
          <Skeleton className="mt-4 h-5 w-3/5 rounded-full" />
          <Skeleton className="mt-10 h-36 rounded-card" />
        </div>
        <Skeleton className="aspect-[8.5/11] rounded-md max-lg:hidden" />
      </div>
    </div>
  );
}
