import { Container } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

// The index's own frame as bones: the first guide large, then the cards. Guides and posts load their own article
// skeleton (each has its own loading.tsx).
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <Container className="pb-20 pt-4 lg:pt-8">
        <div aria-hidden>
          <Skeleton className="h-[clamp(2.4rem,4.6vw,3.75rem)] w-64 rounded-2xl" />
          <Skeleton className="mb-8 mt-4 h-7 w-full max-w-[30rem] rounded-full lg:mb-10" />
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-6">
            <div className="h-[42rem] bg-mist sm:col-span-2 lg:col-span-6 lg:h-[30rem]" />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`bg-surface ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"} ${i === 4 ? "sm:max-lg:col-span-2" : ""}`}>
                <Skeleton className="h-[21rem] rounded-none" />
                <div className="flex flex-col gap-3 p-6 sm:p-8">
                  <Skeleton className="h-6 w-3/4 rounded-full" />
                  <Skeleton className="h-4 w-full rounded-full" />
                  <Skeleton className="h-4 w-2/3 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
