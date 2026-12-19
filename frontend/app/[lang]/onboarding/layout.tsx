import type { ReactNode } from "react";
import { Gate } from "../gate";
import { FrameSkeleton } from "./skeleton";
import { Shell } from "./shell";
import "./onboarding.css";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({ en: "Set up your resume", "pt-BR": "Monte seu currículo" });

// Onboarding, right after signup: a page of its own, with no app bar. Phones get a bar of steps on top; desktop a
// rail of steps on the left and the step on the paper beside it.
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink antialiased">
      <Gate fallback={<FrameSkeleton />}>
        <Shell>{children}</Shell>
      </Gate>
    </div>
  );
}
