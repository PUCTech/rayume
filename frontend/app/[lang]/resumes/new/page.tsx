import { Suspense } from "react";
import { Gate } from "../../gate";
import { NewSkeleton } from "./skeleton";
import { New } from "./new";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "New resume", "pt-BR": "Novo currículo" });

// the job comes from the URL (?job=), only known at request time, so the page renders inside Suspense
export default function NewPage() {
  return (
    <Gate fallback={<NewSkeleton />}>
      <Suspense fallback={<NewSkeleton />}>
        <New />
      </Suspense>
    </Gate>
  );
}
