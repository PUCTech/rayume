"use client";

import { useEffect } from "react";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Mark } from "./logo";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { title: "Something broke on our side", body: "Your resumes and jobs are safe. Try again, and if it keeps happening, tell us from Help.", ref: "Reference", retry: "Try again", resumes: "Go to your resumes" },
  "pt-BR": { title: "Algo quebrou do nosso lado", body: "Seus currículos e vagas estão seguros. Tente de novo e, se continuar acontecendo, fale com a gente pela Ajuda.", ref: "Referência", retry: "Tentar de novo", resumes: "Ir para seus currículos" },
});

// A page that crashed while drawing: say it's on us, offer a retry (re-renders the page) and a way home. The error
// itself goes to the console for us, never to the screen.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = text[useLang()];
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 py-16 font-sans text-ink antialiased">
      <div role="alert" className="w-full max-w-md text-center transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
        <Mark className="mx-auto h-10 w-auto text-accent-deep" />
        <h1 className={`${GeistSerifRegular.className} mt-8 text-[2.4rem] leading-tight tracking-[-0.02em]`}>{t.title}</h1>
        <p className="mt-3 text-[15px] text-ink/65">{t.body}</p>
        {error.digest && <p className="mt-2 text-xs text-ink/45">{t.ref} {error.digest}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="inline-flex items-center rounded-full bg-accent-deep px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent)] transition active:scale-[0.97] pointer-coarse:py-3">
            {t.retry}
          </button>
          <Link href="/resumes" className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-ink/75 ring-1 ring-ink/15 transition hover:bg-ink/5 pointer-coarse:py-3">
            {t.resumes}
          </Link>
        </div>
      </div>
    </main>
  );
}
