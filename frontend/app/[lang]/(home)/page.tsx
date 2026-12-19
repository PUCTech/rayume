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
import { BandPicker, HeroField } from "./backdrop";

// The landing follows one person and one job (story.ts) through ten beats, each answering a new question:
// the outcome (hero), what counts as experience, one master many versions, saving the job from its page, asking
// your own AI, editing it like a document, why it gets read (LaTeX + ATS), templates, why not other tools, and the
// close that brings the hero's job back as applied. Every other section sits on a faint accent wash (bg-wash),
// so the page has a rhythm without a new colour. docs/design/SYSTEM.md is the spec.
export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      {/* bends the nav's glass through an SVG map in Chromium */}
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
        <div className="band border-y border-ink/[0.06] bg-wash">
          <Versions />
        </div>
        <FromThePost />
        <div className="band border-y border-ink/[0.06] bg-wash">
          <AskYourAi />
        </div>
        <Editor />
        <div className="band border-y border-ink/[0.06] bg-wash">
          <Proof />
        </div>
        <Templates />
        <div className="band border-y border-ink/[0.06] bg-wash">
          <Compare />
        </div>
        <Close />
      </main>
      <Footer />
      <BandPicker />
    </div>
  );
}
