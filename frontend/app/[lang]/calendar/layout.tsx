import { Gate } from "../gate";
import { CalendarSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";

export default function CalendarLayout({ children }: LayoutProps<"/[lang]/calendar">) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <CalendarSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
