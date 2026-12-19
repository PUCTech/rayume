"use client";

import { Check, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../lang";

const words = { en: { copy: "Copy", copied: "Copied" }, "pt-BR": { copy: "Copiar", copied: "Copiado" } };

// Copy with its confirmation: quiet text that only fills on hover, so it never outweighs what it copies
export function CopyButton({ value }: { value: string }) {
  const t = words[useLang()];
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <button
      type="button"
      onClick={() => copyToClipboard(value)}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-medium text-ink/70 transition duration-200 hover:bg-ink/[0.06] hover:text-ink active:scale-[0.97] pointer-coarse:h-10"
    >
      {isCopied ? <Check aria-hidden weight="bold" className="size-3.5 text-success-text" /> : <Copy aria-hidden className="size-3.5" />}
      <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
    </button>
  );
}

// A code block in the reading flow: a light well on the paper, not a black box. Long lines scroll inside it,
// never the page, and Copy keeps its own column so a line never runs under it.
export function Code({ code }: { code: string }) {
  return (
    <div className="not-prose my-6 flex items-start overflow-hidden rounded-xl bg-ink/[0.04] text-ink">
      <pre className="min-w-0 flex-1 overflow-x-auto py-3.5 pl-4 pr-2 font-mono text-[13px] leading-[1.75] [scrollbar-width:thin]">
        <code>{code}</code>
      </pre>
      <div className="shrink-0 p-1.5">
        <CopyButton value={code} />
      </div>
    </div>
  );
}
