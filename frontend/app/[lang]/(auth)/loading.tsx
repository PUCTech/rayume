import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

// the auth form's bones, in the layout's form column: title, lead, the three providers, two fields and the button
export default function Loading() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <div aria-hidden>
        <Skeleton className="h-10 w-3/4 rounded-full" />
        <Skeleton className="mt-4 h-4 w-full rounded-full" />
        <div className="mt-8 grid gap-2.5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-full" />
          ))}
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="mt-7">
            <Skeleton className="h-4 w-20 rounded-full" />
            <Skeleton className="mt-2 h-12 rounded-xl" />
          </div>
        ))}
        <Skeleton className="mt-7 h-12 rounded-full" />
      </div>
    </div>
  );
}
