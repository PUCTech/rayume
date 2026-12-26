import Link from "next/link";
import { LegalDoc, type Section } from "../doc";
import { getLang } from "../../server-lang";
import { shareIn } from "../../share";
import * as pt from "./pt-BR";
import { legal } from "../info";

export const generateMetadata = shareIn({
  en: ["Accessibility · Rayume", "The standard Rayume aims for, the display options you can turn on, what doesn't work well yet, and how to report a barrier."],
  "pt-BR": ["Acessibilidade · Rayume", "O padrão que o Rayume busca, as opções de exibição que você pode ligar, o que ainda não funciona bem e como avisar de uma barreira."],
});

// Say here only what was checked: a gap that gets fixed leaves "What doesn't work well yet", in both languages
const sections: Section[] = [
  {
    id: "standard",
    title: "The standard we aim for",
    body: (
      <>
        <p>
          We build Rayume to meet level AA of the <a href="https://www.w3.org/TR/WCAG21/">Web Content Accessibility Guidelines (WCAG) 2.1</a>.
          We don&apos;t claim to meet all of it: nobody outside Rayume has audited the site.
        </p>
        <p>
          An automated checker (axe) goes through the main pages, signed in and signed out, in light and dark mode, when we change the site. It
          catches things like low contrast and buttons without a name, but only part of what can get in someone&apos;s way.
        </p>
        <p>
          You can zoom to 200%, or 400% on a computer, and read our pages without scrolling sideways. A resume is the exception: it keeps the
          shape of its printed page, with a zoom of its own. We check this in Chrome, in both languages, when we change the site.
        </p>
      </>
    ),
  },
  {
    id: "options",
    title: "Options you can turn on",
    body: (
      <>
        <p>
          In your account, under <Link href="/settings/appearance/accessibility">Settings, Appearance, Accessibility</Link>. They apply to the
          device you turn them on in.
        </p>
        <ul>
          <li><strong>Increase contrast:</strong> black and white backgrounds, darker text and sharper lines.</li>
          <li><strong>Color-blind friendly colors:</strong> errors, warnings and successes in colors that red-green color blindness tells apart.</li>
          <li><strong>Underline links:</strong> every link in text, not only the ones in paragraphs.</li>
          <li><strong>Reduce motion:</strong> no slides, fades or moving backgrounds. If your device already asks for less motion, Rayume follows it.</li>
        </ul>
        <p>Dark mode is one step up, under Appearance. On the job board, each job&apos;s menu moves it to another stage, so you never have to drag.</p>
      </>
    ),
  },
  {
    id: "limits",
    title: "What doesn’t work well yet",
    body: (
      <ul>
        <li><strong>Resume PDFs have no accessibility tags.</strong> The text is real text, but a screen reader isn&apos;t told what is a heading or a list.</li>
        <li><strong>There is no link to skip the menu.</strong> With a keyboard, you go through the menu at the top of each page first.</li>
        <li><strong>We haven&apos;t tested the whole site with a screen reader.</strong></li>
      </ul>
    ),
  },
  {
    id: "report",
    title: "Tell us what got in your way",
    body: (
      <p>
        Write to <a href={`mailto:${legal.contact}`}>{legal.contact}</a> with the page, what you were trying to do, and the browser or assistive
        technology you use. If something stops you from using Rayume, say so, and we&apos;ll look for another way to get it done with you.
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
      intro={<p>Everyone looking for a job should be able to use Rayume. This is where it stands today, including what isn&apos;t good enough yet.</p>}
      summary={[
        "We aim for WCAG 2.1, level AA, and don't claim to meet all of it.",
        "You can turn on more contrast, color-blind friendly colors, underlined links and less motion.",
        "Resume PDFs aren't tagged for screen readers yet.",
        `If something gets in your way, write to ${legal.contact}.`,
      ]}
      sections={sections}
    />
  );
}
