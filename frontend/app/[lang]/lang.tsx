"use client";

import { createContext, use } from "react";
import type { Lang } from "@/lib/i18n";

// The page's language for client components; set once by the root layout from its [lang] segment.
// Server components read it with getLang() (./server-lang.ts) instead.
const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

export const useLang = () => use(LangContext);
