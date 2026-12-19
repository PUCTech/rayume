"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Pool } from "../(home)/backdrop";
import { BrandLogo } from "../(home)/brand-logo";
import { job, story } from "../(home)/story";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: { line: "Your experience, typeset for the job you want." },
  "pt-BR": { line: "Sua experiência, diagramada para a vaga que você quer." },
});

// Two rooms. Sign up is the pitch: the form on the left and Lucas's resume being tailored on the right (phones get
// the form alone). Sign in, reset and verify are for people who already know Rayume: one quiet sheet on the
// landing's water, faint, nothing else to read.
export function Frame({ head, foot, story, children }: { head: ReactNode; foot: ReactNode; story: ReactNode; children: ReactNode }) {
  const signup = usePathname().endsWith("/signup");
  // the form settles in as the page opens
  const settle = "transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0";

  if (signup)
    return (
      <div className="grid min-h-dvh bg-paper font-sans text-ink antialiased lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className="flex min-h-dvh flex-col">
          <Shore head={head} />
          <header className="hidden h-20 shrink-0 items-center px-12 lg:flex">{head}</header>
          {/* on phones the form is a sheet pulled over the water, as in the extension's popup */}
          <div className="relative -mt-7 flex flex-1 flex-col rounded-t-[28px] bg-paper px-5 sm:px-8 lg:mt-0 lg:rounded-none lg:px-12">
            <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pt-8 pb-12 lg:pt-4 lg:pb-16">
              <div className={settle}>{children}</div>
            </main>
            <div className="border-t border-ink/10 py-5">{foot}</div>
          </div>
        </div>
        {story}
      </div>
    );

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-paper font-sans text-ink antialiased">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-70 [mask-image:linear-gradient(to_bottom,black_45%,transparent)] [[data-theme=dark]_&]:opacity-80">
        <Pool />
      </div>
      <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-4 sm:px-6">
        <header className="flex h-20 shrink-0 items-center justify-center">{head}</header>
        <main className="flex flex-1 flex-col justify-center pb-10">
          <div className={`rounded-[24px] bg-surface px-6 py-8 shadow-float sm:px-9 sm:py-10 ${settle}`}>{children}</div>
        </main>
        <div className="py-5">{foot}</div>
      </div>
    </div>
  );
}

// Sign up's first screen on phones, where the story panel doesn't fit: the landing's water, the line, and the Nubank
// job's terms drifting in one after another, the way they fall into Lucas's page on desktop.
function Shore({ head }: { head: ReactNode }) {
  const lang = useLang();
  return (
    <div className="relative isolate overflow-hidden px-5 pt-4 pb-14 sm:px-8 lg:hidden">
      <Pool />
      <header className="flex h-12 items-center">{head}</header>
      <p className="mt-7 max-w-[17ch] font-heading text-[32px] leading-[1.04] tracking-[-0.02em] motion-safe:animate-rise">{text[lang].line}</p>
      <p className="mt-6 flex flex-wrap gap-1.5" aria-hidden>
        {job.keywords.map((k, i) => (
          <span
            key={k}
            style={{ animationDelay: `${0.25 + i * 0.12}s`, "--rise": "-18px" } as CSSProperties}
            className="rounded-full bg-surface/75 px-3 py-1.5 text-[13px] font-medium text-accent-text shadow-card backdrop-blur-sm motion-safe:animate-rise"
          >
            {k}
          </span>
        ))}
      </p>
      <p className="mt-3 flex items-center gap-2 text-[13px] text-ink/70">
        <BrandLogo src={job.logo} color={job.brand} size={14} />
        {story[lang].role}, {job.company}
      </p>
    </div>
  );
}
