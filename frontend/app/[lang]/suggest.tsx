"use client";

import { useState, useSyncExternalStore } from "react";
import { FlagBR } from "@/components/flags";
import { X } from "@/components/icons";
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
  // a full-width bar above the nav (Apple's and Shopify's pattern): first thing on the page, pushes it down, covers nothing
  return (
    <div role="region" aria-label="Idioma" lang="pt-BR" className="grid grid-rows-[1fr] bg-ink text-on-ink transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none starting:grid-rows-[0fr]">
      <div className="overflow-hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:flex-nowrap">
          <FlagBR aria-hidden className="shrink-0 text-[20px]" />
          <p className="min-w-0 grow text-[15px] font-medium leading-snug">Ver o Rayume em português?</p>
          {/* beside the question on phones, so the two answers fit one line below it; last on desktop */}
          <button type="button" aria-label="Fechar" onClick={stay} className="grid size-9 shrink-0 place-items-center rounded-full text-on-ink/70 transition hover:bg-white/15 hover:text-on-ink pointer-coarse:size-11 lg:order-last">
            <X aria-hidden className="size-4" />
          </button>
          <div className="flex w-full shrink-0 items-center gap-1 whitespace-nowrap lg:w-auto">
            <button type="button" onClick={() => switchLanguage("pt-BR")} className="rounded-full bg-accent-deep px-5 py-2 text-sm font-medium text-white transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] pointer-coarse:py-3">
              Mudar para português
            </button>
            <button type="button" onClick={stay} className="rounded-full px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15 pointer-coarse:py-3">
              Continuar em inglês
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
