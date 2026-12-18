import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";
import { Hero } from "./hero/hero";
import { Closing, Compare, How, Product, Sources } from "./sections/sections";

// The landing: the glass nav over the hero and its playing product window, then what counts as experience, how it
// works, the product grid, the comparison and the closing panel. Every block is in hero/ and sections/.
export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      {/* bends the glass through an SVG map in Chromium */}
      <Refraction />
      <Nav overlay />
      <main>
        <Hero />
        <Sources />
        <How />
        <Product />
        <Compare />
        <Closing />
      </main>
      <Footer />
    </div>
  );
}
