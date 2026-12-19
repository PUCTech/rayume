import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";


export default function TemplatesLayout({ children }: LayoutProps<"/[lang]/templates">) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Refraction />
      {/* overlay: the gallery's wash head runs up under the pill */}
      <Nav overlay />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
