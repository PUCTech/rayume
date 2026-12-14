import { Suspense } from "react";
import { Gate } from "../../gate";
import { EditorSkeleton } from "../../skeletons";
import type { Metadata } from "next";
import { New } from "./new";

export const metadata: Metadata = { title: "Writing your resume · Rayume", robots: { index: false } };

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
