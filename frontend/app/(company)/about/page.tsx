import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { BrandMark, type Brand } from "../../brands";
import { Stamp } from "../stamp";
import { Tilt } from "../tilt";
import { Team } from "./team";
import "../letter.css";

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

// A paragraph of the letter with an optional note: in the page's outer margin from xl, under the paragraph below it
// (or only on xl when `wide`).
function Para({
  note,
  wide,
  children,
}: {
  note?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative mt-4 first:mt-0">
      <p>{children}</p>
      {note && (
        <aside
          className={`mt-2 flex items-start ${wide ? "max-xl:hidden" : ""} gap-2 text-sm leading-snug text-accent-text xl:absolute xl:left-full xl:top-0 xl:ml-[6.5rem] xl:mt-0 xl:w-52`}
        >
          {/* a hand-drawn arrow: pointing up at its paragraph below xl, back at the page from the margin on xl */}
          <svg
            aria-hidden
            viewBox="0 0 32 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="mt-0.5 w-6 shrink-0 -scale-y-100 rotate-90 opacity-70 xl:mt-1 xl:w-8 xl:scale-y-100 xl:rotate-0"
          >
            <path d="M31 14C22 18 10 17 3 6" />
            <path d="M2 13 3 6l7 1.5" />
          </svg>
          <span>{note}</span>
        </aside>
      )}
    </div>
  );
}

// The letter in five parts. From xl they share one US Letter page; below it each is a small page of its own.
const parts: ReactNode[] = [
  <>
    <Stamp className="letter-stamp absolute right-5 top-5 xl:right-8 xl:top-8" />
    <p className="pt-[5.5rem] text-sm text-ink/55 xl:pt-0">
      PUCTech, PUC-SP. December 2026.
    </p>
    <h1
      className={`${serif} mt-2 max-w-[30rem] text-[1.65rem] leading-[1.05] tracking-[-0.03em] text-ink xl:text-[2.6rem]`}
    >
      An open letter to anyone about to write a resume
    </h1>
    <p className={`${serif} mt-5 text-xl text-ink xl:mt-7`}>Dear job hunter,</p>
    <div className="mt-3">
      {/* wide: on a phone the first page has no room for this aside */}
      <Para wide note="Hi. This is us, between classes.">
        We&apos;re Raul, Lorenzo and Thierry, three students at PUCTech looking
        for tech jobs, same as you. When we sat down to write our own resumes,
        the formatting wasn&apos;t the hard part. The hard part was that nobody
        tells you what counts.
      </Para>
    </div>
  </>,
  <>
    <Para note="Every recruiter has read the crossed-out line ten thousand times. Nobody has read yours.">
      Most first resumes say things like{" "}
      <del className="letter-strike text-ink/45">
        results-driven team player with strong communication skills
      </del>{" "}
      when what you actually did was{" "}
      <ins className="letter-mark rounded px-1 text-accent-text no-underline">
        build a bot your whole class used every week
      </ins>
      , and you left it out because it wasn&apos;t a real job. It was.
      That&apos;s the experience.
    </Para>
  </>,
  <>
    <Para
      note={
        <span className="flex items-center gap-3">
          {tried.map((b) => (
            <span key={b} className="relative grid size-7 place-items-center">
              <BrandMark brand={b} className="size-5 text-ink/50" />
              <span className="absolute h-px w-8 -rotate-45 bg-accent-text" />
            </span>
          ))}
          <span className="sr-only">
            Canva, Overleaf and ChatGPT, crossed out
          </span>
        </span>
      }
    >
      Then came the tools. Canva made it pretty, and an applicant tracking
      system read it as soup. Overleaf made it beautiful, after a weekend of
      LaTeX errors. ChatGPT wrote it in seconds and handed back text we still
      had to lay out line by line.
    </Para>
  </>,
  <>
    <Para>
      So we built the one we wanted. You tell Rayume what you did, in your own
      words, however messy. It finds the skills in it, including the ones a list
      of frameworks hides, writes the bullets, tailors them to every job you
      save, and typesets the page in LaTeX you never have to see.
    </Para>
    <Para note="Bug reports welcome. Compliments also welcome.">
      It&apos;s a university project, and we build it in the open: every line is{" "}
      <a href="https://github.com/PUCTech/rayume" className={link}>
        on GitHub
      </a>
      . That also means it isn&apos;t finished. If it gets your resume wrong,
      tell us. We read everything, usually between classes.
    </Para>
  </>,
  <>
    <p>See you on the other side of the interview,</p>
    {/* signed with polaroids taped to the page */}
    <ul className="mt-6 grid max-w-[30rem] grid-cols-3 gap-3 sm:gap-5">
      {team.map((p, i) => (
        <li
          key={p.github}
          className={`relative ${["-rotate-3", "rotate-2 translate-y-1.5", "-rotate-1"][i]}`}
        >
          <span
            aria-hidden
            className={`absolute -top-2 left-1/2 z-10 h-4 w-12 -translate-x-1/2 bg-mist/90 shadow-[0_1px_2px_rgb(22_27_34/0.1)] ${["rotate-3", "-rotate-6", "rotate-2"][i]}`}
          />
          <figure className="bg-white p-1.5 pb-2.5 shadow-[0_10px_24px_-12px_rgb(22_27_34/0.45)] ring-1 ring-ink/5 sm:p-2 sm:pb-3">
            <Image
              src={`/team/${p.github}.jpg`}
              alt={p.name}
              width={200}
              height={200}
              sizes="(min-width: 640px) 140px, 30vw"
              className="aspect-square w-full object-cover"
            />
            <figcaption
              className={`${serif} mt-1.5 text-[15px] leading-tight text-ink sm:mt-2`}
            >
              {p.name}
            </figcaption>
          </figure>
          <a
            href={`https://github.com/${p.github}`}
            className="mt-2 block truncate text-xs text-ink/60 transition hover:text-accent-text"
          >
            @{p.github}
          </a>
        </li>
      ))}
    </ul>
    <p className="mt-8 border-t border-ink/10 pt-4 text-[15px] text-ink/70 xl:mt-auto">
      <span className="font-medium text-ink">P.S.</span> Want to say something
      back?{" "}
      <Link href="/contact" className={link}>
        Write to us
      </Link>
      , or{" "}
      <Link href="/signup" className={link}>
        build your resume
      </Link>{" "}
      and tell us how it went.
    </p>
  </>,
];

