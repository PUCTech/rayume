import Link from "next/link";
import { DemoVideo } from "./demo-video";

// Two landing sections the footer links to: job tailoring (#tailoring) and the browser extension (#extension).
// Same build as the editor section: a heading, a short claim, ticked points and a picture of the product.

const heading = "text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[1] tracking-[-0.03em]";
const link = "mt-9 inline-flex min-h-11 items-center text-[15px] font-medium text-accent-text underline-offset-4 hover:underline";

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-8 max-w-md space-y-3 text-[15px] text-ink/80">
      {items.map((p) => (
        <li key={p} className="flex gap-3">
          <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-accent-text" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 10.5 3.2 3L15 7" />
          </svg>
          {p}
        </li>
      ))}
    </ul>
  );
}

export function Tailoring({ serif }: { serif: string }) {
  return (
    <section id="tailoring" aria-labelledby="tailoring-h" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:py-36">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="tailoring-h" className={`${serif} ${heading} max-w-xl`}>
            One resume, tailored to every job.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/65">
            Paste a posting and Rayume rewrites your experience in its words, so the recruiter and the ATS both see the match.
          </p>
          <Points
            items={[
              "Paste the posting, or save it from LinkedIn with the extension",
              "It picks the experience that fits and words it the way the posting does",
              "Each job gets its own version; the original stays as it was",
              "Saved and applied jobs live together in your job notebook",
            ]}
          />
          <Link href="/jobs" className={link}>
            Tailor a resume
          </Link>
        </div>

        <figure className="relative mx-auto w-full">
          <DemoVideo name="tailoring" label="Rayume tailoring a resume to a backend internship posting in the editor" />
          <figcaption className="mt-4 text-center text-sm text-ink/55">It rewords what you did. It never invents what you didn&apos;t.</figcaption>
        </figure>
      </div>
    </section>
  );
}

// the built zip itself: the release page also lists GitHub's "Source code" zips, which people grab by mistake
const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";

export function Extension({ serif }: { serif: string }) {
  return (
    <section id="extension" aria-labelledby="extension-h" className="relative scroll-mt-24 overflow-hidden bg-mist py-28 lg:py-36">
      <div aria-hidden className="pointer-events-none absolute right-[10%] top-1/2 size-[36rem] -translate-y-1/2 rounded-full bg-accent/20 blur-[120px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20">

        <div>
          <h2 id="extension-h" className={`${serif} ${heading} max-w-xl`}>
            Tailor it from the job post.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/65">
            The Rayume extension sits on LinkedIn. One click saves a job or tailors your resume to it, and the PDF is ready before you
            reach the Apply button.
          </p>
          <Points
            items={[
              "Open a job on LinkedIn and click Rayume",
              "Save it for later, or tailor your resume to it right there",
              "Download the PDF, or ask for changes in the chat",
              "Close the popup any time: it picks up where you left off",
            ]}
          />
          <a href={extensionUrl} className={link}>
            Get the extension
          </a>
        </div>

        <figure className="relative mx-auto w-full lg:order-first">
          <DemoVideo name="extension" label="The Rayume extension tailoring a resume from a LinkedIn job and taking a change in its chat" />
        </figure>
      </div>
    </section>
  );
}
