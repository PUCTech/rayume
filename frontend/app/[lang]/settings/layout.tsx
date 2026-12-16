import type { ReactNode } from "react";
import { Gate } from "../gate";
import { SettingsSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";
import { SettingsFrame } from "./frame";

// Your profile pages sit in the same sidebar as /resumes and /jobs; Settings' own pages share a rail (SettingsFrame).
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <SettingsFrame>
            <SettingsSkeleton />
          </SettingsFrame>
        </ShellSkeleton>
      }
    >
      <AppShell>
        <SettingsFrame>{children}</SettingsFrame>
      </AppShell>
    </Gate>
  );
}
