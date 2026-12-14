import type { Metadata } from "next";
import { Home } from "./home";
import { AppShell } from "./shared";
import { Gate } from "../gate";
import { ResumesSkeleton, ShellSkeleton } from "../skeletons";

export const metadata: Metadata = {
  title: "Your resumes · Rayume",
  description: "Your main resume and every version tailored to a job.",
  robots: { index: false },
};

export default function Resumes() {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <ResumesSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>
        <Home />
      </AppShell>
    </Gate>
  );
}
