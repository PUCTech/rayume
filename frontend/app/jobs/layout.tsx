import { AppShell } from "../resumes/shared";

// The signed-in app, like /resumes: the sidebar, no marketing nav or footer.
export default function JobsLayout({ children }: LayoutProps<"/jobs">) {
  return <AppShell>{children}</AppShell>;
}
