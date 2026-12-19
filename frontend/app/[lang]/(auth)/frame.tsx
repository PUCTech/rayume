"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Pool } from "../(home)/backdrop";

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
        <div className="flex min-h-dvh flex-col px-5 sm:px-8 lg:px-12">
          <header className="flex h-20 shrink-0 items-center">{head}</header>
          <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pt-4 pb-12 lg:pb-16">
            <div className={settle}>{children}</div>
          </main>
          <div className="border-t border-ink/10 py-5">{foot}</div>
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
