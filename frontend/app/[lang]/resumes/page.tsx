import type { Metadata } from "next";
import { Resumes } from "./home";
import { AppShell } from "./shared";
import { Gate } from "../gate";
import { ResumesSkeleton, ShellSkeleton } from "../skeletons";
import { getLang } from "../server-lang";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLang()) === "en";
  return { title: en ? "Your resumes · Rayume" : "Seus currículos · Rayume", description: en ? "Your main resume and every version tailored to a job." : "Seu currículo principal e cada versão adaptada a uma vaga.", robots: { index: false } };
}

export default function ResumesPage() {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <ResumesSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>
        <Resumes />
      </AppShell>
    </Gate>
  );
}
