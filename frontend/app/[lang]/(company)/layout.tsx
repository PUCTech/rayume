import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";


export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Refraction />
      <Nav />
      <main id="content" tabIndex={-1} className="flow-root scroll-mt-20 outline-none">{children}</main>
      <Footer />
    </div>
  );
}
