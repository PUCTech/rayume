import { AppShell } from "./shared";

// The signed-in app: no marketing nav or footer. The home gets the sidebar; the editor and /resumes/new bring
// their own bars (AppShell leaves them bare).
export default function ResumesLayout({ children }: LayoutProps<"/resumes">) {
  return <AppShell>{children}</AppShell>;
}
