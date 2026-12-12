import type { Metadata } from "next";
import { Home } from "./home";
import { AppShell } from "./shared";

export const metadata: Metadata = {
  title: "Your resumes · Rayume",
  description: "Your main resume and every version tailored to a job.",
  robots: { index: false },
};

export default function Resumes() {
  return (
    <AppShell>
      <Home />
    </AppShell>
  );
}
