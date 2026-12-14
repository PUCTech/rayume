import type { Metadata } from "next";
import Link from "next/link";
import { Bug, Mail, ShieldCheck } from "lucide-react";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { legal } from "../../legal/info";
import { Stamp } from "../stamp";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share("Contact · Rayume", "How to reach the Rayume team: questions, bugs and your data.");

const cards = [
  {
    Icon: Mail,
    title: "Say hi",
    body: "Questions about Rayume, the project or the three of us. Press and partnerships too.",
    label: legal.contact,
    href: `mailto:${legal.contact}`,
  },
  {
    Icon: Bug,
    title: "Report a bug",
    body: "Open an issue on GitHub with what you did and what you expected. It's the fastest way to a fix.",
    label: "Open an issue",
    href: "https://github.com/PUCTech/rayume/issues/new",
  },
  {
    Icon: ShieldCheck,
    title: "Your data",
    body: "To see, correct, export or erase what we hold about you. We answer these first.",
    label: legal.email,
    href: `mailto:${legal.email}`,
  },
];

// Three postcards, tilted a little from lg like they were dropped on a desk; straight on phones so they read cleanly.
const tilt = ["lg:-rotate-1", "lg:translate-y-6 lg:rotate-1", "lg:-rotate-[0.5deg]"];

export default function Contact() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 lg:pt-24">
      <div className="flex items-start justify-between gap-8">
        <div>
          <h1 className={`${serif} text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em]`}>Write to us</h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-ink/70">
            Three students read every message, usually between classes, so give us a few days.
          </p>
        </div>
        <Stamp className="relative mr-2 mt-2 shrink-0 max-sm:hidden" />
      </div>

      {/* white sheets keep their light look in dark mode */}
      <ul data-theme="light" className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {cards.map(({ Icon, title, body, label, href }, i) => (
          <li
            key={title}
            className={`flex flex-col rounded-2xl bg-white p-6 text-ink shadow-[0_20px_48px_-24px_rgb(22_27_34/0.45)] sm:p-7 ${tilt[i]}`}
          >
            <span className="grid size-10 place-items-center rounded-full bg-accent/10 text-accent-text">
              <Icon aria-hidden className="size-5" />
            </span>
            <h2 className={`${serif} mt-6 text-[1.75rem] leading-tight tracking-[-0.02em]`}>{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{body}</p>
            {/* the dashed rule is the postcard's address line */}
            <div className="mt-auto pt-8">
              <a
                href={href}
                className="block border-t border-dashed border-ink/20 pt-4 font-medium break-all text-accent-text underline-offset-4 hover:underline"
              >
                {label}
              </a>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-16 text-[15px] text-ink/65 lg:mt-20">
        Curious who you&apos;re writing to?{" "}
        <Link href="/about" className="font-medium text-accent-text underline underline-offset-2">
          Read our letter
        </Link>
        .
      </p>
    </section>
  );
}
