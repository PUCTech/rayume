import { Skeleton } from "@/components/ui/skeleton";
import { StepSkeleton } from "../skeletons";

// Onboarding's frame while the session is checked: the phone's bar and step bars, or the desktop rail, then a step.
export function FrameSkeleton() {
  return (
    <div className="min-h-dvh w-full lg:grid lg:h-dvh lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      <div aria-hidden className="px-5 pt-2 sm:px-8 lg:border-r lg:border-ink/10 lg:px-8 lg:py-6">
        <div className="flex h-12 items-center lg:h-auto">
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <div className="flex gap-1.5 py-3 lg:mt-16 lg:flex-col lg:gap-5 lg:py-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex-1 lg:flex lg:flex-none lg:items-center lg:gap-3">
              <Skeleton className="h-1 rounded-full lg:size-7" />
              <Skeleton className="hidden h-4 w-28 rounded-full lg:block" />
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[600px] flex-col px-5 sm:px-8 lg:pt-[min(14vh,8rem)]">
        <StepSkeleton />
      </div>
    </div>
  );
}
