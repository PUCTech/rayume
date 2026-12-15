import { Suspense } from "react";
import { shareIn } from "../../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";

import { GeistSerifRegular } from "geist/font/serif/regular";
import { LoginForm } from "../form";
import { safePath } from "../../../../lib/auth";

const serif = GeistSerifRegular.className;

export const generateMetadata = shareIn({
  en: ["Sign in · Rayume", "Sign in to Rayume to pick up your resumes where you left them."],
  "pt-BR": ["Entrar · Rayume", "Entre no Rayume para continuar seus currículos de onde parou."],
});

const text = copy({
  en: { title: "Welcome back", lead: "Sign in to pick up your resumes where you left them." },
  "pt-BR": { title: "Que bom te ver de novo", lead: "Entre para continuar seus currículos de onde parou." },
});

// The query (an OAuth error, where to go next) is only known per request, so it's read inside Suspense
// and the plain form stays in the prerendered shell meanwhile.
async function Form({ searchParams }: { searchParams: PageProps<"/[lang]/login">["searchParams"] }) {
  const { error, provider, reason, redirect_to } = await searchParams;
  const known = provider === "github" || provider === "google" || provider === "linkedin" ? provider : undefined;
  const linking = error === "account_link_required" ? known : undefined;
  return <LoginForm oauthFailed={error === "oauth_failed"} reason={typeof reason === "string" ? reason : undefined} provider={known} linking={linking} redirectTo={safePath(redirect_to)} />;
}

export default async function Login({ searchParams }: PageProps<"/[lang]/login">) {
  const t = text[await getLang()];
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>{t.title}</h1>
      <p className="mt-3 text-ink/65">{t.lead}</p>
      <Suspense fallback={<LoginForm redirectTo="/resumes" idle />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
