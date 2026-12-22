import { Gate } from "../gate";
import { PrepSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";

export default function PrepLayout({ children }: LayoutProps<"/[lang]/prep">) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <PrepSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
