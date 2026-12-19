import type { ReactNode } from "react";
import { Foot, Wordmark } from "./chrome";
import { Story } from "./story";

// Sign in and sign up: the form on the left, calm and on paper, and Lucas's resume being tailored on the right.
// Phones get the form alone, first thing on the screen.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-paper font-sans text-ink antialiased lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      <div className="flex min-h-dvh flex-col px-5 sm:px-8 lg:px-12">
        <header className="flex h-20 shrink-0 items-center">
          <Wordmark />
        </header>
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pt-4 pb-12 lg:pb-16">
          {/* the form settles in as the page opens */}
          <div className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">{children}</div>
        </main>
        <Foot className="border-t border-ink/10 py-5" />
      </div>
      <Story />
    </div>
  );
}
