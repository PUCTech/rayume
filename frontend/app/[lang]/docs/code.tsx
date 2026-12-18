"use client";

import { Check, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../lang";

const words = { en: { copy: "Copy", copied: "Copied" }, "pt-BR": { copy: "Copiar", copied: "Copiado" } };

// Copy with its confirmation; `dark` sits on a code block, the default on a white field
export function CopyButton({ value, dark = false }: { value: string; dark?: boolean }) {
  const t = words[useLang()];
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <button
      type="button"
      onClick={() => copyToClipboard(value)}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition duration-200 active:scale-[0.97] pointer-coarse:h-10 ${dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-ink text-on-ink hover:bg-ink/85"}`}
    >
      {isCopied ? <Check aria-hidden weight="bold" className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
      <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
    </button>
  );
}

// A code block in the docs, with Copy. Long lines scroll inside the block, never the page.
export function Code({ code }: { code: string }) {
  return (
    // the button has its own column, so a long line scrolls beside it, never under it
    <div className="not-prose my-7 flex items-start overflow-hidden rounded-2xl bg-ink text-on-ink shadow-card" data-theme="light">
      <pre className="min-w-0 flex-1 overflow-x-auto py-4 pl-5 pr-3 font-mono text-[13px] leading-[1.75] [scrollbar-width:thin]">
        <code>{code}</code>
      </pre>
      <div className="shrink-0 p-2.5">
        <CopyButton value={code} dark />
      </div>
    </div>
  );
}
