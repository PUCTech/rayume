"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, say } from "@/lib/api";
import { currentUser, logout, type User } from "@/lib/auth";
import { Check, Plugs, WarningCircle } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { Mark } from "../logo";
import { logoFor } from "../settings/apps/apps";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    // what an app can do with the token (the MCP tools, in words)
    can: ["See your profile, experience, saved jobs and resumes", "Add to and correct your profile and experience", "Save jobs, and keep your applications and calendar up to date", "Write new resumes and change them", "Download your resumes as PDFs"],
    invalid: "This link to connect an app isn't valid. Start again from the app.",
    invalidTitle: "This link doesn't work",
    help: "How to connect an app",
    title: (name: string) => `Connect ${name} to Rayume`,
    lede: (name: string) => `${name} wants to work on your Rayume account.`,
    signedIn: "Signed in as",
    notYou: "Not you?",
    switch: "Switch account",
    able: "It will be able to:",
    cantTitle: "It can't delete your resumes, jobs or account, or apply for you.",
    back: "After you choose, you go back to",
    manage: "Disconnect it any time in Settings, Connected apps.",
    connecting: "Connecting…",
    allow: "Allow",
    cancel: "Cancel",
  },
  "pt-BR": {
    can: ["Ver seu perfil, experiência, vagas salvas e currículos", "Completar e corrigir seu perfil e sua experiência", "Salvar vagas e manter em dia suas candidaturas e seu calendário", "Escrever currículos novos e mudá-los", "Baixar seus currículos em PDF"],
    invalid: "Este link para conectar um app não é válido. Comece de novo pelo app.",
    invalidTitle: "Este link não funciona",
    help: "Como conectar um app",
    title: (name: string) => `Conectar ${name} ao Rayume`,
    lede: (name: string) => `${name} quer trabalhar na sua conta do Rayume.`,
    signedIn: "Conectado como",
    notYou: "Não é você?",
    switch: "Trocar de conta",
    able: "Ele vai poder:",
    cantTitle: "Ele não pode apagar seus currículos, vagas ou conta, nem se candidatar por você.",
    back: "Depois de escolher, você volta para",
    manage: "Desconecte quando quiser em Configurações, Apps conectados.",
    connecting: "Conectando…",
    allow: "Permitir",
    cancel: "Cancelar",
  },
});

const card = "w-full max-w-[440px] rounded-2xl bg-surface p-6 shadow-float sm:p-8";
const rise = "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none";

