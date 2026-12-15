import { Suspense } from "react";
import type { Metadata } from "next";
import { Jobs } from "./jobs";
import { JobsSkeleton } from "../skeletons";
import { getLang } from "../server-lang";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLang()) === "en";
  return {
    title: en ? "Jobs · Rayume" : "Vagas · Rayume",
    description: en ? "The jobs you saved and applied to, and the resume that went to each." : "As vagas que você salvou e às quais se candidatou, e o currículo que foi para cada uma.",
    robots: { index: false },
  };
}

// the tab lives in the URL (?tab=applied), which is only known in the browser, so the list renders inside Suspense
export default function JobsPage() {
  return (
    <Suspense fallback={<JobsSkeleton />}>
      <Jobs />
    </Suspense>
  );
}
