"use client";

import { useEffect, useState } from "react";
import { Plugs, WarningCircle } from "@/components/icons";
import { api, say } from "@/lib/api";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { FieldError } from "../../(auth)/form";
import { day, primary } from "../../resumes/shared";
import { ask } from "../../confirm";
import { RowsSkeleton } from "../../skeletons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader } from "../frame";

type Token = { public_id: string; name: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
type Made = { public_id: string; name: string; token: string };

// where AI apps connect (docs/backend/mcp.md)
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

// each app's line on its card (blurb) and where in it the address or the snippet goes (where), by app id
type Words = Record<string, { blurb: string; where: string }>;
const text = copy({
  en: {
    apps: {
      claude: { blurb: "Web and desktop", where: "In Claude, open Settings, then Connectors, and add a custom connector." },
      chatgpt: { blurb: "Custom connectors", where: "In ChatGPT, open Settings, then Connectors, and create a custom connector." },
      grok: { blurb: "Custom connectors", where: "Go to grok.com/connectors, choose New Connector, then Custom." },
      "claude-code": { blurb: "In your terminal", where: "Run this in your terminal." },
      codex: { blurb: "OpenAI's agent", where: "Run this in your terminal, and keep the export line in your shell profile so Codex finds the token next time." },
      cursor: { blurb: "Or any mcp.json", where: "Add this to your mcp.json." },
      other: { blurb: "Any MCP client", where: "Give the app the server address and this token as a Bearer header." },
    } as Words,
    another: "Another app",
    revokeTitle: (name: string) => `Revoke "${name}"?`,
    revokeBody: "Apps using it stop working at once.",
    title: "Connected apps",
    lead: "Let an AI app read your resumes and jobs, save jobs and write resumes for you. Pick the app you use.",
    connectApp: "Connect an app",
    app: "App",
    connections: "Your connections",
    none: "No apps connected yet.",
    revoked: (d: string) => `Revoked ${d}`,
    used: (d: string) => `Used ${d}`,
    added: (d: string) => `Added ${d}, not used yet`,
    revoke: "Revoke",
    tooMany: "You have 10 tokens. Revoke one you don't use.",
    connect: (name: string) => `Connect ${name}`,
    address: "Paste this address, then sign in here to allow it. No token to copy.",
    copyAddress: "Copy address",
    makeFor: (name: string) => `Make a token for ${name}. You'll get the snippet to paste, with the token already in it.`,
    making: "Making…",
    make: "Make token",
    copyNow: "Copy it now: you won't see this token again.",
    copy: "Copy",
    copied: "Copied",
  },
  "pt-BR": {
    apps: {
      claude: { blurb: "Web e desktop", where: "No Claude, abra Settings, depois Connectors, e adicione um conector personalizado." },
      chatgpt: { blurb: "Conectores personalizados", where: "No ChatGPT, abra Settings, depois Connectors, e crie um conector personalizado." },
      grok: { blurb: "Conectores personalizados", where: "Vá em grok.com/connectors, escolha New Connector e depois Custom." },
      "claude-code": { blurb: "No seu terminal", where: "Rode isto no seu terminal." },
      codex: { blurb: "O agente da OpenAI", where: "Rode isto no seu terminal e deixe a linha do export no perfil do seu shell, para o Codex achar o token da próxima vez." },
      cursor: { blurb: "Ou qualquer mcp.json", where: "Adicione isto ao seu mcp.json." },
      other: { blurb: "Qualquer cliente MCP", where: "Passe para o app o endereço do servidor e este token como header Bearer." },
    },
    another: "Outro app",
    revokeTitle: (name: string) => `Revogar "${name}"?`,
    revokeBody: "Os apps que usam esse token param de funcionar na hora.",
    title: "Apps conectados",
    lead: "Deixe um app de IA ler seus currículos e vagas, salvar vagas e escrever currículos para você. Escolha o app que você usa.",
    connectApp: "Conectar um app",
    app: "App",
    connections: "Suas conexões",
    none: "Nenhum app conectado ainda.",
    revoked: (d: string) => `Revogado em ${d}`,
    used: (d: string) => `Usado em ${d}`,
    added: (d: string) => `Adicionado em ${d}, ainda não usado`,
    revoke: "Revogar",
    tooMany: "Você já tem 10 tokens. Revogue um que você não usa.",
    connect: (name: string) => `Conectar ${name}`,
    address: "Cole este endereço e depois entre aqui para autorizar. Nenhum token para copiar.",
    copyAddress: "Copiar endereço",
    makeFor: (name: string) => `Crie um token para ${name}. Você recebe o trecho para colar, já com o token dentro.`,
    making: "Criando…",
    make: "Criar token",
    copyNow: "Copie agora: você não vai ver este token de novo.",
    copy: "Copiar",
    copied: "Copiado",
  },
});

// The apps people pick from. "address" apps add the server as a connector and sign in here (OAuth, no token
// to copy); "token" apps get a token made in place and baked into the snippet they paste.
type App = { id: string; name: string; logo?: string; kind: "address" | "token"; snippet?: (token: string) => string };
const apps: App[] = [
  { id: "claude", name: "Claude", logo: "/logos/apps/claude.svg", kind: "address" },
  { id: "chatgpt", name: "ChatGPT", logo: "/logos/apps/openai.svg", kind: "address" },
  { id: "grok", name: "Grok", logo: "/logos/apps/grok.svg", kind: "address" },
  {
    id: "claude-code",
    name: "Claude Code",
    logo: "/logos/apps/claude-code.svg",
    kind: "token",
    snippet: (t) => `claude mcp add --transport http rayume ${server} --header "Authorization: Bearer ${t}"`,
  },
  {
    id: "codex",
    name: "Codex",
    logo: "/logos/apps/codex.svg",
    kind: "token",
    snippet: (t) => `export RAYUME_TOKEN=${t}\ncodex mcp add rayume --url ${server} --bearer-token-env-var RAYUME_TOKEN`,
  },
  {
    id: "cursor",
    name: "Cursor",
    logo: "/logos/apps/cursor.svg",
    kind: "token",
    snippet: (t) => JSON.stringify({ mcpServers: { rayume: { url: server, headers: { Authorization: `Bearer ${t}` } } } }, null, 2),
  },
  { id: "other", name: "Another app", kind: "token", snippet: (t) => t },
];

// a connection's logo, guessed from its name ("Claude", "Claude Code", "ChatGPT", "Grok" …)
export const logoFor = (name: string) => {
  const n = name.toLowerCase();
  const logo = n.includes("claude code") ? "claude-code" : n.includes("claude") ? "claude" : n.includes("codex") ? "codex" : n.includes("gpt") || n.includes("openai") ? "openai" : n.includes("grok") ? "grok" : n.includes("cursor") ? "cursor" : "";
  return logo ? `/logos/apps/${logo}.svg` : undefined;
};

function Logo({ src, size = "size-10" }: { src?: string; size?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl bg-surface shadow-card ${size}`}>
      {!src ? (
        <Plugs className="size-1/2 text-ink/70" />
      ) : src.includes("claude") ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs, nothing for next/image to optimise
        <img src={src} alt="" className="size-1/2" />
      ) : (
        // the one-colour marks take the ink as a mask, so they turn white in dark mode
        <span className="size-1/2 bg-ink" style={{ mask: `url(${src}) center / contain no-repeat` }} />
      )}
    </span>
  );
}

// Connected apps (/settings/apps): Claude, Cursor or any MCP client can work with your resumes and jobs through
// Rayume's MCP server. A token is shown once, when it's made; only its hash is kept (/me/tokens).
export function Apps() {
  const t = text[useLang()];
  const [tokens, setTokens] = useState<Token[]>();
  const [failed, setFailed] = useState("");
  const [pick, setPick] = useState(apps[0].id);
  const app = apps.find((a) => a.id === pick)!;

  useEffect(() => {
    api<Token[]>("/me/tokens").then(setTokens, (e) => setFailed(say(e)));
  }, []);

  const revoke = async (k: Token) => {
    if (!(await ask({ title: t.revokeTitle(k.name), body: t.revokeBody, action: t.revoke }))) return;
    api(`/me/tokens/${k.public_id}`, { method: "DELETE" }).then(
      () => setTokens((list) => list?.map((x) => (x.public_id === k.public_id ? { ...x, revoked_at: new Date().toISOString() } : x))),
      (e) => setFailed(say(e)),
    );
  };
  const made = (k: Made) => setTokens((list) => [{ ...k, created_at: new Date().toISOString(), last_used_at: null, revoked_at: null }, ...(list ?? [])]);

  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="max-w-5xl px-5 pb-24 sm:px-8 lg:px-10">
        <p className="max-w-2xl text-[15px] leading-relaxed text-ink/70">{t.lead}</p>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
          <section aria-label={t.connectApp} className="grid grid-cols-[minmax(0,1fr)] content-start gap-5">
            <div role="radiogroup" aria-label={t.app} className="grid grid-cols-2 gap-2.5 min-[1800px]:grid-cols-3">
              {apps.map((a) => {
                const on = a.id === pick;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPick(a.id)}
                    className={`flex items-center gap-3 rounded-2xl p-3 pr-4 text-left transition duration-200 active:scale-[0.98] ${on ? "bg-surface ring-2 ring-accent" : "bg-surface shadow-card hover:bg-ink/[0.025]"}`}
                  >
                    <Logo src={a.logo} />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">{a.id === "other" ? t.another : a.name}</span>
                      <span className="block truncate text-[13px] text-ink/70 max-sm:hidden">{t.apps[a.id].blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* keyed so each app's steps fade in fresh, and a made token never carries over to another app */}
            <Steps key={app.id} app={app} onMade={made} />
          </section>

          <section aria-labelledby="tokens-h" className="grid content-start gap-3">
            <h2 id="tokens-h" className="text-sm font-medium text-ink/70">
              {t.connections}
            </h2>
            {failed && (
              <p role="alert" className="flex items-start gap-1.5 text-sm text-error-text">
                <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
                {failed}
              </p>
            )}
            {!tokens ? (
              !failed && <RowsSkeleton count={2} />
            ) : tokens.length === 0 ? (
              <p className="text-sm text-ink/70">{t.none}</p>
            ) : (
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
                {tokens.map((k) => (
                  <li key={k.public_id} className={`flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-card transition-opacity ${k.revoked_at ? "opacity-60" : ""}`}>
                    <Logo src={logoFor(k.name)} size="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${k.revoked_at ? "line-through" : ""}`}>{k.name}</p>
                      <p className="text-[12px] text-ink/70">
                        {k.revoked_at ? t.revoked(day(k.revoked_at)) : k.last_used_at ? t.used(day(k.last_used_at)) : t.added(day(k.created_at))}
                      </p>
                    </div>
                    {!k.revoked_at && (
                      <button type="button" onClick={() => revoke(k)} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-error-text transition hover:bg-error/10 pointer-coarse:min-h-11">
                        {t.revoke}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

// the picked app's setup: the server address for connector apps, a token made in place for the rest
function Steps({ app, onMade }: { app: App; onMade: (t: Made) => void }) {
  const t = text[useLang()];
  const where = t.apps[app.id].where;
  const name = app.id === "other" ? t.another : app.name;
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const make = () => {
    setBusy(true);
    setError("");
    api<Made>("/me/tokens", { method: "POST", body: { name: app.id === "other" ? "MCP app" : app.name } })
      .then((k) => (setMade(k), onMade(k)), (e) => setError(e?.detail === "too_many_tokens" ? t.tooMany : say(e)))
      .finally(() => setBusy(false));
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl bg-ink/[0.035] p-5 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none sm:p-6">
      <div className="flex items-center gap-3">
        <Logo src={app.logo} size="size-9" />
        <h2 className="text-[17px] font-medium">{t.connect(name)}</h2>
      </div>

      {app.kind === "address" ? (
        <>
          <p className="text-sm text-ink/70">
            {where} {t.address}
          </p>
          <Copyable text={server} label={t.copyAddress} />
        </>
      ) : !made ? (
        <>
          <p className="text-sm text-ink/70">{t.makeFor(name)}</p>
          <div>
            <button type="button" onClick={make} disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
              {busy ? t.making : t.make}
            </button>
          </div>
          {error && <FieldError id="token-error">{error}</FieldError>}
        </>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            {where} <span className="font-medium text-ink">{t.copyNow}</span>
          </p>
          {app.id === "other" && <Copyable text={server} label={t.copyAddress} />}
          <Copyable text={app.snippet!(made.token)} label={t.copy} block />
        </>
      )}
    </div>
  );
}

function Copyable({ text: value, label, block }: { text: string; label: string; block?: boolean }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const copied = text[useLang()].copied;
  return (
    <div className={`${block ? "relative" : "flex items-center gap-2 pr-2"} rounded-2xl ${block ? "bg-ink text-on-ink" : "bg-surface shadow-card"}`}>
      <pre className={`overflow-x-auto py-3 pl-4 font-mono text-[13px] ${block ? "whitespace-pre-wrap break-all pr-24" : "min-w-0 flex-1 [scrollbar-width:none]"}`}>{value}</pre>
      <button
        type="button"
        onClick={() => copyToClipboard(value)}
        className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-medium transition pointer-coarse:min-h-11 ${block ? "absolute right-2 top-2 bg-white/10 hover:bg-white/20" : "bg-ink/5 hover:bg-ink/10"}`}
      >
        {isCopied ? copied : label}
      </button>
    </div>
  );
}