// The consent card. The API checked the app and its redirect
// before sending you here and checks them again on Allow; the redirect is shown so a lookalike app name can't hide
// where you'd be sent, and the account so you know whose resumes it gets.
export function Connect() {
  const q = useSearchParams();
  const t = text[useLang()];
  const clientId = q.get("client_id") ?? "";
  const redirect = q.get("redirect_uri") ?? "";
  const challenge = q.get("code_challenge") ?? "";
  const state = q.get("state");
  const [app, setApp] = useState<{ client_name: string } | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ client_name: string }>(`/oauth/clients/${encodeURIComponent(clientId)}?${new URLSearchParams({ redirect_uri: redirect })}`).then(setApp, () => setFailed(t.invalid));
  }, [clientId, redirect, t]);
  useEffect(() => {
    currentUser().then(setUser, () => {});
  }, []);

  const allow = () => {
    setBusy(true);
    api<{ redirect_to: string }>("/oauth/approve", { method: "POST", body: { client_id: clientId, redirect_uri: redirect, code_challenge: challenge, ...(state ? { state } : {}) } }).then(
      (r) => window.location.assign(r.redirect_to),
      (e) => (setFailed(e?.detail === "client_not_found" ? t.invalid : say(e)), setBusy(false)),
    );
  };
  // only once the API knows this redirect belongs to the app
  const cancel = () => window.location.assign(`${redirect}${redirect.includes("?") ? "&" : "?"}${new URLSearchParams({ error: "access_denied", iss: (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, ""), ...(state ? { state } : {}) })}`);
  // sign in as someone else and come back to this same request
  const switchAccount = () => logout().finally(() => window.location.assign(`/login?${new URLSearchParams({ redirect_to: location.pathname + location.search })}`));

  if (failed && !app)
    return (
      <section role="alert" aria-labelledby="connect-h" className={`${card} ${rise}`}>
        <span className="grid size-12 place-items-center rounded-2xl bg-error/10 text-error-text">
          <WarningCircle aria-hidden className="size-6" />
        </span>
        <h1 id="connect-h" className="mt-6 font-heading text-[28px] leading-tight tracking-[-0.015em]">
          {t.invalidTitle}
        </h1>
        <p className="mt-2 max-w-[40ch] text-[15px] leading-relaxed text-ink/70">{failed}</p>
        <Link href="/docs/connect" className={buttonClass({ variant: "secondary", className: "mt-7" })}>
          {t.help}
        </Link>
      </section>
    );
  if (!app) return <Skeleton />;

  const host = (() => {
    try {
      const u = new URL(redirect);
      return u.host || u.protocol;
    } catch {
      return redirect;
    }
  })();
  const logo = logoFor(app.client_name);
  const tile = "grid size-14 shrink-0 place-items-center rounded-2xl";
  return (
    <section aria-labelledby="connect-h" className={`${card} ${rise}`}>
      {/* the app, the link between them (a light runs along it, faster once you allow), Rayume */}
      <div aria-hidden className="flex items-center gap-3">
        <span className={`${tile} bg-surface shadow-card`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
          {logo ? <img src={logo} alt="" className="size-7" /> : <Plugs className="size-7 text-ink/70" />}
        </span>
        <span className="relative h-px flex-1">
          <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_3px,transparent_3px_8px)] opacity-20" />
          <span className={`absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent animate-flow motion-reduce:hidden ${busy ? "[animation-duration:0.7s]" : ""}`} />
        </span>
        <span className={`${tile} bg-ink text-on-ink`}>
          <Mark className="h-7 w-auto" />
        </span>
      </div>

      <h1 id="connect-h" className="mt-8 max-w-[18ch] font-heading text-[30px] leading-[1.1] tracking-[-0.02em]">
        {t.title(app.client_name)}
      </h1>
      <p className="mt-2 text-[15px] text-ink/70">{t.lede(app.client_name)}</p>

      {/* whose account it gets */}
      <div className="mt-6 flex min-h-14 items-center gap-3 rounded-2xl bg-ink/[0.04] px-3.5 py-2.5">
        {user?.picture_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- the user's own picture
          <img src={user.picture_url} alt="" className="size-9 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-mist font-heading text-[16px]">
            {(user?.name || "·").slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1 text-[14px] leading-snug">
          <p className="text-[13px] text-ink/70">{t.signedIn}</p>
          <p className="truncate font-medium">{user ? user.email : " "}</p>
        </div>
        <button type="button" onClick={switchAccount} disabled={busy} title={t.notYou} className={buttonClass({ variant: "ghost", size: "sm" })}>
          {t.switch}
        </button>
      </div>

      <p className="mt-6 text-[14px] font-medium">{t.able}</p>
      <ul className="mt-3 space-y-2.5 text-[15px] leading-snug">
        {t.can.map((c) => (
          <li key={c} className="flex gap-3">
            <Check aria-hidden weight="bold" className="mt-0.5 size-4 shrink-0 text-success-text" />
            {c}
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-1.5 border-t border-ink/10 pt-5 text-[13px] leading-relaxed text-ink/70">
        <p>
          <span className="font-medium text-ink">{t.cantTitle}</span> {t.back} <span className="font-medium text-ink">{host}</span>.
        </p>
        <p>{t.manage}</p>
      </div>

      {failed && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-error/10 px-4 py-3 text-[14px] text-error-text">
          <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {failed}
        </p>
      )}

      <div className="mt-7 grid grid-cols-2 gap-3">
        <button type="button" onClick={cancel} disabled={busy} className={buttonClass({ variant: "secondary", size: "lg" })}>
          {t.cancel}
        </button>
        <button type="button" onClick={allow} disabled={busy} className={buttonClass({ size: "lg" })}>
          {busy && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />}
          {busy ? t.connecting : t.allow}
        </button>
      </div>
    </section>
  );
}

// the card's shape while the session and the app load
export function Skeleton() {
  const bar = "rounded-full bg-ink/[0.07]";
  return (
    <div aria-hidden className={`${card} animate-pulse motion-reduce:animate-none`}>
      <div className="flex items-center gap-3">
        <div className="size-14 rounded-2xl bg-ink/[0.07]" />
        <div className="h-px flex-1 bg-ink/10" />
        <div className="size-14 rounded-2xl bg-ink/[0.1]" />
      </div>
      <div className={`mt-8 h-8 w-4/5 ${bar}`} />
      <div className={`mt-3 h-4 w-3/5 ${bar}`} />
      <div className="mt-6 h-14 rounded-2xl bg-ink/[0.04]" />
      <div className="mt-6 space-y-3">
        {[88, 64, 80, 52].map((w) => (
          <div key={w} style={{ width: `${w}%` }} className={`h-4 ${bar}`} />
        ))}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="h-12 rounded-full bg-ink/[0.05]" />
        <div className="h-12 rounded-full bg-ink/[0.1]" />
      </div>
    </div>
  );
}
