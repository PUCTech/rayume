import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Mark } from "../logo";
import { LangSwitch } from "../lang-switch";
import { copy, type Lang } from "@/lib/i18n";
import { getLang } from "../server-lang";

const text = copy({
  en: { home: "Rayume home", terms: "Terms", privacy: "Privacy" },
  "pt-BR": { home: "Início do Rayume", terms: "Termos", privacy: "Privacidade" },
});

// The frame around the auth and recover forms: the wordmark home on top, the legal links and the language at the foot (sign up has its own: the terms by its button, the language on top).
export async function Wordmark({ lang }: { lang?: Lang }) {
  const t = text[lang ?? (await getLang())];
  return (
    <Link href="/" aria-label={t.home} className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-2 transition hover:opacity-75">
      <Mark className="h-6 w-auto" />
      <span className={`${GeistSerifRegular.className} text-[21px] leading-none`}>Rayume</span>
    </Link>
  );
}

export async function Foot({ lang, className = "" }: { lang?: Lang; className?: string }) {
  const t = text[lang ?? (await getLang())];
  const link = "rounded-full px-2 py-1 transition hover:text-ink pointer-coarse:py-3";
  return (
    <footer className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[13px] text-ink/70 ${className}`}>
      <LangSwitch className="-ml-2" />
      <div className="-mr-2 flex items-center">
        <Link href="/legal/terms" className={link}>
          {t.terms}
        </Link>
        <Link href="/legal/privacy" className={link}>
          {t.privacy}
        </Link>
      </div>
    </footer>
  );
}
