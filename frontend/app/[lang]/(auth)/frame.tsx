"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePath } from "@/lib/path";
import { Place, Plush } from "../(home)/sewn";
import { Edge } from "../edge";
import { BrandLogo } from "../(home)/brand-logo";
import { job, story } from "../(home)/story";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: { line: "Your experience, typeset for the job you want." },
  "pt-BR": { line: "Sua experiência, diagramada para a vaga que você quer." },
});

// the form settles in as the page opens
const settle = "transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0";

// Two rooms. Sign up is the pitch: the form on the left and Lucas's resume being tailored on the right (phones get
// the form alone). Sign in, reset and verify are for people who already know Rayume: one quiet sheet on the
// landing's hills, nothing else to read.
export function Frame({ head, foot, story, children }: { head: ReactNode; foot: ReactNode; story: ReactNode; children: ReactNode }) {
  const signup = usePath().endsWith("/signup");

  if (signup)
    return (
      <div className="grid min-h-dvh bg-paper font-sans text-ink antialiased lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        {/* phones: the whole page on the landing's hills, the form one white card on it; desktop: paper and the story */}
        <div className="relative isolate flex min-h-dvh flex-col px-4 sm:px-8 lg:px-12">
          <Edge name="signup" />
          <div aria-hidden className="pointer-events-none absolute inset-0 isolate -z-10 bg-(--color-water-top) lg:hidden">
            <Place hills="#7f93ff" sky="#abcef9" words />
          </div>
          <header className="flex h-16 shrink-0 items-center lg:h-20">{head}</header>
          <Shore />
          <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pt-5 pb-6 lg:pt-4 lg:pb-16">
            <div className={`rounded-[24px] bg-surface px-5 py-6 shadow-float max-lg:mx-auto max-lg:w-full sm:px-7 sm:py-8 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none ${settle}`}>{children}</div>
          </main>
          <div className="py-4 lg:border-t lg:border-ink/10 lg:py-5">{foot}</div>
        </div>
        {story}
      </div>
    );

  return (
    <Quiet head={head} foot={foot}>
      {children}
    </Quiet>
  );
}

// One card on the hills: sign in, reset, verify and /forgot-password
export function Quiet({ head, foot, children }: { head: ReactNode; foot: ReactNode; children: ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-paper font-sans text-ink antialiased">
      {/* the sky covers the whole page, so Safari's bars (the page's colour, see edge.tsx) meet it at both ends */}
      <Edge name="water" />
      <div aria-hidden className="pointer-events-none absolute inset-0 isolate -z-10 bg-(--color-water-top)">
        <Place hills="#7f93ff" sky="#abcef9" />
        <Plush who="teo" className="absolute bottom-[12svh] left-[calc(50%+17rem)] w-60 max-lg:hidden" />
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

// Sign up's opening on phones, where the story panel doesn't fit: one line on the sky and the Nubank job's terms
// drifting in one after another, the way they fall into Lucas's page on desktop.
function Shore() {
  const lang = useLang();
  return (
    <div className="pt-2 lg:hidden">
      <p className="max-w-[20ch] font-heading text-[24px] leading-[1.08] tracking-[-0.015em] motion-safe:animate-rise">{text[lang].line}</p>
      <p className="mt-3.5 flex flex-wrap items-center gap-1.5" aria-hidden>
        {job.keywords.map((k, i) => (
          <span
            key={k}
            style={{ animationDelay: `${0.25 + i * 0.12}s`, "--rise": "-18px" } as CSSProperties}
            className="rounded-full bg-surface/75 px-2.5 py-1 text-[12.5px] font-medium text-accent-text shadow-card motion-safe:animate-rise"
          >
            {k}
          </span>
        ))}
        <span className="ml-1 inline-flex items-center gap-1.5 text-[12.5px] text-ink/70">
          <BrandLogo src={job.logo} color={job.brand} size={12} />
          {story[lang].role}
        </span>
      </p>
    </div>
  );
}
