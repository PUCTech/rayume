"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authed, currentUser, type User } from "@/lib/auth";
import { say } from "@/lib/api";
import { copy, pageLang } from "@/lib/i18n";

const text = copy({
  en: {
    offline: "We couldn't reach Rayume. Check your connection and try again.",
    busy: "That's a lot of tries in a minute. Wait a moment and try again.",
    daily: "You've used today's AI. It opens up again over the next 24 hours; editing by hand still works.",
    session: "Your session ended. Sign in again to carry on.",
    stumbled: "Rayume stumbled on that one. Try again; it usually works the second time.",
    broke: "Something broke. Try again.",
  },
  "pt-BR": {
    offline: "Não conseguimos falar com o Rayume. Confira sua conexão e tente de novo.",
    busy: "Muitas tentativas em um minuto. Espere um pouco e tente de novo.",
    daily: "Você usou a IA de hoje. Ela volta aos poucos nas próximas 24 horas; editar à mão continua funcionando.",
    session: "Sua sessão acabou. Entre de novo para continuar.",
    stumbled: "O Rayume tropeçou nessa. Tente de novo; normalmente dá certo na segunda vez.",
    broke: "Algo quebrou. Tente de novo.",
  },
});

// what to tell the user when a call fails; "empty" means there's nothing to write a resume from
export function explain(e: unknown): string {
  const t = text[pageLang()];
  if (e instanceof ApiError) {
    if (e.status === 0) return t.offline;
    if (e.status === 429) return e.detail === "daily_limit" ? t.daily : e.detail === "plan_limit" ? say(e) : t.busy;
    if (e.status === 400 && e.detail === "no_experiences") return "empty";
    if (e.status === 401) return t.session;
    return t.stumbled;
  }
  return e instanceof Error ? e.message : t.broke;
}

// The model sometimes answers "busy" and the API retries with backoff for up to a minute or so: after this
// long the page says so instead of spinning silently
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

// the page mounts only once the user is known: it reads this tab's storage and the API from the first render
export function Signed({ children }: { children: ReactNode }) {
  return use(SignedIn) ? children : null;
}

// Signed out, onboarding sends you to sign in and back here; already onboarded, on to your resumes, unless there's no
// experience left to write one from: then it's open again.
export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Someone who has been through onboarding (users.onboarded_at), or who has a resume already (an account that came
  // back through signup's GitHub, Google or LinkedIn button), goes on to /home. GET /me, not the session
  // the token came with: onboarding may have ended since. Checked once, on entering. authed, not api: a 401 is the
  // effect below's to handle.
  // shortcut: the /resumes check covers the minute a new site can run before the API's migration; drop it later
  useEffect(() => {
    Promise.all([authed<User>("GET", "/me"), authed<unknown[]>("GET", "/resumes"), authed<unknown[]>("GET", "/experiences")]).then(
      ([me, resumes, experiences]) => (me.onboarded || resumes.length > 0) && experiences.length > 0 && router.replace("/home"),
      () => {},
    );
  }, [router]);

  useEffect(() => {
    currentUser()
      .then((u) => (u ? setUser(u) : router.replace(`/login?${new URLSearchParams({ redirect_to: "/onboarding" })}`)))
      .catch((e) => e instanceof ApiError && e.status === 401 && router.replace("/login"));
  }, [router]);

  return <SignedIn value={!!user}>{children}</SignedIn>;
}
