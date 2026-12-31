import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";

export default function ResourcesLayout({ children }: LayoutProps<"/[lang]/resources">) {
  return (
    // printing a guide keeps the article and drops the site chrome (the nav and footer are this div's children)
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased print:bg-white print:[&>footer]:hidden print:[&>header]:hidden">
      <Refraction />
      <Nav />
      {/* at least a screen tall, so the footer never shows under a loading article for a moment */}
      <main id="content" tabIndex={-1} className="flow-root min-h-svh scroll-mt-20 outline-none">{children}</main>
      <Footer />
    </div>
  );
}
