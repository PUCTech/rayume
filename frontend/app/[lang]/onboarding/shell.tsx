"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePath } from "@/lib/path";
import { Check, X } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { ApiError, authed, currentUser, type User } from "@/lib/auth";
import { Mark } from "../logo";
import { steps } from "./store";
import { copy, pageLang } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    offline: "We couldn't reach Rayume. Check your connection and try again.",
    busy: "That's a lot of tries in a minute. Wait a moment and try again.",
    daily: "You've used today's AI. It opens up again over the next 24 hours; editing by hand still works.",
    session: "Your session ended. Sign in again to carry on.",
    stumbled: "Rayume stumbled on that one. Try again; it usually works the second time.",
    broke: "Something broke. Try again.",
    steps: "Steps",
    backTo: (label: string) => `Back to ${label}`,
    step: (n: number, of: number, label: string) => `Step ${n} of ${of}: ${label}`,
    later: "Finish later",
    back: "Back",
    skip: "Skip",
  },
  "pt-BR": {
    offline: "Não conseguimos falar com o Rayume. Confira sua conexão e tente de novo.",
    busy: "Muitas tentativas em um minuto. Espere um pouco e tente de novo.",
    daily: "Você usou a IA de hoje. Ela volta aos poucos nas próximas 24 horas; editar à mão continua funcionando.",
    session: "Sua sessão acabou. Entre de novo para continuar.",
    stumbled: "O Rayume tropeçou nessa. Tente de novo; normalmente dá certo na segunda vez.",
    broke: "Algo quebrou. Tente de novo.",
    steps: "Passos",
    backTo: (label: string) => `Voltar para ${label}`,
    step: (n: number, of: number, label: string) => `Passo ${n} de ${of}: ${label}`,
    later: "Terminar depois",
    back: "Voltar",
    skip: "Pular",
  },
});

// a step's title and the line under it (docs/design/SYSTEM.md, Type: page title in the app); callers add font-heading
export const heading = "max-w-[20ch] text-[30px] leading-[1.08] tracking-[-0.02em] sm:text-[36px]";
export const lede = "mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink/70 sm:text-[16px]";
// the design doc's primary button, at the auth forms' size
export const next = buttonClass({ size: "lg" });
const secondary = buttonClass({ variant: "secondary", size: "lg" });

