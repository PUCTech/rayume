import { Edge } from "../edge";
import { Footer } from "../footer";
import { Refraction } from "../lens";
import { Nav } from "../nav";

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Edge name="water" />
      <Refraction />
      <Nav overlay />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
