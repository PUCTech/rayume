import { Suspense } from "react";
import { Gate } from "../../gate";
import { EditorSkeleton } from "../[id]/skeleton";
import { New } from "./new";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Writing your resume", "pt-BR": "Escrevendo seu currículo" });

// the job comes from the URL (?job=), only known at request time, so the page renders inside Suspense
export default function NewPage() {
  return (
    <Gate fallback={<EditorSkeleton />}>
      <Suspense fallback={<EditorSkeleton />}>
        <New />
      </Suspense>
    </Gate>
  );
}
