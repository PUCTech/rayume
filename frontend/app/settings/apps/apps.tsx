"use client";

import { useEffect, useState } from "react";
import { Plugs } from "@/components/icons";
import { api, say } from "@/lib/api";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { FieldError } from "../../(auth)/form";
import { PageHeader, day, primary } from "../../resumes/shared";
import { RowsSkeleton } from "../../skeletons";

type Token = { public_id: string; name: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
type Made = { public_id: string; name: string; token: string };

// where AI apps connect (docs/backend/endpoints/mcp.md)
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

// The apps people pick from. "address" apps add the server as a connector and sign in here (OAuth, no token
// to copy); "token" apps get a token made in place and baked into the snippet they paste.
type App = { id: string; name: string; logo?: string; blurb: string; kind: "address" | "token"; where?: string; snippet?: (token: string) => string };
const apps: App[] = [
  { id: "claude", name: "Claude", logo: "/logos/apps/claude.svg", blurb: "Web and desktop", kind: "address", where: "In Claude, open Settings, then Connectors, and add a custom connector." },
  { id: "chatgpt", name: "ChatGPT", logo: "/logos/apps/openai.svg", blurb: "Custom connectors", kind: "address", where: "In ChatGPT, open Settings, then Connectors, and create a custom connector." },
  { id: "grok", name: "Grok", logo: "/logos/apps/grok.svg", blurb: "Custom connectors", kind: "address", where: "Go to grok.com/connectors, choose New Connector, then Custom." },
  {
    id: "claude-code",
    name: "Claude Code",
    logo: "/logos/apps/claude-code.svg",
    blurb: "In your terminal",
    kind: "token",
    where: "Run this in your terminal.",
    snippet: (t) => `claude mcp add --transport http rayume ${server} --header "Authorization: Bearer ${t}"`,
  },
  {
    id: "codex",
    name: "Codex",
    logo: "/logos/apps/codex.svg",
    blurb: "OpenAI's agent",
    kind: "token",
    where: "Run this in your terminal, and keep the export line in your shell profile so Codex finds the token next time.",
    snippet: (t) => `export RAYUME_TOKEN=${t}\ncodex mcp add rayume --url ${server} --bearer-token-env-var RAYUME_TOKEN`,
  },
  {
    id: "cursor",
    name: "Cursor",
    logo: "/logos/apps/cursor.svg",
    blurb: "Or any mcp.json",
    kind: "token",
    where: "Add this to your mcp.json.",
    snippet: (t) => JSON.stringify({ mcpServers: { rayume: { url: server, headers: { Authorization: `Bearer ${t}` } } } }, null, 2),
  },
  { id: "other", name: "Another app", blurb: "Any MCP client", kind: "token", where: "Give the app the server address and this token as a Bearer header.", snippet: (t) => t },
];

// a connection's logo, guessed from its name ("Claude", "Claude Code", "ChatGPT", "Grok" …)
export const logoFor = (name: string) => {
  const n = name.toLowerCase();
  const logo = n.includes("claude code") ? "claude-code" : n.includes("claude") ? "claude" : n.includes("codex") ? "codex" : n.includes("gpt") || n.includes("openai") ? "openai" : n.includes("grok") ? "grok" : n.includes("cursor") ? "cursor" : "";
  return logo ? `/logos/apps/${logo}.svg` : undefined;
};

function Logo({ src, size = "size-10" }: { src?: string; size?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl bg-surface ring-1 ring-ink/10 ${size}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs, nothing for next/image to optimise */}
      {src ? <img src={src} alt="" className="size-1/2" /> : <Plugs className="size-1/2 text-ink/60" />}
    </span>
  );
}

