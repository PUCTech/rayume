"use client";

import { Check, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../lang";

const words = { en: { copy: "Copy", copied: "Copied" }, "pt-BR": { copy: "Copiar", copied: "Copiado" } };

// A code block in the docs, with Copy. Long lines wrap rather than scroll the page sideways.
export function Code({ code }: { code: string }) {
  const t = words[useLang()];
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <div className="not-prose group relative my-6 rounded-2xl bg-ink text-on-ink" data-theme="light">
      <pre className="overflow-hidden whitespace-pre-wrap break-all px-5 py-4 pr-24 font-mono text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={() => copyToClipboard(code)}
        className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-white/20 active:scale-[0.97] pointer-coarse:py-2.5"
      >
        {isCopied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
      </button>
    </div>
  );
}