export default function About() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-28 pt-10 sm:px-6 lg:pt-16">
      {/* colour for the paper to sit on, so the sheet has somewhere to cast its shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-[18%] top-40 size-[36rem] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]"
      />

      <div className="letter-in relative max-w-[26rem] xl:w-[816px] xl:max-w-none">
        <Tilt className="relative">
          {/* the pile under the page on xl: two sheets fanned out a little (paper stays light in dark mode) */}
          <div data-theme="light" aria-hidden className="max-xl:hidden">
            <div className="letter-fan letter-under absolute inset-0 -rotate-[1.3deg] translate-x-[-6px] translate-y-3 [--depth:10] rounded-2xl bg-white shadow-[0_16px_40px_-24px_rgb(22_27_34/0.4)] ring-1 ring-ink/5" />
            <div className="letter-fan letter-under absolute inset-0 rotate-[0.9deg] translate-x-2 translate-y-1.5 [--depth:5] rounded-2xl bg-white shadow-[0_16px_40px_-24px_rgb(22_27_34/0.4)] ring-1 ring-ink/5" />
          </div>

          {/* one US Letter page at its real size on xl (816 × 1056, the editor's 100%), with 0.75 in margins */}
          <article
            data-theme="light"
            className="letter-sheet relative text-[15px] leading-[1.65] text-ink/85 xl:flex xl:aspect-[8.5/11] xl:flex-col xl:rounded-2xl xl:px-[72px] xl:py-16 xl:text-[15px]"
          >
            {parts.map((part, i) => (
              <div
                key={i}
                className={`letter-part max-xl:relative max-xl:mb-5 max-xl:flex max-xl:aspect-[8.5/11] max-xl:flex-col max-xl:rounded-2xl max-xl:px-6 max-xl:pb-4 max-xl:pt-7 xl:mt-4 xl:first:mt-0 ${i === parts.length - 1 ? "xl:flex xl:flex-1 xl:flex-col xl:pt-4" : ""}`}
              >
                {part}
                <p
                  aria-hidden
                  className="mt-auto pt-3 text-right text-xs text-ink/40 xl:hidden"
                >
                  {i + 1} of {parts.length}
                </p>
              </div>
            ))}
          </article>
        </Tilt>
      </div>

      {/* the footer's Team link (/about#team) lands here */}
      <Team serif={serif} />
    </section>
  );
}
