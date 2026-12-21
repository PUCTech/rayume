import { Skeleton } from "@/components/ui/skeleton";

// Onboarding while the session is checked, laid out as the page: the bar, Rayume's chat in the margin, the page beside it
export function DeskSkeleton() {
  return (
    <div aria-hidden className="flex h-dvh flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink/10 px-4 sm:px-6">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-full flex-col justify-center gap-4 px-6 lg:w-[26rem] lg:border-r lg:border-ink/10 xl:w-[28rem]">
          <Skeleton className="h-10 w-4/5 rounded-full" />
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-3/5 rounded-full" />
          <Skeleton className="mt-4 h-28 rounded-card" />
        </div>
        <div className="grid flex-1 place-items-center bg-mist/60 max-lg:hidden">
          <Skeleton className="aspect-[8.5/11] h-[80%] rounded-[3px]" />
        </div>
      </div>
    </div>
  );
}
