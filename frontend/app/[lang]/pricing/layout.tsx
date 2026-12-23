import { Footer } from "../footer";
import { Nav } from "../nav";

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Nav overlay />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