// what to tell the user when a call fails; "empty" means there's nothing to write a resume from
export function explain(e: unknown): string {
  const t = text[pageLang()];
  if (e instanceof ApiError) {
    if (e.status === 0) return t.offline;
    if (e.status === 429) return e.detail === "daily_limit" ? t.daily : t.busy;
    if (e.status === 400 && e.detail === "no_experiences") return "empty";
    if (e.status === 401) return t.session;
    return t.stumbled;
  }
  return e instanceof Error ? e.message : t.broke;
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
  const path = usePath();
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [user, setUser] = useState<User | null>(null);
  const at = Math.max(0, steps.findIndex((s) => s.path === path));
  // which way the step came from, worked out while rendering (React's "adjust state on a prop change")
  const [was, setWas] = useState({ at, back: false });
  if (was.at !== at) setWas({ at, back: at < was.at });

  // Someone who has been through onboarding (users.onboarded_at), or who has a resume already (an account that came
  // back through signup's GitHub, Google or LinkedIn button), goes on to /home. GET /me, not the session
  // the token came with: onboarding may have ended since. Checked once, on entering, and never on the last step,
  // which marks it done itself. authed, not api: a 401 is the effect below's to handle.
  // shortcut: the /resumes check covers the minute a new site can run before the API's migration; drop it later
  useEffect(() => {
    if (location.pathname === steps.at(-1)!.path) return;
    Promise.all([authed<User>("GET", "/me"), authed<unknown[]>("GET", "/resumes")]).then(
      ([me, resumes]) => (me.onboarded || resumes.length > 0) && router.replace("/home"),
      () => {},
    );
  }, [router]);

  useEffect(() => {
    currentUser()
      .then((u) => (u ? setUser(u) : router.replace(`${"/login"}?${new URLSearchParams({ redirect_to: path })}`)))
      .catch((e) => e instanceof ApiError && e.status === 401 && router.replace("/login"));
  }, [path, router, lang]);

  const later = (
    <Link href="/resumes" aria-label={t.later} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink lg:flex lg:h-10 lg:w-auto lg:-ml-3 lg:px-3 lg:text-[14px] lg:font-medium">
      <X aria-hidden className="size-5 lg:hidden" />
      <span aria-hidden className="max-lg:hidden">{t.later}</span>
    </Link>
  );

  return (
    <div className="min-h-dvh w-full lg:grid lg:h-dvh lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      {/* Phones: a bar on top with the step's name, the four bars and the way out. Desktop: a rail on the left that
          lists the steps, the done ones going back to theirs */}
      <aside className="sticky top-0 z-10 bg-paper/95 px-5 pt-2 backdrop-blur sm:px-8 lg:static lg:flex lg:flex-col lg:border-r lg:border-ink/10 lg:bg-transparent lg:px-8 lg:py-6 lg:backdrop-blur-none">
        <div className="flex h-12 items-center justify-between lg:h-auto">
          <span aria-hidden className="flex items-center gap-2">
            <Mark className="h-6 w-auto text-ink" />
            <span className={`${GeistSerifRegular.className} text-[21px] leading-none max-lg:hidden`}>Rayume</span>
            {/* keyed: the label slides in with its step */}
            <span key={path} className="text-[14px] text-ink/70 transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 lg:hidden">
              {steps[at].label[lang]}
            </span>
          </span>
          <div className="-mr-2.5 lg:hidden">{later}</div>
        </div>
        <nav aria-label={t.steps} className="lg:mt-16">
          <ol className="flex gap-1.5 lg:flex-col lg:gap-1">
            {steps.map((s, i) => {
              const done = i < at;
              const inside = (
                <>
                  {/* phones: a bar, filling as the step opens */}
                  <span className="block h-1 overflow-hidden rounded-full bg-ink/10 transition group-hover:bg-ink/20 lg:hidden">
                    {i <= at && (
                      <span
                        key={i === at ? path : undefined}
                        className={`block h-full w-full origin-left rounded-full bg-accent-deep ${i === at ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:scale-x-0" : ""}`}
                      />
                    )}
                  </span>
                  {/* desktop: a numbered mark, a tick once done, and the step's name */}
                  <span
                    className={`hidden size-7 shrink-0 place-items-center rounded-full text-[13px] font-medium tabular-nums transition duration-300 lg:grid ${done ? "bg-accent-deep text-white" : i === at ? "bg-surface text-ink shadow-[0_0_0_1.5px_var(--color-ink)]" : "text-ink/70 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-ink)_18%,transparent)]"}`}
                  >
                    {done ? <Check weight="bold" className="size-3.5" /> : i + 1}
                  </span>
                  <span className={`hidden text-[14px] transition-colors lg:block ${i === at ? "font-medium text-ink" : "text-ink/70 group-hover:text-ink"}`}>{s.label[lang]}</span>
                </>
              );
              const row = "group block flex-1 py-3 lg:flex lg:items-center lg:gap-3 lg:rounded-full lg:py-2 lg:pr-3 lg:pl-1";
              // the last step writes the resume: going back from it would leave it half done
              return (
                <li key={s.path} className="flex-1 lg:flex-none">
                  {done && at < steps.length - 1 ? (
                    <Link href={s.path} aria-label={t.backTo(s.label[lang])} className={`${row} transition hover:bg-ink/[0.04]`}>
                      {inside}
                    </Link>
                  ) : (
                    <span aria-current={i === at ? "step" : undefined} className={row}>
                      {inside}
                      <span className="sr-only">{t.step(i + 1, steps.length, s.label[lang])}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        {/* the last step has its own, under the sheet, until the resume is written */}
        {at < steps.length - 1 && <div className="mt-auto max-lg:hidden">{later}</div>}
      </aside>
      <main className="flex min-h-[calc(100dvh-4.75rem)] flex-col lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-width:thin]">
        <div
          key={path}
          className={`mx-auto flex w-full max-w-[600px] flex-1 flex-col px-5 pt-6 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:opacity-0 sm:px-8 lg:pt-[min(14vh,8rem)] ${was.back ? "starting:-translate-x-6" : "starting:translate-x-6"}`}
        >
          <SignedIn value={!!user}>{children}</SignedIn>
        </div>
      </main>
    </div>
  );
}

// the row at the bottom of every step: Back (not on the first), Skip when the step is optional, then the main action
export function Actions({ back, skip, children }: { back?: string; skip?: string; children: ReactNode }) {
  const t = text[useLang()];
  return (
    // sticky, so on a phone the buttons stay on screen under a long step; the fade keeps what scrolls under it legible
    <div className="sticky bottom-0 mt-auto flex flex-wrap items-center gap-3 bg-gradient-to-t from-paper from-70% to-transparent pt-10 pb-6 lg:pb-10">
      {back && (
        <Link href={back} className={secondary}>
          {t.back}
        </Link>
      )}
      {skip && (
        <Link href={skip} className={buttonClass({ variant: "ghost", size: "lg" })}>
          {t.skip}
        </Link>
      )}
      <div className="ml-auto">{children}</div>
    </div>
  );
}
