import type { Metadata } from "next";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Mark } from "./logo";

export const metadata: Metadata = { title: "Page not found · Rayume", robots: { index: false } };

// Any address the site doesn't have: say so plainly and offer the two ways back.
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 py-16 font-sans text-ink antialiased">
      <div className="w-full max-w-md text-center transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
        <Mark className="mx-auto h-10 w-auto text-accent-deep" />
        <p className="mt-8 text-sm font-medium tabular-nums text-ink/50">404</p>
        <h1 className={`${GeistSerifRegular.className} mt-2 text-[2.4rem] leading-tight tracking-[-0.02em]`}>This page isn&apos;t here</h1>
        <p className="mt-3 text-[15px] text-ink/65">The link may be old, or the resume or job it pointed to was deleted.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/resumes" className="inline-flex items-center rounded-full bg-accent-deep px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent)] transition active:scale-[0.97] pointer-coarse:py-3">
            Go to your resumes
          </Link>
          <Link href="/" className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-ink/75 ring-1 ring-ink/15 transition hover:bg-ink/5 pointer-coarse:py-3">
            Rayume home
          </Link>
        </div>
      </div>
    </main>
  );
}
