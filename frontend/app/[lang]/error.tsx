"use client";

import { useEffect } from "react";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Button, ButtonLink } from "@/components/site";
import { Mark } from "./logo";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { title: "Something broke on our side", body: "Your resumes and jobs are safe. Try again, and if it keeps happening, tell us from Help.", ref: "Reference", retry: "Try again", resumes: "Go to your resumes", home: "Rayume home" },
  "pt-BR": { title: "Algo quebrou do nosso lado", body: "Seus currículos e vagas estão seguros. Tente de novo e, se continuar acontecendo, fale com a gente pela Ajuda.", ref: "Referência", retry: "Tentar de novo", resumes: "Ir para seus currículos", home: "Início do Rayume" },
});

// A page that crashed while drawing: say it's on us, offer a retry (re-renders the page) and a way home. The error
// itself goes to the console for us, never to the screen.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = text[useLang()];
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-dvh flex-col bg-paper px-5 font-sans text-ink antialiased sm:px-8 lg:px-12">
      <header className="flex h-20 shrink-0 items-center">
        <Link href="/" aria-label={t.home} className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-2 transition hover:opacity-75">
          <Mark className="h-6 w-auto" />
          <span className={`${GeistSerifRegular.className} text-[21px] leading-none`}>Rayume</span>
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center pt-4 pb-24">
        <div role="alert" className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
          <h1 className="font-heading max-w-[18ch] text-[36px] leading-[1.05] tracking-[-0.02em] sm:text-[44px]">{t.title}</h1>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink/70">{t.body}</p>
          {error.digest && (
            <p className="mt-3 text-[13px] text-ink/70">
              {t.ref} <span className="tabular-nums">{error.digest}</span>
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={reset} size="lg">
              {t.retry}
            </Button>
            <ButtonLink href="/resumes" variant="secondary" size="lg">
              {t.resumes}
            </ButtonLink>
          </div>
        </div>
      </main>
    </div>
  );
}
