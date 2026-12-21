import { Container } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const bone = "bg-ink/[0.06]";

// The index's own frame as bones: the masthead, the lead guide beside its cover, then ruled rows.
// Guides and posts load their own article skeleton (each has its own loading.tsx or falls back to the page).
export default function Loading() {
  return (
    <Container className="pb-20 pt-8 lg:pt-14">
      <div role="status" aria-busy="true">
        <LoadingLabel />
        <div aria-hidden>
          <Skeleton className={`h-[clamp(2.75rem,5.5vw,4.5rem)] w-64 rounded-xl lg:w-96 ${bone}`} />
          <Skeleton className={`mt-5 h-5 w-full max-w-[30rem] rounded-full ${bone}`} />
          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-6 lg:mt-14 lg:grid-cols-12 lg:items-center">
            <Skeleton className={`aspect-[32/22] w-full rounded-card max-lg:aspect-[16/9] lg:order-last lg:col-span-7 ${bone}`} />
            <div className="lg:col-span-5 lg:pr-6">
              <Skeleton className={`h-4 w-40 rounded-full ${bone}`} />
              <Skeleton className={`mt-4 h-11 w-4/5 rounded-xl ${bone}`} />
              <Skeleton className={`mt-3 h-11 w-3/5 rounded-xl ${bone}`} />
              <Skeleton className={`mt-5 h-4 w-full rounded-full ${bone}`} />
              <Skeleton className={`mt-2 h-4 w-2/3 rounded-full ${bone}`} />
            </div>
          </div>
          <div className="mt-20 grid grid-cols-1 gap-x-8 gap-y-6 lg:mt-28 lg:grid-cols-12">
            <Skeleton className={`h-9 w-56 rounded-xl lg:col-span-4 ${bone}`} />
            <div className="divide-y divide-ink/10 border-y border-ink/10 lg:col-span-8">
              {[0, 1, 2].map((i) => (
                <div key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 py-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-7">
                  <Skeleton className={`aspect-[32/22] w-full rounded-card max-sm:aspect-square max-sm:rounded-xl ${bone}`} />
                  <div>
                    <Skeleton className={`h-6 w-4/5 rounded-lg ${bone}`} />
                    <Skeleton className={`mt-3 h-4 w-full rounded-full ${bone}`} />
                    <Skeleton className={`mt-3 h-3 w-24 rounded-full ${bone}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
