import { Nav } from "../nav";
import { Footer } from "../footer";
import { plansOnSale } from "@/lib/on-sale";
import { Hero } from "./hero/hero";
import { Tailor } from "./sections/tailor";
import { Notes } from "./sections/notes";
import { Extension } from "./sections/extension";
import { Chat } from "./sections/chat";
import { Editor } from "./sections/editor";
import { Proof } from "./sections/proof";
import { Templates } from "./sections/templates";
import { Sent } from "./sections/sent";
import { Compare } from "./sections/compare";
import { Close } from "./sections/close";
import { Faq } from "./sections/faq";
import { JsonLd, landingLd } from "../json-ld";
import { siteText } from "../share";
import { getLang } from "../server-lang";

export default async function Landing() {
  const lang = await getLang();
  return (
    <div className="relative min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <JsonLd data={landingLd(lang, siteText[lang].description)} />
      <Nav />
      {/* isolated here, not around the bar, which has to stay above globals.css's phone-bar strip */}
      <main id="content" tabIndex={-1} className="relative isolate scroll-mt-20 outline-none">
        <Hero onSale={await plansOnSale()} />
        <Tailor />
        <Notes />
        <Extension />
        <Chat />
        <Editor />
        <Proof />
        <Templates />
        <Sent />
        <Compare />
        <Faq />
        <Close />
      </main>
      <Footer flush />
    </div>
  );
}
