import type { Metadata } from "next";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { legal } from "../../legal/info";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share("Contact · Rayume", "How to reach the Rayume team: questions, bugs and your data.");

const ways = [
  {
    title: "Questions and press",
    body: "Anything about Rayume, the project or the team.",
    label: legal.contact,
    href: `mailto:${legal.contact}`,
  },
  {
    title: "Bugs and ideas",
    body: "Open an issue on GitHub. It is the fastest way to reach the people who can fix it.",
    label: "github.com/PUCTech/rayume",
    href: "https://github.com/PUCTech/rayume/issues",
  },
  {
    title: "Your data",
    body: "To see, correct, export or erase what we hold about you.",
    label: legal.email,
    href: `mailto:${legal.email}`,
  },
];

export default function Contact() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 lg:pt-24">
      <div className="max-w-3xl">
        <h1 className={`${serif} text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em]`}>Contact</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink/80">We are three students, so a reply can take a few days.</p>

        <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
          {ways.map((w) => (
            <li key={w.title} className="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
              <h2 className="font-medium">{w.title}</h2>
              <div className="text-[15px] leading-relaxed text-ink/70">
                <p>{w.body}</p>
                <a href={w.href} className="mt-1 inline-block break-all font-medium text-accent-text underline underline-offset-2">
                  {w.label}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
