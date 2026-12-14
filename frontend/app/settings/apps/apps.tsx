"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, say } from "@/lib/api";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { FieldError, input } from "../../(auth)/form";
import { PageHeader, day, primary } from "../../resumes/shared";
import { RowsSkeleton } from "../../skeletons";

type Token = { public_id: string; name: string; created_at: string; last_used_at: string | null; revoked_at: string | null };

// where AI apps connect (docs/backend/endpoints/mcp.md)
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

// Connected apps (/settings/apps): API tokens for Rayume's MCP server, so Claude, Cursor or any MCP client can
// work with your resumes and jobs. A token is shown once, when it's made; only its hash is kept (/me/tokens).
export function Apps() {
  const [tokens, setTokens] = useState<Token[]>();
  const [failed, setFailed] = useState("");
  const [fresh, setFresh] = useState<{ name: string; token: string } | null>(null);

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

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <PageHeader title="Connected apps" className="max-w-2xl" />
      <main className="mx-auto grid max-w-2xl gap-10 px-4 pb-24 pt-8 sm:px-6">
        <p className="text-[15px] leading-relaxed text-ink/70">
          Let an AI app like Claude or Cursor read your resumes and jobs, save jobs and write resumes for you, through Rayume&apos;s MCP server. Make a token for each app, and revoke it when you stop using it.
        </p>

        <New onMade={(t) => (setFresh(t), setTokens((list) => [{ ...t, created_at: new Date().toISOString(), last_used_at: null, revoked_at: null } as Token, ...(list ?? [])]))} />

        {fresh && <Fresh {...fresh} onDone={() => setFresh(null)} />}

        <section className="grid gap-3" aria-labelledby="tokens-h">
          <h2 id="tokens-h" className="text-sm font-medium text-ink/60">
            Your tokens
          </h2>
          {failed && (
            <p role="alert" className="text-sm text-error-text">
              {failed}
            </p>
          )}
          {!tokens ? (
            !failed && <RowsSkeleton count={2} />
          ) : tokens.length === 0 ? (
            <p className="rounded-2xl bg-mist px-4 py-6 text-sm text-ink/65">No apps connected yet.</p>
          ) : (
            <ul className="grid gap-2">
              {tokens.map((t) => (
                <li key={t.public_id} className="flex items-center gap-4 rounded-2xl bg-surface px-4 py-3 ring-1 ring-ink/10">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[15px] font-medium ${t.revoked_at ? "text-ink/45 line-through" : ""}`}>{t.name}</p>
                    <p className="text-[13px] text-ink/55">
                      Made {day(t.created_at)} · {t.revoked_at ? `revoked ${day(t.revoked_at)}` : t.last_used_at ? `last used ${day(t.last_used_at)}` : "not used yet"}
                    </p>
                  </div>
                  {!t.revoked_at && (
                    <button type="button" onClick={() => revoke(t)} className="rounded-full px-3 py-1.5 text-sm font-medium text-error-text transition hover:bg-error/10 pointer-coarse:min-h-11">
                      Revoke
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <Setup />
      </main>
    </div>
  );
}

function New({ onMade }: { onMade: (t: { public_id: string; name: string; token: string }) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Name it after the app, like Claude.");
    setBusy(true);
    api<{ public_id: string; name: string; token: string }>("/me/tokens", { method: "POST", body: { name: name.trim() } })
      .then((t) => (onMade(t), setName("")), (e) => setError(e?.detail === "too_many_tokens" ? "You have 10 tokens. Revoke one you don't use." : say(e)))
      .finally(() => setBusy(false));
  };
  return (
    <form noValidate onSubmit={submit} className="grid gap-3">
      <label className="block text-sm font-medium">
        New token
        <input
          id="token-name"
          value={name}
          maxLength={60}
          placeholder="Claude"
          onChange={(e) => (setName(e.target.value), setError(""))}
          aria-invalid={!!error}
          aria-describedby={error ? "token-name-error" : undefined}
          className={`${input} font-normal`}
        />
        {error && <FieldError id="token-name-error">{error}</FieldError>}
      </label>
      <div>
        <button type="submit" disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
          {busy ? "Making…" : "Make token"}
        </button>
      </div>
    </form>
  );
}

// the token, once: copied now or never seen again
function Fresh({ name, token, onDone }: { name: string; token: string; onDone: () => void }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  return (
    <section role="status" className="grid gap-3 rounded-[28px] bg-mist p-5">
      <p className="text-[15px] font-medium">Copy the token for {name} now. You won&apos;t see it again.</p>
      <code className="block break-all rounded-2xl bg-surface px-4 py-3 font-mono text-sm ring-1 ring-ink/10">{token}</code>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => copyToClipboard(token)} className={`${primary} pointer-coarse:py-3`}>
          {isCopied ? "Copied" : "Copy token"}
        </button>
        <button type="button" onClick={onDone} className="rounded-full px-4 py-2 text-sm font-medium text-ink/70 ring-1 ring-ink/15 transition hover:bg-ink/5 pointer-coarse:min-h-11">
          Done
        </button>
      </div>
    </section>
  );
}

// how to plug a token into the common clients
function Setup() {
  const claude = `claude mcp add --transport http rayume ${server} --header "Authorization: Bearer YOUR_TOKEN"`;
  const json = JSON.stringify({ mcpServers: { rayume: { url: server, headers: { Authorization: "Bearer YOUR_TOKEN" } } } }, null, 2);
  return (
    <section className="grid gap-4" aria-labelledby="setup-h">
      <h2 id="setup-h" className="text-sm font-medium text-ink/60">
        Connect an app
      </h2>
      <p className="text-sm text-ink/70">
        Server address: <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-[13px]">{server}</code>
      </p>
      <div className="grid gap-1">
        <p className="text-sm font-medium">Claude, ChatGPT and apps that connect by address</p>
        <p className="text-sm text-ink/70">Add the server address as a connector. The app sends you here to allow it, and it shows up in your tokens above, no token to copy.</p>
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Claude Code</p>
        <pre className="overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-[13px] text-on-ink">{claude}</pre>
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Cursor and other apps with an mcp.json</p>
        <pre className="overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-[13px] text-on-ink">{json}</pre>
      </div>
    </section>
  );
}
