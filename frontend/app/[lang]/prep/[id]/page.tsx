import { Suspense } from "react";
import { privateTitle } from "../../share";
import { PrepSkeleton } from "../../skeletons";
import { Prep } from "./prep";

export const generateMetadata = privateTitle({ en: "Interview prep", "pt-BR": "Preparo para a entrevista" });

// which job it is comes from the URL, only known at request time
export default function PrepPage() {
  return (
    <Suspense fallback={<PrepSkeleton />}>
      <Prep />
    </Suspense>
  );
}
