import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";
import { Hero } from "./hero/hero";
import { Experience } from "./sections/experience";
import { Versions } from "./sections/versions";
import { FromThePost } from "./sections/extension";
import { AskYourAi } from "./sections/ai";
import { Editor } from "./sections/editor";
import { Proof } from "./sections/proof";
import { Templates } from "./sections/templates";
import { Compare } from "./sections/compare";
import { Close } from "./sections/close";
import { Faq } from "./sections/faq";
import { HeroField } from "./backdrop";
import { Edge } from "../edge";
import { JsonLd, landingLd } from "../json-ld";
import { siteText } from "../share";
import { getLang } from "../server-lang";

// The landing follows one person and one job (story.ts) through eleven beats, each answering a new question:
// the outcome (hero), what counts as experience, one master many versions, saving the job from its page, asking
// your own AI, editing it like a document, why it gets read (LaTeX + ATS), templates, why not other tools, the FAQ
// (with a box that answers anything else), and the close that brings the hero's job back as applied. Every other section is a band of the hero's pool blue
// melting into the paper (globals.css, "Landing bands"), so the page has a rhythm without a new colour. docs/design/SYSTEM.md is the spec.
export default async function Landing() {
  const lang = await getLang();
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <JsonLd data={landingLd(lang, siteText[lang].description)} />
      {/* bends the nav's glass through an SVG map in Chromium */}
      {/* Safari's bars take the hero's water at the top and the footer's at the bottom (edge.tsx) */}
      <Edge name="water" />
      <Refraction />
      <Nav overlay />
      <main>
        {/* a faint wash of the accent at the very top, fading into the paper under the hero */}
        <div className="bg-[linear-gradient(to_bottom,var(--color-wash),var(--color-paper)_70%)]">
          <HeroField>
            <Hero />
          </HeroField>
        </div>
        <Experience />
        <div className="band">
          <Versions />
        </div>
        <FromThePost />
        <div className="band">
          <AskYourAi />
        </div>
        <Editor />
        <div className="band">
          <Proof />
        </div>
        <Templates />
        <div className="band">
          <Compare />
        </div>
        <Faq />
        <Close />
      </main>
      <Footer />
    </div>
  );
}
