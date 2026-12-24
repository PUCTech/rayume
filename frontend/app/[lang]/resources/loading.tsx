import { Container } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

// The index's own frame as bones: the title, then the path of guides. Guides and posts load their own article
// skeleton (each has its own loading.tsx).
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <Container className="pb-20 pt-4 lg:pt-8">
        <div aria-hidden>
          <Skeleton className="h-28 w-full max-w-lg rounded-2xl" />
          <Skeleton className="mt-5 h-6 w-full max-w-[30rem] rounded-full" />
          <Skeleton className="mb-8 mt-7 h-10 w-full max-w-2xl rounded-full lg:mb-10" />
          <div className="grid overflow-hidden rounded-2xl border border-ink/10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="divide-y divide-ink/10">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex h-[6.4rem] flex-col justify-center gap-3 px-5 sm:px-8">
                  <Skeleton className="h-5 w-2/3 rounded-full" />
                  <Skeleton className="h-4 w-1/2 rounded-full" />
                </div>
              ))}
            </div>
            <Skeleton className="rounded-none max-lg:hidden" />
          </div>
        </div>
      </Container>
    </div>
  );
}
