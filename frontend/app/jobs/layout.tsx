import { Gate } from "../gate";
import { AppShell } from "../resumes/shared";

// The signed-in app, like /resumes: the sidebar, no marketing nav or footer.
export default function JobsLayout({ children }: LayoutProps<"/jobs">) {
  return (
    <Gate>
      <AppShell>{children}</AppShell>
    </Gate>
  );
}
