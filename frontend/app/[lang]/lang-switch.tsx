"use client";

import { FlagBR, FlagUS } from "@/components/flags";
import { indexed, langs, type Lang } from "@/lib/i18n";
import { useLang } from "./lang";
import { switchLanguage } from "./language";

const names: Record<Lang, string> = { en: "English", "pt-BR": "Português" };

const look = "flex items-center gap-1.5 rounded-full px-2 py-1 transition hover:text-ink disabled:text-ink disabled:font-medium pointer-coarse:py-3";

const Name = ({ lang }: { lang: Lang }) => (
  <>
    {lang === "pt-BR" ? <FlagBR aria-hidden className="shrink-0" /> : <FlagUS aria-hidden className="shrink-0" />}
    {names[lang]}
  </>
);

// English | Português, each in its own language: the current one marked, the other switches (and saves to the
// account when signed in). Portuguese is a real link, the only one a crawler finds to each Portuguese page. In the footer and on the sign-in pages; signed in, it's Settings → Languages or ⌘K.
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  return (
    <p className={`flex items-center gap-1 ${className}`}>
      {langs.map((l, i) => (
        <span key={l} className="contents">
          {i > 0 && <span aria-hidden className="text-ink/25">|</span>}
          {l === "pt-BR" && l !== lang ? (
            <a href={indexed("", l)} hrefLang={l} lang={l} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); switchLanguage(l); }} className={look}>
              <Name lang={l} />
            </a>
          ) : (
            <button type="button" lang={l} aria-current={l === lang ? "true" : undefined} disabled={l === lang} onClick={() => switchLanguage(l)} className={look}>
              <Name lang={l} />
            </button>
          )}
        </span>
      ))}
    </p>
  );
}
