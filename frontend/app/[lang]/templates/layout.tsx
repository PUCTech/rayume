import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";


export default function TemplatesLayout({ children }: LayoutProps<"/[lang]/templates">) {
  // the gallery is wider than the other pages (max-w-7xl), so the nav pill follows it (76rem = 80rem less the gutter)
  return (
    <div style={{ "--page-w": "76rem" } as React.CSSProperties} className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Refraction />
      {/* overlay: the gallery's wash head runs up under the pill */}
      <Nav overlay />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
