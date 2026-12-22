import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";
import { Band } from "./band";
import { plansOnSale } from "@/lib/on-sale";
import { Hero } from "./hero/hero";
import { Tailor } from "./sections/tailor";
import { Experience } from "./sections/experience";
import { FromThePost } from "./sections/extension";
import { AskYourAi } from "./sections/ai";
import { Editor } from "./sections/editor";
import { Proof } from "./sections/proof";
import { Templates } from "./sections/templates";
import { Compare } from "./sections/compare";
import { Close } from "./sections/close";
import { Faq } from "./sections/faq";
import { Edge } from "../edge";
import { JsonLd, landingLd } from "../json-ld";
import { siteText } from "../share";
import { getLang } from "../server-lang";

// The landing follows one person and one job (story.ts), each section answering a new question: the outcome (a small
// world of resumes to play with), one master and many versions, what counts as experience, saving the job from its
// page, asking your own AI, editing it like a document, why it gets read (LaTeX + ATS), templates, why not other
// tools, the FAQ (with a box that answers anything else), and the close, the same world at night with the job applied.
// Every other section is a faint band of pool blue (band.tsx); the boxes are sewn places with a ray in them (sewn.tsx). docs/design/SYSTEM.md is the spec.
export default async function Landing() {
  const lang = await getLang();
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <JsonLd data={landingLd(lang, siteText[lang].description)} />
      {/* bends the nav's glass through an SVG map in Chromium */}
      {/* Safari's bars take the hero's sky at the top and the footer's at the bottom (edge.tsx) */}
      <Edge name="water" />
      <Refraction />
      <Nav overlay />
      <main>
        <Hero onSale={await plansOnSale()} />
        <Tailor />
        <Band>
          <Experience />
        </Band>
        <FromThePost />
        <Band>
          <AskYourAi />
        </Band>
        <Editor />
        <Band>
          <Proof />
        </Band>
        <Templates />
        <Band>
          <Compare />
        </Band>
        <Faq />
        <Close />
      </main>
      <Footer />
    </div>
  );
}
