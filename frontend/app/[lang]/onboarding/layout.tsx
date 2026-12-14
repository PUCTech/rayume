import type { ReactNode } from "react";
import { Gate } from "../gate";
import { OnboardingSkeleton } from "../skeletons";
import { Shell } from "./shell";
import "./onboarding.css";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({ en: "Set up your resume", "pt-BR": "Monte seu currículo" });

// Onboarding, right after signup: a page of its own, with no app bar. Phones get the whole screen;
// desktop gets one story-shaped card in the middle of the paper, a glow behind it.
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh bg-paper font-sans text-ink antialiased lg:place-items-center lg:overflow-hidden lg:py-8">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-[120px] max-lg:hidden" />
      <Gate fallback={<OnboardingSkeleton />}>
        <Shell>{children}</Shell>
      </Gate>
    </div>
  );
}
