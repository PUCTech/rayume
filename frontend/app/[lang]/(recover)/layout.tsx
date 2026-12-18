import type { ReactNode } from "react";
import { Foot, Wordmark } from "../(auth)/chrome";

// Getting back into an account (/forgot-password): the auth pages' form column on its own, centred on the paper, so
// the steps are the only thing to read.
export default function RecoverLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper px-5 font-sans text-ink antialiased sm:px-8 lg:px-12">
      <header className="flex h-20 shrink-0 items-center">
        <Wordmark />
      </header>
      <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pt-4 pb-16">
        <div className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">{children}</div>
      </main>
      <Foot className="border-t border-ink/10 py-5" />
    </div>
  );
}
