import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { legal } from "../../legal/info";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share(
  "About · Rayume",
  "Rayume is built by three students at PUCTech who wanted a resume tool that writes like a person and typesets like LaTeX.",
);

const btn = "inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-medium transition active:scale-[0.97]";
const primary = `${btn} bg-accent-deep text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))]`;

// shortcut: photos are placeholders until the team sends theirs; drop a square file in public/team/ and set `photo`
const team: { name: string; github: string; photo?: string }[] = [
  { name: "Raul Kolaric", github: "raulkolaric" },
  { name: "Lorenzo Cunha", github: "Lo-cunha" },
  { name: "Thierry Nadjarian", github: "ThieNadjarian" },
];

const initials = (name: string) => name.split(" ").map((w) => w[0]).join("");

export default function About() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
        <h1 className={`${serif} max-w-3xl text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em]`}>
          We built the resume tool we wanted
        </h1>
        <div className="mt-8 grid max-w-3xl gap-5 text-lg leading-relaxed text-ink/80">
          <p>
            We are three students at PUCTech, PUC-SP in São Paulo, looking for our own first tech jobs. Every option we
            tried made us pick a trade-off. Canva looks good and reads like a ransom note to an ATS. Overleaf typesets beautifully if you
            enjoy debugging LaTeX. ChatGPT writes fast and hands you text you still have to format from scratch.
          </p>
          <p>
            So Rayume does the whole job. You tell it what you did, in your own words. It writes the bullets, keeps the soft skills a list of
            frameworks hides, tailors the resume to each job you save, and typesets it in LaTeX you never have to touch.
          </p>
        </div>
      </section>

      <section id="team" aria-labelledby="team-h" className="scroll-mt-28 bg-mist">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <h2 id="team-h" className={`${serif} text-[clamp(2.4rem,4.6vw,3.8rem)] leading-none tracking-[-0.03em]`}>
            The team
          </h2>
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {team.map((p) => (
              <li key={p.github}>
                <div className="relative aspect-square overflow-hidden rounded-[28px] bg-paper shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)]">
                  {p.photo ? (
                    <Image src={p.photo} alt={p.name} fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover" />
                  ) : (
                    <span aria-hidden className={`${serif} absolute inset-0 grid place-items-center text-6xl text-ink/25`}>
                      {initials(p.name)}
                    </span>
                  )}
                </div>
                <p className="mt-4 font-medium">{p.name}</p>
                <a
                  href={`https://github.com/${p.github}`}
                  className="text-[15px] text-ink/70 transition hover:text-ink"
                >
                  @{p.github} on GitHub
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="open-h" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <h2 id="open-h" className={`${serif} text-[clamp(2.4rem,4.6vw,3.8rem)] leading-none tracking-[-0.03em]`}>
          Built in the open
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/80">
          Rayume is a university project, and its code is public. Read it, file a bug, or tell us what your resume still gets wrong.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a href="https://github.com/PUCTech/rayume" className={primary}>
            See the code
          </a>
          <Link href="/contact" className={`glass ${btn} text-ink hover:bg-surface/40`}>
            Write to us
          </Link>
        </div>
        <p className="mt-6 text-sm text-ink/65">
          Or email{" "}
          <a href={`mailto:${legal.contact}`} className="font-medium text-accent-text underline underline-offset-2">
            {legal.contact}
          </a>
          .
        </p>
      </section>
    </>
  );
}
