"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CaretDown, Check, Copy, Plugs, WarningCircle } from "@/components/icons";
import { ease, useStill } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { api, say } from "@/lib/api";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { FieldError } from "../../(auth)/form";
import { day, primary, secondary } from "../../resumes/shared";
import { ask } from "../../confirm";
import { LoadingLabel } from "../../loading-label";
import { Mark } from "../../logo";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader, group, settingsMain } from "../frame";

type Token = { public_id: string; name: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
type Made = { public_id: string; name: string; token: string };

// what a token for an app that isn't listed is called
const other = "MCP app";
// where AI apps connect (docs/backend/mcp.md)
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

// each app's line on its card (blurb) and where in it the address or the snippet goes (where), by app id
type Words = Record<string, { blurb: string; where: string }>;
// the first things worth asking a connected app
type Asks = string[];
const text = copy({
  en: {
    apps: {
      claude: { blurb: "Web and desktop", where: "In Claude's connectors, choose Add, then Add custom connector. Name it Rayume and paste the address." },
      chatgpt: { blurb: "On a paid plan", where: "In ChatGPT on the web, open Settings, Apps, Advanced settings, and turn on Developer mode. Choose Create app and paste the address." },
      grok: { blurb: "Custom connectors", where: "In Grok's connectors, choose New Connector, then Custom, and paste the address." },
      "claude-code": { blurb: "In your terminal", where: "Run this in your terminal." },
      codex: { blurb: "OpenAI's agent", where: "Run this in your terminal, and keep the export line in your shell profile so Codex finds the token next time." },
      cursor: { blurb: "Or any mcp.json", where: "Add this to your mcp.json." },
      other: { blurb: "Any MCP client", where: "Give the app the server address and this token as a Bearer header." },
    } as Words,
    another: "Another app",
    revokeTitle: (name: string) => `Revoke "${name}"?`,
    revokeBody: "Apps using it stop working at once.",
    title: "Connected apps",
    lead: "Ask Claude or ChatGPT to tailor a resume, find what you sent a company, or check your email for answers. Pick the app you use.",
    guide: "What it can do",
    app: "App",
    connections: "Your connections",
    isOn: "connected",
    showRevoked: (n: number) => `${n} revoked`,
    revoked: (d: string) => `Revoked ${d}`,
    used: (d: string) => `Used ${d}`,
    added: (d: string) => `Added ${d}, not used yet`,
    revoke: "Revoke",
    tooMany: "You have 10 tokens. Revoke one you don't use.",
    connect: (name: string) => `Connect ${name}`,
    first: "Copy this address.",
    allow: "Rayume opens. Choose Allow, and you're connected.",
    open: (name: string) => `Open ${name}`,
    connected: (name: string) => `${name} is connected`,
    tryIt: "Start a new chat there and ask:",
    asks: ["Tailor my resume to this job:", "Check my email for news about my applications.", "What's next in my job search?"] as Asks,
    again: "Connect it again",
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
      claude: { blurb: "Web e desktop", where: "Nos conectores do Claude, escolha Add e depois Add custom connector. Dê o nome Rayume e cole o endereço." },
      chatgpt: { blurb: "Num plano pago", where: "No ChatGPT da web, abra Settings, Apps, Advanced settings e ligue o Developer mode. Escolha Create app e cole o endereço." },
      grok: { blurb: "Conectores personalizados", where: "Nos conectores do Grok, escolha New Connector e depois Custom, e cole o endereço." },
      "claude-code": { blurb: "No seu terminal", where: "Rode isto no seu terminal." },
      codex: { blurb: "O agente da OpenAI", where: "Rode isto no seu terminal e deixe a linha do export no perfil do seu shell, para o Codex achar o token da próxima vez." },
      cursor: { blurb: "Ou qualquer mcp.json", where: "Adicione isto ao seu mcp.json." },
      other: { blurb: "Qualquer cliente MCP", where: "Passe para o app o endereço do servidor e este token como header Bearer." },
    },
    another: "Outro app",
    revokeTitle: (name: string) => `Revogar "${name}"?`,
    revokeBody: "Os apps que usam esse token param de funcionar na hora.",
    title: "Apps conectados",
    lead: "Peça ao Claude ou ao ChatGPT para adaptar um currículo, achar o que você mandou a uma empresa ou ver no seu e-mail se responderam. Escolha o app que você usa.",
    guide: "O que ele pode fazer",
    app: "App",
    connections: "Suas conexões",
    isOn: "conectado",
    showRevoked: (n: number) => (n === 1 ? "1 revogada" : `${n} revogadas`),
    revoked: (d: string) => `Revogado em ${d}`,
    used: (d: string) => `Usado em ${d}`,
    added: (d: string) => `Adicionado em ${d}, ainda não usado`,
    revoke: "Revogar",
    tooMany: "Você já tem 10 tokens. Revogue um que você não usa.",
    connect: (name: string) => `Conectar ${name}`,
    first: "Copie este endereço.",
    allow: "O Rayume abre. Escolha Permitir, e está conectado.",
    open: (name: string) => `Abrir ${name}`,
    connected: (name: string) => `${name} está conectado`,
    tryIt: "Abra um chat novo lá e peça:",
    asks: ["Adapta meu currículo pra esta vaga:", "Vê no meu e-mail se tem novidade das minhas candidaturas.", "O que vem agora na minha busca por emprego?"] as Asks,
    again: "Conectar de novo",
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
type App = { id: string; name: string; logo?: string; kind: "address" | "token"; opens?: string; snippet?: (token: string) => string };
const apps: App[] = [
  { id: "claude", name: "Claude", logo: "/logos/apps/claude.svg", kind: "address", opens: "https://claude.ai/customize/connectors" },
  { id: "chatgpt", name: "ChatGPT", logo: "/logos/apps/openai.svg", kind: "address", opens: "https://chatgpt.com" },
  { id: "grok", name: "Grok", logo: "/logos/apps/grok.svg", kind: "address", opens: "https://grok.com/connectors" },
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
// whether a connection is this app's: Claude and Claude Code share a logo
const isFor = (name: string, app: App) =>
  !app.logo ? name === other : logoFor(name) === app.logo && (!app.id.startsWith("claude") || /code/i.test(name) === (app.id === "claude-code"));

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

// the app, the line to Rayume, Rayume: a light runs along it until they're connected (here and on /connect)
export function Wire({ logo, fast, on }: { logo?: string; fast?: boolean; on?: boolean }) {
  return (
    <div aria-hidden className="flex items-center gap-3">
      <Logo src={logo} size="size-14" />
      <span className="relative h-px flex-1">
        {on ? (
          <>
            <span className="absolute inset-0 origin-left bg-success transition duration-500 ease-out starting:scale-x-0 motion-reduce:transition-none" />
            <span className="absolute left-1/2 top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-success text-white transition delay-200 duration-300 ease-out starting:scale-50 starting:opacity-0 motion-reduce:transition-none">
              <Check weight="bold" className="size-3.5" />
            </span>
          </>
        ) : (
          <>
            <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_3px,transparent_3px_8px)] opacity-20" />
            <span className={`absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent animate-flow motion-reduce:hidden ${fast ? "[animation-duration:0.7s]" : ""}`} />
          </>
        )}
      </span>
      <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-ink text-on-ink">
        <Mark className="h-7 w-auto" />
      </span>
    </div>
  );
}

// Connected apps (/settings/apps): Claude, Cursor or any MCP client can work with your resumes and jobs through
// Rayume's MCP server. A token is shown once, when it's made; only its hash is kept (/me/tokens).
export function Apps() {
  const t = text[useLang()];
  const still = useStill();
  const [tokens, setTokens] = useState<Token[]>();
  const [failed, setFailed] = useState("");
  const [pick, setPick] = useState(apps[0].id);
  const [showRevoked, setShowRevoked] = useState(false);
  const app = apps.find((a) => a.id === pick)!;

  useEffect(() => {
    api<Token[]>("/me/tokens").then(setTokens, (e) => setFailed(say(e)));
    // back from allowing the app in its own tab: it's on the list now
    const again = () => document.visibilityState === "visible" && api<Token[]>("/me/tokens").then(setTokens, () => {});
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, []);
  const live = tokens?.filter((k) => !k.revoked_at) ?? [];
  const revoked = tokens?.filter((k) => k.revoked_at) ?? [];
  // an app that connects by address is on as soon as it's allowed; a token, once something used it
  const isOn = (a: App) => live.some((k) => isFor(k.name, a) && (a.kind === "address" || k.last_used_at));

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
      <SettingsHeader
        title={t.title}
        lead={
          <>
            {t.lead}{" "}
            <Link href="/docs/tools" className="whitespace-nowrap font-medium text-accent-text underline decoration-accent-text/30 underline-offset-4 transition hover:decoration-accent-text">
              {t.guide}
            </Link>
          </>
        }
      />
      <main className={settingsMain}>
        {failed && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-2xl bg-error/10 px-4 py-3 text-[14px] text-error-text">
            <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
            {failed}
          </p>
        )}

        {/* one sheet: the apps along its top, the picked one's setup under them */}
        <div className="rounded-2xl bg-surface shadow-card">
          {/* on a phone the chat apps take the first row and the coding ones the second */}
          <div role="radiogroup" aria-label={t.app} className="grid grid-cols-12 gap-1 border-b border-ink/10 p-2 sm:grid-cols-7">
            {apps.map((a, i) => {
              const on = a.id === pick;
              return (
                <label
                  key={a.id}
                  className={`relative flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-lg pb-2.5 pt-3 sm:px-1 transition duration-200 active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-accent-text sm:col-span-1 ${i < 3 ? "col-span-4" : "col-span-3"} ${on ? "" : "text-ink/70 hover:bg-ink/[0.03] hover:text-ink"}`}
                >
                  {on && <motion.span aria-hidden layoutId="picked-app" transition={still ? { duration: 0 } : { duration: 0.35, ease }} className="absolute inset-0 rounded-lg bg-tint" />}
                  <span className="relative">
                    <Logo src={a.logo} />
                    {isOn(a) && (
                      <span aria-hidden className="absolute -right-1.5 -top-1.5 grid size-[18px] place-items-center rounded-full bg-success text-white ring-2 ring-surface">
                        <Check weight="bold" className="size-2.5" />
                      </span>
                    )}
                  </span>
                  <span className="relative max-w-full truncate text-[12px] font-medium sm:text-[13px]">
                    {a.id === "other" ? t.another : a.name}
                    {isOn(a) && <span className="sr-only">, {t.isOn}</span>}
                  </span>
                  <input type="radio" name="app" checked={on} onChange={() => setPick(a.id)} className="absolute inset-0 cursor-pointer opacity-0" />
                </label>
              );
            })}
          </div>

          {/* keyed so each app's steps fade in fresh, and a made token never carries over to another app */}
          {tokens || failed ? <Steps key={app.id} app={app} on={isOn(app)} onMade={made} /> : <StepsSkeleton />}
        </div>

        {!!tokens?.length && (
          <section aria-labelledby="tokens-h" className="mt-10">
            <h2 id="tokens-h" className="pb-3 text-[15px] font-medium">
              {t.connections}
            </h2>
            {!!live.length && (
              <ul className={group}>
                {live.map((k) => (
                  <Connection key={k.public_id} name={k.name} when={k.last_used_at ? t.used(day(k.last_used_at)) : t.added(day(k.created_at))}>
                    <button type="button" onClick={() => revoke(k)} className="rounded-full px-3 py-1.5 text-[14px] font-medium text-ink/70 transition hover:bg-error/10 hover:text-error-text active:scale-[0.98] pointer-coarse:min-h-11">
                      {t.revoke}
                      <span className="sr-only"> {k.name}</span>
                    </button>
                  </Connection>
                ))}
              </ul>
            )}
            {!!revoked.length && (
              <>
                <button
                  type="button"
                  aria-expanded={showRevoked}
                  onClick={() => setShowRevoked(!showRevoked)}
                  className={`-ml-3 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11 ${live.length ? "mt-3" : ""}`}
                >
                  {t.showRevoked(revoked.length)}
                  <CaretDown aria-hidden className={`size-3.5 transition-transform duration-200 motion-reduce:transition-none ${showRevoked ? "rotate-180" : ""}`} />
                </button>
                <div inert={!showRevoked} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${showRevoked ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}>
                  {/* room for the card's shadow, which the fold would cut */}
                  <div className="-mx-1 min-h-0 overflow-hidden px-1">
                    <ul className={`${group} mb-1 mt-2`}>
                      {revoked.map((k) => (
                        <Connection key={k.public_id} name={k.name} when={t.revoked(day(k.revoked_at!))} />
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function Connection({ name, when, children }: { name: string; when: string; children?: ReactNode }) {
  return (
    <li className="flex min-h-16 items-center gap-3.5 px-4 py-3">
      <Logo src={logoFor(name)} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] font-medium ${children ? "" : "text-ink/70"}`}>{name}</p>
        <p className="text-[13px] text-ink/70">{when}</p>
      </div>
      {children}
    </li>
  );
}

const stage = "grid grid-cols-[minmax(0,1fr)] gap-6 p-5 sm:p-8";

// the picked app's setup: the server address for connector apps, a token made in place for the rest; once it's
// connected, what to ask it first
function Steps({ app, on, onMade }: { app: App; on: boolean; onMade: (t: Made) => void }) {
  const t = text[useLang()];
  const { blurb, where } = t.apps[app.id];
  const name = app.id === "other" ? t.another : app.name;
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);
  // the step they're on: the address copied, then the app opened. The blue button moves with it
  const [at, setAt] = useState(1);

  const done = on && !made && !again;
  const make = () => {
    setBusy(true);
    setError("");
    api<Made>("/me/tokens", { method: "POST", body: { name: app.id === "other" ? other : app.name } })
      .then((k) => (setMade(k), onMade(k)), (e) => setError(e?.detail === "too_many_tokens" ? t.tooMany : say(e)))
      .finally(() => setBusy(false));
  };

  return (
    <div className={`${stage} transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none`}>
      <div>
        <div className="max-w-72">
          <Wire logo={app.logo} fast={busy} on={done} />
        </div>
        <h2 className="mt-6 font-heading text-[22px] leading-tight tracking-[-0.01em]" aria-live="polite">
          {done ? t.connected(name) : t.connect(name)}
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-ink/70">{done ? t.tryIt : blurb}</p>
      </div>

      {done ? (
        <>
          <ul className={group}>
            {t.asks.map((ask) => (
              <Ask key={ask}>{ask}</Ask>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            {app.opens && (
              <a href={app.opens} target="_blank" rel="noreferrer noopener" className={primary}>
                {t.open(name)}
              </a>
            )}
            <button type="button" onClick={() => setAgain(true)} className={app.opens ? quiet : secondary}>
              {t.again}
            </button>
          </div>
        </>
      ) : app.kind === "address" ? (
        <ol className="grid grid-cols-[minmax(0,1fr)] text-[15px] leading-relaxed">
          <Step n={1} at={at}>
            <p>{t.first}</p>
            <div className="mt-3">
              <Copyable text={server} label={t.copyAddress} main={at === 1} onCopy={() => setAt((n) => Math.max(n, 2))} />
            </div>
          </Step>
          <Step n={2} at={at}>
            <p className="max-w-[56ch]">{where}</p>
            <a href={app.opens} target="_blank" rel="noreferrer noopener" onClick={() => setAt(3)} className={`${at === 2 ? primary : secondary} mt-3`}>
              {t.open(name)}
            </a>
          </Step>
          <Step n={3} at={at}>
            <p>{t.allow}</p>
          </Step>
        </ol>
      ) : !made ? (
        <div>
          <p className="max-w-[56ch] text-[15px] leading-relaxed">{t.makeFor(name)}</p>
          <button type="button" onClick={make} disabled={busy} className={`${primary} mt-4`}>
            {busy ? t.making : t.make}
          </button>
          {error && <FieldError id="token-error">{error}</FieldError>}
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <p className="max-w-[56ch] text-[15px] leading-relaxed text-ink/70">
            {where} <span className="font-medium text-ink">{t.copyNow}</span>
          </p>
          {app.id === "other" && <Copyable text={server} label={t.copyAddress} />}
          <Copyable text={app.snippet!(made.token)} label={t.copy} main block />
        </div>
      )}
    </div>
  );
}

const quiet = "inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] pointer-coarse:h-11";

// a numbered step on the line to the next: ticked once done, blue while it's the one to do
function Step({ n, at, children }: { n: number; at: number; children: ReactNode }) {
  return (
    <li className="group relative flex gap-4 pb-7 last:pb-0">
      <span aria-hidden className="absolute bottom-1 left-[13px] top-8 w-px bg-ink/10 group-last:hidden" />
      <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-medium transition-colors duration-300 ${n < at ? "bg-mint text-success-text" : n === at ? "bg-tint text-accent-text" : "bg-ink/[0.05] text-ink/70"}`}>
        {n < at ? <Check weight="bold" className="size-3.5 transition duration-300 starting:scale-50 starting:opacity-0 motion-reduce:transition-none" /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}

// an address or a snippet with its copy button; main: copying it is what to do now
function Copyable({ text: value, label, block, main, onCopy }: { text: string; label: string; block?: boolean; main?: boolean; onCopy?: () => void }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const copied = text[useLang()].copied;
  return (
    <div className={`flex gap-2 rounded-2xl bg-ink/[0.04] p-1.5 ${block ? "flex-col" : "max-sm:flex-col sm:items-center"}`}>
      <pre className={`min-w-0 flex-1 px-3 py-2 font-mono text-[13px] leading-relaxed ${block ? "whitespace-pre-wrap break-all" : "overflow-x-auto [scrollbar-width:none]"}`}>{value}</pre>
      <button type="button" onClick={() => (copyToClipboard(value), onCopy?.())} className={`${main ? primary : secondary} ${block ? "self-end" : ""}`}>
        {isCopied ? <Check aria-hidden weight="bold" className="size-4" /> : <Copy aria-hidden className="size-4" />}
        <span aria-live="polite">{isCopied ? copied : label}</span>
      </button>
    </div>
  );
}

// something to ask the app: the whole line copies it
function Ask({ children }: { children: string }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const t = text[useLang()];
  return (
    <li className="group">
      <button type="button" onClick={() => copyToClipboard(children)} className="flex min-h-13 w-full items-center gap-3 px-4 py-3 text-left text-[15px] transition-colors duration-200 hover:bg-ink/[0.025] group-first:rounded-t-2xl group-last:rounded-b-2xl">
        <span className="min-w-0 flex-1">{children}</span>
        <span aria-live="polite" className={`flex shrink-0 items-center gap-1.5 text-[13px] font-medium ${isCopied ? "text-success-text" : "text-ink/70"}`}>
          {isCopied ? <Check aria-hidden weight="bold" className="size-4" /> : <Copy aria-hidden className="size-4" />}
          <span className={isCopied ? "" : "max-sm:sr-only"}>{isCopied ? t.copied : t.copy}</span>
        </span>
      </button>
    </li>
  );
}

// the setup's shape while we find out whether the app is already connected
function StepsSkeleton() {
  return (
    <div role="status" aria-busy="true" className={stage}>
      <LoadingLabel />
      <div aria-hidden>
        <div className="flex max-w-72 items-center gap-3">
          <Skeleton className="size-14 rounded-xl" />
          <span className="h-px flex-1 bg-ink/10" />
          <Skeleton className="size-14 rounded-xl" />
        </div>
        <Skeleton className="mt-6 h-6 w-44 rounded-full" />
        <Skeleton className="mt-3 h-4 w-32 rounded-full" />
      </div>
      <div aria-hidden className="grid gap-7">
        {["h-13", "h-10 max-w-32", ""].map((extra, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <div className="flex-1 pt-1.5">
              <Skeleton className="h-4 w-3/5 rounded-full" />
              {extra && <Skeleton className={`mt-4 rounded-2xl ${extra}`} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