// Connected apps (/settings/apps): Claude, Cursor or any MCP client can work with your resumes and jobs through
// Rayume's MCP server. A token is shown once, when it's made; only its hash is kept (/me/tokens).
export function Apps() {
  const [tokens, setTokens] = useState<Token[]>();
  const [failed, setFailed] = useState("");
  const [pick, setPick] = useState(apps[0].id);
  const app = apps.find((a) => a.id === pick)!;

  useEffect(() => {
    api<Token[]>("/me/tokens").then(setTokens, (e) => setFailed(say(e)));
  }, []);

  const revoke = (t: Token) => {
    if (!confirm(`Revoke "${t.name}"? Apps using it stop working at once.`)) return;
    api(`/me/tokens/${t.public_id}`, { method: "DELETE" }).then(
      () => setTokens((list) => list?.map((x) => (x.public_id === t.public_id ? { ...x, revoked_at: new Date().toISOString() } : x))),
      (e) => setFailed(say(e)),
    );
  };
  const made = (t: Made) => setTokens((list) => [{ ...t, created_at: new Date().toISOString(), last_used_at: null, revoked_at: null }, ...(list ?? [])]);

  return (
    <div className="text-ink">
      <PageHeader title="Connected apps" className="max-w-5xl" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-3 sm:px-6">
        <p className="max-w-2xl text-[15px] leading-relaxed text-ink/70">Let an AI app read your resumes and jobs, save jobs and write resumes for you. Pick the app you use.</p>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
          <section aria-label="Connect an app" className="grid content-start gap-5">
            <div role="radiogroup" aria-label="App" className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
              {apps.map((a) => {
                const on = a.id === pick;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPick(a.id)}
                    className={`flex items-center gap-3 rounded-3xl p-3 pr-4 text-left transition duration-200 active:scale-[0.98] ${on ? "bg-surface shadow-[0_12px_32px_-16px_color-mix(in_srgb,var(--color-accent)_60%,transparent)] ring-2 ring-accent" : "bg-mist/60 ring-1 ring-ink/5 hover:bg-mist"}`}
                  >
                    <Logo src={a.logo} />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">{a.name}</span>
                      <span className="block truncate text-[13px] text-ink/55 max-sm:hidden">{a.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* keyed so each app's steps fade in fresh, and a made token never carries over to another app */}
            <Steps key={app.id} app={app} onMade={made} />
          </section>

          <section aria-labelledby="tokens-h" className="grid content-start gap-3">
            <h2 id="tokens-h" className="text-sm font-medium text-ink/60">
              Your connections
            </h2>
            {failed && (
              <p role="alert" className="text-sm text-error-text">
                {failed}
              </p>
            )}
            {!tokens ? (
              !failed && <RowsSkeleton count={2} />
            ) : tokens.length === 0 ? (
              <p className="rounded-2xl bg-mist px-4 py-5 text-sm text-ink/65">No apps connected yet.</p>
            ) : (
              <ul className="grid gap-2">
                {tokens.map((t) => (
                  <li key={t.public_id} className={`flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-ink/10 transition-opacity ${t.revoked_at ? "opacity-60" : ""}`}>
                    <Logo src={logoFor(t.name)} size="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${t.revoked_at ? "line-through" : ""}`}>{t.name}</p>
                      <p className="truncate text-[12px] text-ink/55">
                        {t.revoked_at ? `Revoked ${day(t.revoked_at)}` : t.last_used_at ? `Used ${day(t.last_used_at)}` : `Added ${day(t.created_at)}, not used yet`}
                      </p>
                    </div>
                    {!t.revoked_at && (
                      <button type="button" onClick={() => revoke(t)} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-error-text transition hover:bg-error/10 pointer-coarse:min-h-11">
                        Revoke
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
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const make = () => {
    setBusy(true);
    setError("");
    api<Made>("/me/tokens", { method: "POST", body: { name: app.id === "other" ? "MCP app" : app.name } })
      .then((t) => (setMade(t), onMade(t)), (e) => setError(e?.detail === "too_many_tokens" ? "You have 10 tokens. Revoke one you don't use." : say(e)))
      .finally(() => setBusy(false));
  };

  return (
    <div className="grid gap-4 rounded-[28px] bg-mist/60 p-5 ring-1 ring-ink/5 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none sm:p-6">
      <div className="flex items-center gap-3">
        <Logo src={app.logo} size="size-9" />
        <h2 className="text-[17px] font-medium">Connect {app.name}</h2>
      </div>

      {app.kind === "address" ? (
        <>
          <p className="text-sm text-ink/70">{app.where} Paste this address, then sign in here to allow it. No token to copy.</p>
          <Copyable text={server} label="Copy address" />
        </>
      ) : !made ? (
        <>
          <p className="text-sm text-ink/70">Make a token for {app.name}. You&apos;ll get the snippet to paste, with the token already in it.</p>
          <div>
            <button type="button" onClick={make} disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
              {busy ? "Making…" : "Make token"}
            </button>
          </div>
          {error && <FieldError id="token-error">{error}</FieldError>}
        </>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            {app.where} <span className="font-medium text-ink">Copy it now: you won&apos;t see this token again.</span>
          </p>
          {app.id === "other" && <Copyable text={server} label="Copy address" />}
          <Copyable text={app.snippet!(made.token)} label="Copy" block />
        </>
      )}
    </div>
  );
}

function Copyable({ text, label, block }: { text: string; label: string; block?: boolean }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  return (
    <div className={`relative rounded-2xl ${block ? "bg-ink text-on-ink" : "bg-surface ring-1 ring-ink/10"}`}>
      <pre className={`overflow-x-auto py-3 pl-4 pr-24 font-mono text-[13px] ${block ? "whitespace-pre-wrap break-all" : ""}`}>{text}</pre>
      <button
        type="button"
        onClick={() => copyToClipboard(text)}
        className={`absolute right-2 top-2 rounded-full px-3 py-1 text-[13px] font-medium transition pointer-coarse:min-h-11 ${block ? "bg-white/10 hover:bg-white/20" : "bg-ink/5 hover:bg-ink/10"}`}
      >
        {isCopied ? "Copied" : label}
      </button>
    </div>
  );
}
