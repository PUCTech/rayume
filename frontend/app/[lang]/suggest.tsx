"use client";

import { useState, useSyncExternalStore } from "react";
import { Translate, X } from "@/components/icons";
import { HINT_COOKIE, LOCALE_COOKIE, readCookie, setLocaleCookie } from "@/lib/i18n";
import { useLang } from "./lang";
import { switchLanguage } from "./language";

// "See Rayume in Portuguese?" on an English page, when the proxy guessed the visitor reads Portuguese (Brazil, or
// the browser asks for it) and nothing was chosen yet. A suggestion, never a redirect: search engines crawl from
// the US, and people on a VPN or abroad would bounce. Either answer is a choice (the locale cookie), so it asks once.
// Written in the language it offers.
const asked = () => readCookie(HINT_COOKIE) === "pt-BR" && !readCookie(LOCALE_COOKIE);
const never = () => () => {};

export function Suggest() {
  const lang = useLang();
  // cookies only exist in the browser: on the server and while hydrating, nothing to suggest
  const hinted = useSyncExternalStore(never, asked, () => false);
  const [answered, setAnswered] = useState(false);
  if (lang !== "en" || !hinted || answered) return null;
  const stay = () => {
    setLocaleCookie("en");
    setAnswered(true);
  };
  return (
    <div role="dialog" aria-label="Idioma" lang="pt-BR" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4">
      <div className="pointer-events-auto flex max-w-[min(34rem,100%)] flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[26px] bg-ink py-1.5 pl-3.5 pr-1.5 text-sm text-on-ink shadow-[0_16px_40px_-14px_rgb(22_27_34/0.55)] transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-3 starting:scale-95 starting:opacity-0 sm:flex-nowrap sm:rounded-full">
        <Translate aria-hidden className="size-4 shrink-0 text-on-ink/70" />
        <span className="min-w-0 grow">Ver o Rayume em português?</span>
        <div className="flex shrink-0 items-center">
          <button type="button" onClick={() => switchLanguage("pt-BR")} className="rounded-full bg-accent-deep px-3.5 py-1 font-medium text-white transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] pointer-coarse:py-2.5">
            Mudar
          </button>
          <button type="button" onClick={stay} className="rounded-full px-3 py-1 font-medium text-white transition hover:bg-white/15 pointer-coarse:py-2.5">
            Continuar em inglês
          </button>
          <button type="button" aria-label="Fechar" onClick={stay} className="grid size-7 shrink-0 place-items-center rounded-full text-on-ink/70 transition hover:bg-white/15 hover:text-on-ink pointer-coarse:size-11">
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
