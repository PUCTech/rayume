import { Gate } from "../gate";
import { JobsSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";

// The signed-in app, like /resumes: the sidebar, no marketing nav or footer.
export default function JobsLayout({ children }: LayoutProps<"/[lang]/jobs">) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <JobsSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
