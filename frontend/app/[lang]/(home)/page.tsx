import { Nav } from "../nav";
import { Footer } from "../footer";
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
import { JsonLd, landingLd } from "../json-ld";
import { siteText } from "../share";
import { getLang } from "../server-lang";

// The landing follows one person and one job (story.ts), each section answering a new question: one master and many
// versions, what counts as experience, saving the job from its page, asking your own AI, editing it like a document, why
// it gets read (LaTeX + ATS), templates, why not other tools, the FAQ, and the close. docs/design/SYSTEM.md is the spec.
export default async function Landing() {
  const lang = await getLang();
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <JsonLd data={landingLd(lang, siteText[lang].description)} />
      <Nav />
      <main>
        <Hero onSale={await plansOnSale()} />
        <Tailor />
        <Experience />
        <FromThePost />
        <AskYourAi />
        <Editor />
        <Proof />
        <Templates />
        <Compare />
        <Faq />
        <Close />
      </main>
      <Footer />
    </div>
  );
}
