import type { ReactNode } from "react";
import { Gate } from "../gate";
import { DeskSkeleton } from "./skeleton";
import { Shell } from "./shell";
import "./onboarding.css";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({
  en: "Set up your resume",
  "pt-BR": "Monte seu currículo",
});

// Onboarding, right after signup: a page of its own, with no app bar.
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink antialiased">
      <Gate fallback={<DeskSkeleton />}>
        <Shell>{children}</Shell>
      </Gate>
    </div>
  );
}
