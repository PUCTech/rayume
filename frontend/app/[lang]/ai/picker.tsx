"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { copy, type Lang } from "@/lib/i18n";

const text = copy({
  en: {
    copy: "Copy",
    copied: "Copied",
    pick: "Your app",
    make: "Make a token",
    address: "address",
    token: "token",
    how: { address: "Signs in to Rayume, no token to copy", token: "Takes a token you make in Settings" },
    steps: {
      claude: ["In Claude, open Settings, then Connectors, and choose Add custom connector.", "Name it Rayume and paste the address.", "Sign in to Rayume when Claude asks, and choose Allow."],
      chatgpt: ["In ChatGPT, open Settings, then Connectors, and create a custom connector.", "Name it Rayume and paste the address.", "Sign in to Rayume when ChatGPT asks, and choose Allow."],
      grok: ["Go to grok.com/connectors, choose New Connector, then Custom.", "Paste the address.", "Sign in to Rayume when Grok asks, and choose Allow."],
      "claude-code": ["Make a token in Settings, Connected apps, Claude Code. The command comes with it filled in.", "Run it in your terminal.", "Ask Claude Code about your resumes."],
      codex: ["Make a token in Settings, Connected apps, Codex. The commands come with it filled in.", "Run them in your terminal, and keep the export line in your shell profile.", "Ask Codex about your resumes."],
      cursor: ["Make a token in Settings, Connected apps, Cursor. The snippet comes with it filled in.", "Add it to your mcp.json.", "Ask Cursor’s agent about your resumes."],
    } as Record<string, string[]>,
  },
  "pt-BR": {
    copy: "Copiar",
    copied: "Copiado",
    pick: "Seu app",
    make: "Criar um token",
    address: "endereço",
    token: "token",
    how: { address: "Entra no Rayume, sem token para copiar", token: "Usa um token criado em Configurações" },
    steps: {
      claude: ["No Claude, abra Settings, depois Connectors, e escolha Add custom connector.", "Dê o nome Rayume e cole o endereço.", "Entre no Rayume quando o Claude pedir e escolha Permitir."],
      chatgpt: ["No ChatGPT, abra Settings, depois Connectors, e crie um conector personalizado.", "Dê o nome Rayume e cole o endereço.", "Entre no Rayume quando o ChatGPT pedir e escolha Permitir."],
      grok: ["Vá em grok.com/connectors, escolha New Connector e depois Custom.", "Cole o endereço.", "Entre no Rayume quando o Grok pedir e escolha Permitir."],
      "claude-code": ["Crie um token em Configurações, Apps conectados, Claude Code. O comando já vem preenchido.", "Rode no seu terminal.", "Pergunte ao Claude Code sobre seus currículos."],
      codex: ["Crie um token em Configurações, Apps conectados, Codex. Os comandos já vêm preenchidos.", "Rode no seu terminal e deixe a linha do export no perfil do seu shell.", "Pergunte ao Codex sobre seus currículos."],
      cursor: ["Crie um token em Configurações, Apps conectados, Cursor. O trecho já vem preenchido.", "Adicione ao seu mcp.json.", "Pergunte ao agente do Cursor sobre seus currículos."],
    },
  },
});

// A line to copy: the server's address, a command, or something to ask
export function CopyLine({ value, lang, mono = true }: { value: string; lang: Lang; mono?: boolean }) {
  const t = text[lang];
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-2xl bg-surface py-1.5 pl-4 pr-1.5 ring-1 ring-ink/10">
      <span className={`min-w-0 flex-1 break-words text-[14px] ${mono ? "font-mono text-[13px]" : ""}`}>{value}</span>
      <button
        type="button"
        onClick={() => copyToClipboard(value)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-[13px] font-medium transition hover:bg-ink/10 active:scale-[0.97] pointer-coarse:py-2.5"
      >
        {isCopied ? <Check aria-hidden className="size-4 text-success" /> : <Copy aria-hidden className="size-4" />}
        <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
      </button>
    </div>
  );
}

// The apps, as Settings, Connected apps lists them (settings/apps/apps.tsx): "address" apps add the server and sign
// in here (OAuth); "token" apps take a token made there, which comes with their snippet filled in.
const apps = [
  { id: "claude", name: "Claude", logo: "/logos/apps/claude.svg", kind: "address" },
  { id: "chatgpt", name: "ChatGPT", logo: "/logos/apps/openai.svg", kind: "address" },
  { id: "grok", name: "Grok", logo: "/logos/apps/grok.svg", kind: "address" },
  { id: "claude-code", name: "Claude Code", logo: "/logos/apps/claude-code.svg", kind: "token" },
  { id: "codex", name: "Codex", logo: "/logos/apps/codex.svg", kind: "token" },
  { id: "cursor", name: "Cursor", logo: "/logos/apps/cursor.svg", kind: "token" },
] as const;

const primary =
  "inline-flex items-center justify-center rounded-full bg-accent-deep px-5 py-2.5 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] pointer-coarse:py-3";

function Logo({ src }: { src: string }) {
  return src.includes("claude") ? (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs, nothing for next/image to optimise
    <img src={src} alt="" aria-hidden className="size-5" />
  ) : (
    // the one-colour marks take the ink as a mask, as on Connected apps
    <span aria-hidden className="size-5 bg-ink" style={{ mask: `url(${src}) center / contain no-repeat` }} />
  );
}

export function Picker({ lang, server }: { lang: Lang; server: string }) {
  const t = text[lang];
  const [id, setId] = useState<string>("claude");
  const app = apps.find((a) => a.id === id)!;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
      <div role="radiogroup" aria-label={t.pick} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
        {apps.map((a) => {
          const on = a.id === id;
          return (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setId(a.id)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left transition duration-200 ease-out active:scale-[0.98] ${on ? "bg-ink text-on-ink" : "bg-mist hover:bg-ink/10"}`}
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-white" : "bg-surface"}`} data-theme={on ? "light" : undefined}>
                <Logo src={a.logo} />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium">{a.name}</span>
                <span className={`block text-[12px] ${on ? "text-on-ink/70" : "text-ink/65"}`}>{a.kind === "address" ? t.address : t.token}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* keyed by app: each one eases in when picked */}
      <div key={id} className="rounded-[28px] bg-mist p-5 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 sm:p-7">
        <p className="text-[13px] text-ink/65">{t.how[app.kind]}</p>
        <ol className="mt-4 space-y-4">
          {t.steps[id].map((s, i) => (
            <li key={s} className="flex gap-3 text-[15px] leading-relaxed">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-[13px] font-medium text-accent-text ring-1 ring-ink/10">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          {app.kind === "address" ? (
            <CopyLine value={server} lang={lang} />
          ) : (
            <Link href="/settings/apps" className={primary}>
              {t.make}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
