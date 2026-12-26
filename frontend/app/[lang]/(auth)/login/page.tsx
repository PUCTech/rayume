import { Suspense, type ReactNode } from "react";
import { shareIn } from "../../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";

import { LoginForm } from "../form";
import { safePath } from "../../../../lib/auth";


export const generateMetadata = shareIn({
  en: ["Sign in · Rayume", "Sign in to Rayume to pick up your resumes where you left them."],
  "pt-BR": ["Entrar · Rayume", "Entre no Rayume para continuar seus currículos de onde parou."],
});

const text = copy({
  en: { title: "Welcome back" },
  "pt-BR": { title: "Que bom te ver de novo" },
});

// The query (an OAuth error, where to go next) is only known per request, so it's read inside Suspense
// and the plain form stays in the prerendered shell meanwhile.
async function Form({ searchParams, heading }: { searchParams: PageProps<"/[lang]/login">["searchParams"]; heading: ReactNode }) {
  const { error, provider, reason, redirect_to } = await searchParams;
  const known = provider === "github" || provider === "google" || provider === "linkedin" ? provider : undefined;
  const linking = error === "account_link_required" ? known : undefined;
  return <LoginForm heading={heading} oauthFailed={error === "oauth_failed"} reason={typeof reason === "string" ? reason : undefined} provider={known} linking={linking} redirectTo={safePath(redirect_to)} />;
}

export default async function Login({ searchParams }: PageProps<"/[lang]/login">) {
  const t = text[await getLang()];
  // the form shows it, since the code step has a heading of its own
  const heading = <h1 className="font-heading text-[28px] leading-[1.05] tracking-[-0.02em] sm:text-[32px]">{t.title}</h1>;
  return (
    <Suspense fallback={<LoginForm heading={heading} redirectTo="/home" idle />}>
      <Form searchParams={searchParams} heading={heading} />
    </Suspense>
  );
}
