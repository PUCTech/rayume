"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { X } from "@/components/icons";
import { ApiError, authed, currentUser, type User } from "@/lib/auth";
import { Mark } from "../logo";
import { steps } from "./store";

export const heading = "text-[clamp(2rem,8vw,2.4rem)] leading-[1.05] tracking-[-0.03em] text-balance";
export const lede = "mt-3 text-pretty text-ink/65";
// the design doc's primary button, at the auth forms' size
export const next =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent-deep px-6 py-3.5 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-70";
const secondary = "rounded-full bg-paper px-5 py-3.5 text-[15px] font-medium text-ink/70 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25 active:scale-[0.97] lg:bg-surface";

// what to tell the user when a call fails; "empty" means there's nothing to write a resume from
export function explain(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 0) return "We couldn't reach Rayume. Check your connection and try again.";
    if (e.status === 429) return "That's a lot of tries in a minute. Wait a moment and try again.";
    if (e.status === 400 && e.detail === "no_experiences") return "empty";
    if (e.status === 401) return "Your session ended. Sign in again to carry on.";
    return "Rayume stumbled on that one. Try again; it usually works the second time.";
  }
  return e instanceof Error ? e.message : "Something broke. Try again.";
}

// Gemini's free tier sometimes answers "busy" and the API retries with backoff for up to a minute or so: after this
// long a step says so instead of spinning silently
export const SLOW_MS = 20_000;
export function useSlow(waiting: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const id = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [waiting]);
  return waiting && slow;
}

const SignedIn = createContext(false);

// a step mounts only once the user is known: they read this tab's storage and the API from the first render
export function Signed({ children }: { children: ReactNode }) {
  return use(SignedIn) ? children : null;
}

// Story-style: one bar per step across the top, the done ones full, the current one filling as it opens.
// Signed out, it sends you to sign in and back here; already onboarded, on to your resumes.
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const at = Math.max(0, steps.findIndex((s) => s.path === path));
  // which way the step came from, worked out while rendering (React's "adjust state on a prop change")
  const [was, setWas] = useState({ at, back: false });
  if (was.at !== at) setWas({ at, back: at < was.at });

  // Someone who has been through onboarding (users.onboarded_at), or who has a resume already (an account that came
  // back through signup's GitHub, Google or LinkedIn button), goes on to their resumes. GET /me, not the session
  // the token came with: onboarding may have ended since. Checked once, on entering, and never on the last step,
  // which marks it done itself. authed, not api: a 401 is the effect below's to handle.
  // shortcut: the /resumes check covers the minute a new site can run before the API's migration; drop it later
  useEffect(() => {
    if (location.pathname === steps.at(-1)!.path) return;
    Promise.all([authed<User>("GET", "/me"), authed<unknown[]>("GET", "/resumes")]).then(
      ([me, resumes]) => (me.onboarded || resumes.length > 0) && router.replace("/resumes"),
      () => {},
    );
  }, [router]);

  useEffect(() => {
    currentUser()
      .then((u) => (u ? setUser(u) : router.replace(`/login?${new URLSearchParams({ redirect_to: path })}`)))
      .catch((e) => e instanceof ApiError && e.status === 401 && router.replace("/login"));
  }, [path, router]);

  return (
    <div className="relative flex min-h-dvh w-full flex-col bg-paper px-4 pt-3 pb-6 sm:px-6 lg:h-[min(48rem,calc(100dvh-4rem))] lg:min-h-0 lg:w-[30rem] lg:rounded-[36px] lg:bg-surface lg:px-8 lg:pt-4 lg:shadow-[0_32px_80px_-32px_rgb(22_27_34/0.45),0_1px_2px_rgb(22_27_34/0.06)] lg:ring-1 lg:ring-ink/5">
      {/* a done bar goes back to its step, as tapping back does in a story; py-3 makes each a usable target */}
      <nav aria-label="Steps" className="-my-3 flex gap-1.5">
        {steps.map((s, i) => {
          const bar = (
            <span className="block h-1 overflow-hidden rounded-full bg-ink/10 transition group-hover:bg-ink/20">
              {i <= at && (
                <span
                  key={i === at ? path : undefined}
                  className={`block h-full w-full rounded-full bg-accent-deep ${i === at ? "transition-[width] duration-700 ease-out motion-reduce:transition-none starting:w-0" : ""}`}
                />
              )}
            </span>
          );
          // the last step writes the resume: going back from it would leave it half done
          return i < at && at < steps.length - 1 ? (
            <Link key={s.path} href={s.path} aria-label={`Back to ${s.label}`} className="group flex-1 py-3">
              {bar}
            </Link>
          ) : (
            <span key={s.path} aria-current={i === at ? "step" : undefined} className="flex-1 py-3">
              {bar}
              <span className="sr-only">
                Step {i + 1} of {steps.length}: {s.label}
              </span>
            </span>
          );
        })}
      </nav>
      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm text-ink/60">
          <Mark className="h-5 w-auto text-ink" />
          {/* keyed: the label slides in with its step */}
          <span key={path} className="transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0">
            {steps[at].label}
          </span>
        </span>
        <Link href="/resumes" aria-label="Finish later" className="-mr-2 grid size-10 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
          <X aria-hidden className="size-5" />
        </Link>
      </div>
      {/* -mx-1 px-1: room for the selected card's ring and focus rings inside the scroller */}
      <main className="mt-6 -mx-1 flex min-h-0 flex-1 flex-col px-1 lg:overflow-y-auto lg:[scrollbar-width:thin]">
        <div
          key={path}
          className={`flex flex-1 flex-col transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:opacity-0 ${was.back ? "starting:-translate-x-6" : "starting:translate-x-6"}`}
        >
          <SignedIn value={!!user}>{children}</SignedIn>
        </div>
      </main>
    </div>
  );
}

// the row at the bottom of every step: Back (not on the first), Skip when the step is optional, then the main action
export function Actions({ back, skip, children }: { back?: string; skip?: string; children: ReactNode }) {
  return (
    // sticky, so on a phone the buttons stay on screen under a long step; the fade keeps what scrolls under it legible
    <div className="sticky bottom-0 mt-auto flex flex-wrap items-center gap-3 bg-gradient-to-t from-paper from-75% to-transparent pt-8 pb-1 lg:from-surface">
      {back && (
        <Link href={back} className={secondary}>
          Back
        </Link>
      )}
      {skip && (
        <Link href={skip} className="px-2 py-3.5 text-[15px] font-medium text-ink/60 transition hover:text-ink">
          Skip
        </Link>
      )}
      <div className="ml-auto">{children}</div>
    </div>
  );
}
