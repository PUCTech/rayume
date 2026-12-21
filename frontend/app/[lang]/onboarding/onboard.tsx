"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Desk } from "./desk";
import { DeskSkeleton } from "./skeleton";
import { clearOnboarding, markOnboarded, readOnboarding } from "./store";

// The one onboarding page (desk.tsx): Rayume's chat beside the page, from the first message (hand over a CV) to
// the saved resume. A reload after the resume was saved ends onboarding instead.
export function Onboard({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const [done] = useState(() => !!readOnboarding().resume);
  useEffect(() => {
    if (!done) return;
    clearOnboarding();
    markOnboarded().then(() => router.replace("/resumes"));
  }, [done, router]);
  return done ? <DeskSkeleton /> : <Desk tex={tex} />;
}
