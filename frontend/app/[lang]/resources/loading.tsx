import { Container } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

// The index's own frame as bones: the first guide large, then the cards. Guides and posts load their own article
// skeleton (each has its own loading.tsx).
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <Container className="pb-20">
        <div aria-hidden>
          <Skeleton className="h-[clamp(2.4rem,4.6vw,3.75rem)] w-64 rounded-2xl" />
          <Skeleton className="mb-8 mt-4 h-7 w-full max-w-[30rem] rounded-full lg:mb-10" />
          <Skeleton className="h-[34rem] rounded-[32px] lg:h-[32rem]" />
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`rounded-[28px] bg-surface p-2 shadow-card ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}>
                <Skeleton className={`h-56 rounded-[22px] ${i < 2 ? "lg:h-64" : "lg:h-52"}`} />
                <div className="flex flex-col gap-3 px-4 pb-5 pt-5">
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
