import { Gate } from "../gate";
import { HomeSkeleton, ShellSkeleton } from "../skeletons";
import { AppShell } from "../resumes/shared";

// The signed-in app, like /resumes: the sidebar, no marketing nav or footer.
export default function HomeLayout({ children }: LayoutProps<"/[lang]/home">) {
  return (
    <Gate
      fallback={
        <ShellSkeleton>
          <HomeSkeleton />
        </ShellSkeleton>
      }
    >
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
