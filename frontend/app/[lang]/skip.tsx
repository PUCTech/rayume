"use client";

import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({ en: { skip: "Skip to content" }, "pt-BR": { skip: "Pular para o conteúdo" } });

// The first stop inside a menu, out of sight until the keyboard reaches it. It lands on the page's id="content".
export function SkipLink() {
  return (
    <a
      href="#content"
      className="fixed left-4 top-2 z-[60] flex h-11 -translate-y-20 items-center rounded-full bg-ink px-5 text-[14px] font-medium text-paper transition-transform duration-150 focus:translate-y-0 motion-reduce:transition-none"
    >
      {text[useLang()].skip}
    </a>
  );
}
