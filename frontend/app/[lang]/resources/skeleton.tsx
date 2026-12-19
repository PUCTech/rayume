import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

const Line = ({ className }: { className: string }) => <Skeleton className={`h-4 rounded-full ${className}`} />;

// A guide or post while it loads, in the article's own frame (article.tsx): the crumbs, the large title, the
// description and the byline, then the contents beside the wide reading column. The water arrives with the page.
export function ArticleSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-[70rem] px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <LoadingLabel />
      <div aria-hidden>
        <Line className="mt-3 h-3 w-24" />
        <Skeleton className="mt-6 h-[clamp(2.75rem,6vw,5.25rem)] w-4/5 max-w-[40rem] rounded-2xl" />
        <Skeleton className="mt-3 h-[clamp(2.75rem,6vw,5.25rem)] w-1/2 max-w-[26rem] rounded-2xl" />
        <Line className="mt-8 h-5 w-full max-w-[38rem]" />
        <Line className="mt-3 h-5 w-2/3 max-w-[26rem]" />
        <div className="mt-8 border-t border-ink/10 pt-5">
          <Line className="h-3 w-64" />
        </div>
        <div className="mt-12 grid grid-cols-1 gap-x-14 lg:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="flex flex-col gap-3 max-lg:hidden">
            {["w-40", "w-32", "w-36", "w-28", "w-34"].map((w) => (
              <Line key={w} className={`h-3 ${w}`} />
            ))}
          </div>
          <div className="min-w-0 max-w-[48rem]">
            <Skeleton className="h-8 w-2/3 rounded-xl" />
            {[0, 1, 2].map((p) => (
              <div key={p} className="mt-6 flex flex-col gap-2.5">
                <Line className="w-full" />
                <Line className="w-full" />
                <Line className="w-11/12" />
                <Line className="w-3/5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
