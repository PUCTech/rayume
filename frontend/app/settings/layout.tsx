import type { ReactNode } from "react";
import { Gate } from "../gate";
import { SettingsSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";

// Your profile pages sit in the same sidebar as /resumes and /jobs.
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <SettingsSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
