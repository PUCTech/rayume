import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { BrandMark, type Brand } from "../../brands";
import { Mark } from "../../logo";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share(
  "About · Rayume",
  "An open letter from the three students at PUCTech who build Rayume.",
);

// photos are each member's GitHub avatar, saved in public/team/ so a renamed account can't break the page
const team = [
  { name: "Raul Kolaric", github: "raulkolaric" },
  { name: "Lorenzo Cunha", github: "Lo-cunha" },
  { name: "Thierry Nadjarian", github: "ThieNadjarian" },
];

const tried: Brand[] = ["canva", "overleaf", "openai"];

const link = "font-medium text-accent-text underline underline-offset-2";

// A paragraph of the letter with an optional note in the margin (beside it from lg, under it below).
function Para({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mt-6">
      <p>{children}</p>
      {note && (
        <aside className="mt-3 flex gap-2 text-sm leading-snug text-accent-text lg:absolute lg:left-full lg:top-1 lg:ml-14 lg:mt-0 lg:w-56">
          <span aria-hidden className="mt-2 h-px w-4 shrink-0 bg-accent-text/50 lg:w-6" />
          <span>{note}</span>
        </aside>
      )}
    </div>
  );
}

// A postage stamp: the mark on ultramarine, its edge punched with holes by a mask.
function Stamp() {
  return (
    <div aria-hidden className="absolute right-5 top-5 rotate-3 sm:right-8 sm:top-8">
      <div
        className="grid size-20 place-items-center bg-accent-deep sm:size-24"
        style={{
          mask: "radial-gradient(circle, transparent 2.5px, #000 3px) -4px -4px / 8px 8px, linear-gradient(#000, #000) center / calc(100% - 8px) calc(100% - 8px) no-repeat",
        }}
      >
        <div className="grid size-[calc(100%-16px)] place-items-center ring-1 ring-white/40">
          <Mark className="h-8 w-auto text-white sm:h-10" />
        </div>
      </div>
      <div className="absolute -left-[4.5rem] top-8 z-10 grid size-20 -rotate-12 place-items-center rounded-full text-center text-[9px] font-medium leading-tight tracking-wide text-ink/45 ring-2 ring-ink/30 sm:-left-[5.5rem] sm:size-24 sm:text-[10px]">
        SÃO PAULO
        <br />
        DEC 2026
      </div>
    </div>
  );
}

export default function About() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 lg:pt-20">
      {/* a real sheet of paper, so it keeps its light look in dark mode */}
      <article
        data-theme="light"
        className="relative max-w-[46rem] rounded-2xl bg-white px-5 pb-12 pt-32 text-[17px] leading-[1.7] text-ink/85 shadow-[0_24px_64px_-28px_rgb(22_27_34/0.45)] sm:px-12 sm:pb-16 sm:pt-36 sm:text-lg"
      >
        <Stamp />

        <p className="text-sm text-ink/55">PUCTech, PUC-SP. December 2026.</p>
        <h1 className={`${serif} mt-3 max-w-[30rem] text-[clamp(2.1rem,4.6vw,3.2rem)] leading-[1.05] tracking-[-0.03em] text-ink`}>
          An open letter to anyone about to write a resume
        </h1>

        <p className={`${serif} mt-10 text-2xl text-ink`}>Dear job hunter,</p>

        <Para note="Hi. This is us, between classes.">
          We&apos;re Raul, Lorenzo and Thierry, three students at PUCTech looking for tech jobs, same as you. When we
          sat down to write our own resumes, the formatting wasn&apos;t the hard part. The hard part was that nobody
          tells you what counts.
        </Para>

        <Para note="Every recruiter has read the crossed-out line ten thousand times. Nobody has read yours.">
          Most first resumes say things like{" "}
          <del className="text-ink/45 decoration-ink/50">results-driven team player with strong communication skills</del>{" "}
          when what you actually did was{" "}
          <ins className="rounded bg-accent/15 px-1 text-accent-text no-underline">
            build a bot your whole class used every week
          </ins>
          , and you left it out because it wasn&apos;t a real job. It was. That&apos;s the experience.
        </Para>

        <Para
          note={
            <span className="flex items-center gap-3">
              {tried.map((b) => (
                <span key={b} className="relative grid size-7 place-items-center">
                  <BrandMark brand={b} className="size-5 text-ink/50" />
                  <span className="absolute h-px w-8 -rotate-45 bg-accent-text" />
                </span>
              ))}
              <span className="sr-only">Canva, Overleaf and ChatGPT, crossed out</span>
            </span>
          }
        >
          Then came the tools. Canva made it pretty, and an applicant tracking system read it as soup. Overleaf made it
          beautiful, after a weekend of LaTeX errors. ChatGPT wrote it in seconds and handed back text we still had to
          lay out line by line.
        </Para>

        <Para>
          So we built the one we wanted. You tell Rayume what you did, in your own words, however messy. It finds the
          skills in it, including the ones a list of frameworks hides, writes the bullets, tailors them to every job you
          save, and typesets the page in LaTeX you never have to see.
        </Para>

        <Para note="Bug reports welcome. Compliments also welcome.">
          It&apos;s a university project, and we build it in the open: every line is{" "}
          <a href="https://github.com/PUCTech/rayume" className={link}>
            on GitHub
          </a>
          . That also means it isn&apos;t finished. If it gets your resume wrong, tell us. We read everything, usually
          between classes.
        </Para>

        <p className="mt-10">See you on the other side of the interview,</p>

        <ul id="team" className="mt-8 grid scroll-mt-28 grid-cols-1 gap-6 min-[420px]:grid-cols-3">
          {team.map((p, i) => (
            <li key={p.github} className="flex items-center gap-3 min-[420px]:block">
              <Image
                src={`/team/${p.github}.jpg`}
                alt={p.name}
                width={160}
                height={160}
                className={`size-16 shrink-0 rounded-full object-cover shadow-[0_8px_20px_-10px_rgb(22_27_34/0.5)] ring-4 ring-white min-[420px]:size-20 ${["-rotate-3", "rotate-2", "-rotate-1"][i]}`}
              />
              <div className="min-[420px]:mt-3">
                <p className={`${serif} text-xl leading-tight text-ink`}>{p.name}</p>
                <a
                  href={`https://github.com/${p.github}`}
                  className="text-[15px] text-ink/60 transition hover:text-accent-text"
                >
                  @{p.github}
                </a>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-12 border-t border-ink/10 pt-6 text-[15px] text-ink/70">
          <span className="font-medium text-ink">P.S.</span> Want to say something back?{" "}
          <Link href="/contact" className={link}>
            Write to us
          </Link>
          , or{" "}
          <Link href="/signup" className={link}>
            build your resume
          </Link>{" "}
          and tell us how it went.
        </p>
      </article>
    </section>
  );
}
