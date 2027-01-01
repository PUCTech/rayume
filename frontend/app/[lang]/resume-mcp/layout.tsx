import { Footer } from "../footer";
import { Nav } from "../nav";

export default function ResumeMcpLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Nav overlay />
      <main id="content" tabIndex={-1} className="flow-root scroll-mt-20 outline-none">{children}</main>
      <Footer />
    </div>
  );
}
