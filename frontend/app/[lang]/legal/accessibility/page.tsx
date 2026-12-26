import Link from "next/link";
import { LegalDoc, type Section } from "../doc";
import { getLang } from "../../server-lang";
import { shareIn } from "../../share";
import * as pt from "./pt-BR";
import { legal } from "../info";

export const generateMetadata = shareIn({
  en: ["Accessibility · Rayume", "Contrast, color-blind friendly colors, zoom, voice and keyboard: how to make Rayume fit you, what's still missing, and how to reach us."],
  "pt-BR": ["Acessibilidade · Rayume", "Contraste, cores para daltonismo, zoom, voz e teclado: como deixar o Rayume do seu jeito, o que ainda falta e como falar com a gente."],
});

// Say here only what was checked: a gap that gets fixed leaves "What's still missing", in both languages
const sections: Section[] = [
  {
    id: "options",
    title: "Make Rayume fit you",
    body: (
      <>
        <p>
          Turn these on in your account, under <Link href="/settings/appearance/accessibility">Settings, Appearance, Accessibility</Link>. Each
          device keeps its own choices.
        </p>
        <ul>
          <li><strong>Increase contrast:</strong> black and white backgrounds, darker text and sharper lines. If your device asks for more contrast, it&apos;s already on.</li>
          <li><strong>Color-blind friendly colors:</strong> errors, warnings and successes in colors that red-green color blindness tells apart. They always come with an icon or words too.</li>
          <li><strong>Underline links:</strong> every link in text, not only the ones in paragraphs.</li>
          <li><strong>Reduce motion:</strong> no slides, fades or moving backgrounds. If your device asks for less motion, it&apos;s already on.</li>
          <li><strong>Dark mode:</strong> one step up, under Appearance.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ways",
    title: "Use it your way",
    body: (
      <ul>
        <li><strong>Zoom in.</strong> Go to 200%, or 400% on a computer, and read our pages without scrolling sideways. A resume keeps the shape of its printed page and has a zoom of its own.</li>
        <li><strong>Talk instead of typing.</strong> Tell Rayume about your experience out loud, in the chat, when you start and on your experience page, in browsers that support dictation.</li>
        <li><strong>Use the keyboard.</strong> Press ⌘K or Ctrl+K to go anywhere in your account. An outline shows where you are, and Help lists the shortcuts.</li>
        <li><strong>Skip the dragging.</strong> A menu on each job moves it to another stage, and in the editor Alt or ⌥ with the arrow keys moves a line up or down.</li>
      </ul>
    ),
  },
  {
    id: "standard",
    title: "What we hold ourselves to",
    body: (
      <>
        <p>
          We build to level AA of the <a href="https://www.w3.org/TR/WCAG21/">Web Content Accessibility Guidelines (WCAG) 2.1</a>, the
          international reference for accessibility on the web.
        </p>
        <p>
          When we change the site, automated tests check the main pages for problems like low contrast and buttons without a name, in light and
          dark mode, and check in Chrome that text still reads at 200% and 400% zoom. Tests don&apos;t catch everything, and nobody outside Rayume
          has audited the site yet, so what you tell us counts.
        </p>
      </>
    ),
  },
  {
    id: "limits",
    title: "What’s still missing",
    body: (
      <>
        <p>You should know these before you count on Rayume:</p>
        <ul>
          <li><strong>Resume PDFs have no accessibility tags.</strong> A screen reader can read the text, but isn&apos;t told what is a heading or a list.</li>
          <li><strong>There is no link to skip the menu.</strong> With a keyboard, you go through the menu at the top of each page first.</li>
          <li><strong>We haven&apos;t tested the whole site with a screen reader.</strong> If you use one, we want to hear how it goes.</li>
        </ul>
      </>
    ),
  },
  {
    id: "report",
    title: "If something gets in your way, tell us",
    body: (
      <p>
        If Rayume doesn&apos;t work for you, that&apos;s ours to fix. Write to <a href={`mailto:${legal.contact}`}>{legal.contact}</a> with the page,
        what you were trying to do, and the browser or assistive technology you use. If it&apos;s keeping you from applying to a job, say so, and
        we&apos;ll look for another way to get it done with you.
      </p>
    ),
  },
];

export default async function AccessibilityStatement() {
  if ((await getLang()) === "pt-BR") return <LegalDoc updated={legal.accessibilityUpdated} title={pt.title} intro={pt.intro} summary={pt.summary} sections={pt.sections} />;
  return (
    <LegalDoc
      title="Accessibility"
      updated={legal.accessibilityUpdated}
      intro={<p>Looking for a job is hard enough. The tool you use for it shouldn&apos;t shut you out. If you see, hear, move or read differently, Rayume is for you too, and we build it that way.</p>}
      summary={[
        "Turn on more contrast, color-blind friendly colors, underlined links, less motion or dark mode.",
        "Zoom to 200%, talk instead of typing, and move things without dragging.",
        "We build to WCAG 2.1, level AA. Resume PDFs aren't tagged for screen readers yet.",
        `If something gets in your way, write to ${legal.contact}.`,
      ]}
      sections={sections}
    />
  );
}
