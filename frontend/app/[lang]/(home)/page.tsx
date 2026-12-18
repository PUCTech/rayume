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

// The landing follows one person and one job (story.ts) through ten beats, each answering a new question:
// the outcome (hero), what counts as experience, one master many versions, saving the job from its page, asking
// your own AI, editing it like a document, why it gets read (LaTeX + ATS), templates, why not other tools, and the
// close that brings the hero's job back as applied. docs/design/SYSTEM.md is the spec.
export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      {/* bends the nav's glass through an SVG map in Chromium */}
      <Refraction />
      <Nav overlay />
      <main>
        <Hero />
        <Experience />
        <Versions />
        <FromThePost />
        <AskYourAi />
        <Editor />
        <Proof />
        <Templates />
        <Compare />
        <Close />
      </main>
      <Footer />
    </div>
  );
}
