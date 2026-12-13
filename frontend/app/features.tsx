import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Mark } from "./logo";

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

// a word the posting asks for, marked where it shows up
const Hit = ({ children }: { children: ReactNode }) => <mark className="rounded-[4px] bg-accent/12 px-0.5 text-accent-text">{children}</mark>;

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

        <figure className="relative mx-auto w-full max-w-[30rem]">
          <div className="rounded-[28px] bg-surface p-6 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/5 sm:p-7">
            <p className="text-sm text-ink/55">The posting</p>
            <p className="mt-1 font-medium">Backend Engineering Intern, Lumen Labs</p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              You&apos;ll build <Hit>REST APIs</Hit> in <Hit>Python</Hit>, design schemas in <Hit>PostgreSQL</Hit> and write the{" "}
              <Hit>tests</Hit> that keep them honest.
            </p>

            <div className="my-6 border-t border-ink/10" />

            <p className="text-sm text-ink/55">Your line, as you wrote it</p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink/50 line-through decoration-ink/30">Did the backend for our 5-person course project: a Python API, the Postgres database and tests for every route.</p>
            <p className="mt-4 text-sm text-ink/55">Tailored for this job</p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink">
              Built the <Hit>REST API</Hit> for a 5-person course project in <Hit>Python</Hit>, designed its <Hit>PostgreSQL</Hit> schema and
              covered every endpoint with <Hit>tests</Hit>.
            </p>
          </div>
          <figcaption className="mt-4 text-center text-sm text-ink/55">It rewords what you did. It never invents what you didn&apos;t.</figcaption>
        </figure>
      </div>
    </section>
  );
}

const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest";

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

        {/* the popup as it opens over a LinkedIn job: the posting it read, the two choices, then the result */}
        <figure className="relative mx-auto w-full max-w-[26rem] lg:order-first">
          <div className="rounded-[28px] bg-surface p-5 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/5">
            <div className="flex items-center justify-between">
              <span className={`${serif} inline-flex items-center gap-2 text-lg`}>
                <Mark className="h-5 w-auto text-accent" />
                Rayume
              </span>
              <span className="text-xs text-ink/45">linkedin.com/jobs</span>
            </div>

            <div className="mt-4 rounded-2xl bg-paper p-4">
              <p className="font-medium">Backend Engineering Intern</p>
              <p className="mt-0.5 text-sm text-ink/60">Lumen Labs · Remote · Posted 2 days ago</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <span className="inline-flex min-h-10 items-center justify-center rounded-full text-sm font-medium text-ink ring-1 ring-ink/15">Save for later</span>
                <span className="inline-flex min-h-10 items-center justify-center rounded-full bg-accent-deep text-sm font-medium text-white">Tailor my resume</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative aspect-[8.5/11] w-20 shrink-0 overflow-hidden rounded-lg ring-1 ring-ink/10">
                <Image src="/resumes/classic.png" alt="" fill sizes="80px" className="object-cover object-top" />
              </div>
              <div className="min-w-0">
                <p className="font-medium">Your resume is ready</p>
                <p className="mt-0.5 text-sm text-ink/60">Tailored to Backend Engineering Intern</p>
                <span className="mt-3 inline-flex min-h-9 items-center rounded-full bg-ink px-4 text-sm font-medium text-on-ink">Download PDF</span>
              </div>
            </div>

            <div className="mt-4 rounded-full px-4 py-2.5 text-sm text-ink/45 ring-1 ring-ink/10">Ask for a change, like &ldquo;lead with the API project&rdquo;</div>
          </div>
        </figure>
      </div>
    </section>
  );
}
