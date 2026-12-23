import { Container } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const Line = ({ className }: { className: string }) => <Skeleton className={`h-4 rounded-full ${className}`} />;

// A guide or post while it loads, in the article's own frame (article.tsx): a guide's cover is a mist block with
// its title in it; a post is one column of words.
export function ArticleSkeleton({ art = true }: { art?: boolean }) {
  const text = (
    <div className="mx-auto mt-10 max-w-[46rem] px-5 sm:px-8 lg:mt-16">
      {[0, 1, 2].map((p) => (
        <div key={p} className="mt-6 flex flex-col gap-2.5">
          <Line className="w-full" />
          <Line className="w-full" />
          <Line className="w-11/12" />
          <Line className="w-3/5" />
        </div>
      ))}
    </div>
  );
  return (
    <div role="status" aria-busy="true" className="pb-20">
      <LoadingLabel />
      <div aria-hidden>
        {art ? (
          <Container>
            <div className="h-[36rem] rounded-[32px] bg-mist p-6 sm:p-10 lg:h-[34rem] lg:p-14">
              <Line className="mt-3 h-3 w-24 bg-ink/[0.08]" />
              <Skeleton className="mt-8 h-[clamp(2.4rem,4.6vw,3.75rem)] w-4/5 max-w-[34rem] rounded-2xl bg-ink/[0.08]" />
              <Line className="mt-6 h-5 w-full max-w-[26rem] bg-ink/[0.08]" />
              <Line className="mt-7 h-3 w-64 max-w-full bg-ink/[0.08]" />
            </div>
          </Container>
        ) : (
          <div className="mx-auto box-content max-w-[44rem] px-5 pt-8 sm:px-8 lg:pt-12">
            <Line className="mt-3 h-3 w-32" />
            <Skeleton className="mt-8 h-11 w-4/5 rounded-xl" />
            <Line className="mt-6 h-5 w-full" />
            <Line className="mt-6 h-3 w-64" />
          </div>
        )}
        {text}
      </div>
    </div>
  );
}
