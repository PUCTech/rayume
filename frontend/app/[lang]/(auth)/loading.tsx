"use client";

import { usePath } from "@/lib/path";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../loading-label";

// the auth form's bones, in the layout's form column: title, lead, the three providers, two fields and the button.
// Off sign up the card is the tight one: the providers in a row
export default function Loading() {
  const signup = usePath().endsWith("/signup");
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <div aria-hidden>
        <Skeleton className="h-10 w-3/4 rounded-full" />
        {signup && <Skeleton className="mt-4 h-4 w-full rounded-full" />}
        <div className={`grid ${signup ? "mt-6 grid-cols-3 gap-2 sm:mt-8 sm:grid-cols-1 sm:gap-2.5" : "mt-5 grid-cols-3 gap-2"}`}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-full" />
          ))}
        </div>
        {[0, 1].map((i) => (
          <div key={i} className={signup ? "mt-7" : "mt-4"}>
            <Skeleton className="h-4 w-20 rounded-full" />
            <Skeleton className="mt-2 h-12 rounded-xl" />
          </div>
        ))}
        <Skeleton className={`h-12 rounded-full ${signup ? "mt-7" : "mt-5"}`} />
      </div>
    </div>
  );
}
