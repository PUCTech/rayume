import { Gate } from "../gate";

// The signed-in app: no marketing nav or footer. The home wraps itself in the sidebar (page.tsx); the editor and
// /resumes/new bring their own bars. The sidebar isn't here because it reads the URL, which a dynamic route like
// /resumes/[id] can't do outside <Suspense> when it's prerendered.
export default function ResumesLayout({ children }: LayoutProps<"/resumes">) {
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink antialiased">
      <Gate>{children}</Gate>
    </div>
  );
}
