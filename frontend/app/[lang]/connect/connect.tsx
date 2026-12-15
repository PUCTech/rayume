"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, say } from "@/lib/api";
import { Plugs, WarningCircle } from "@/components/icons";
import { Mark } from "../logo";
import { serif } from "../resumes/shared";
import { logoFor } from "../settings/apps/apps";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    // what an app can do with the token (the MCP tools, in words)
    can: ["See your profile, experience, saved jobs and resumes", "Save jobs and mark them applied", "Write new resumes and change them with Rayume's AI", "Download your resumes as PDFs"],
    invalid: "This link to connect an app isn't valid. Start again from the app.",
    title: (name: string) => `Connect ${name} to Rayume`,
    able: "It will be able to:",
    cant: ["It can't delete anything. You'll go back to ", ". Disconnect it any time in Settings, Connected apps."],
    connecting: "Connecting…",
    allow: "Allow",
    cancel: "Cancel",
  },
  "pt-BR": {
    can: ["Ver seu perfil, experiência, vagas salvas e currículos", "Salvar vagas e registrar candidaturas", "Escrever currículos novos e mudá-los com a IA do Rayume", "Baixar seus currículos em PDF"],
    invalid: "Este link para conectar um app não é válido. Comece de novo pelo app.",
    title: (name: string) => `Conectar ${name} ao Rayume`,
    able: "Ele vai poder:",
    cant: ["Ele não pode apagar nada. Você volta para ", ". Desconecte quando quiser em Configurações, Apps conectados."],
    connecting: "Conectando…",
    allow: "Permitir",
    cancel: "Cancelar",
  },
});

// The consent card. The API checked the app and its redirect before sending you here and checks them again on
// Allow; the redirect is shown so a lookalike app name can't hide where you'd be sent.
export function Connect() {
  const q = useSearchParams();
  const t = text[useLang()];
  const clientId = q.get("client_id") ?? "";
  const redirect = q.get("redirect_uri") ?? "";
  const challenge = q.get("code_challenge") ?? "";
  const state = q.get("state");
  const [app, setApp] = useState<{ client_name: string } | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ client_name: string }>(`/oauth/clients/${encodeURIComponent(clientId)}?${new URLSearchParams({ redirect_uri: redirect })}`).then(setApp, () => setFailed(t.invalid));
  }, [clientId, redirect, t]);

  const allow = () => {
    setBusy(true);
    api<{ redirect_to: string }>("/oauth/approve", { method: "POST", body: { client_id: clientId, redirect_uri: redirect, code_challenge: challenge, ...(state ? { state } : {}) } }).then(
      (r) => window.location.assign(r.redirect_to),
      (e) => (setFailed(e?.detail === "client_not_found" ? t.invalid : say(e)), setBusy(false)),
    );
  };
  // only once the API knows this redirect belongs to the app
  const cancel = () => window.location.assign(`${redirect}${redirect.includes("?") ? "&" : "?"}${new URLSearchParams({ error: "access_denied", ...(state ? { state } : {}) })}`);

  if (failed && !app)
    return (
      <section role="alert" className="relative w-full max-w-lg animate-in fade-in duration-700 motion-reduce:animate-none">
        <Mark className="h-9 w-auto" />
        <p className={`${serif} mt-6 text-[clamp(1.8rem,5vw,2.4rem)] leading-tight tracking-[-0.02em]`}>{failed}</p>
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
  const tile = "grid size-16 place-items-center rounded-[22px] ring-1 sm:size-[72px]";
  const rise = "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 motion-reduce:animate-none";
  return (
    // no card: the words sit on the water, white (6.7:1 on accent; the shader darkens the water behind them)
    <section aria-labelledby="connect-h" className="relative w-full max-w-lg [text-shadow:0_1px_18px_rgb(24_11_234/0.55)]">
      <div aria-hidden className={`flex items-center gap-4 ${rise}`}>
        <span className={`${tile} bg-white shadow-[0_18px_50px_-12px_rgb(255_255_255/0.45)] ring-white/60`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
          {logo ? <img src={logo} alt="" className="size-8" /> : <Plugs className="size-8 text-accent-text" />}
        </span>
        {/* the link between them; a light runs along it, and runs faster once you allow */}
        <span className="relative h-px flex-1">
          <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,white_0_4px,transparent_4px_10px)] opacity-45" />
          <span
            className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_18px_6px_rgb(255_255_255/0.55)] animate-flow motion-reduce:hidden ${busy ? "[animation-duration:0.7s]" : ""}`}
          />
        </span>
        <span className={`${tile} bg-accent-deep text-white shadow-[0_18px_50px_-12px_rgb(24_11_234/0.9)] ring-white/35`}>
          <Mark className="h-8 w-auto" />
        </span>
      </div>
      <h1 id="connect-h" style={{ animationDelay: "120ms" }} className={`${serif} ${rise} mt-10 text-[clamp(2.3rem,7vw,3.4rem)] leading-[1.02] tracking-[-0.03em]`}>
        {t.title(app.client_name)}
      </h1>
      <p style={{ animationDelay: "220ms" }} className={`${rise} mt-6 text-[15px] text-white/85`}>
        {t.able}
      </p>
      <ul className="mt-3 grid gap-2.5 text-base">
        {t.can.map((c, i) => (
          <li key={c} style={{ animationDelay: `${300 + i * 80}ms` }} className={`flex gap-3 ${rise}`}>
            <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-white shadow-[0_0_8px_2px_rgb(255_255_255/0.6)]" />
            {c}
          </li>
        ))}
      </ul>
      <p style={{ animationDelay: "650ms" }} className={`${rise} mt-6 text-[13px] leading-relaxed text-white/85`}>
        {t.cant[0]}
        <span className="font-medium text-white">{host}</span>
        {t.cant[1]}
      </p>
      {failed && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-error-text [text-shadow:none]">
          <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
          {failed}
        </p>
      )}
      <div style={{ animationDelay: "750ms" }} className={`${rise} mt-8 flex flex-wrap gap-3 [text-shadow:none]`}>
        <button
          type="button"
          onClick={allow}
          disabled={busy}
          className="min-h-11 rounded-full bg-white px-7 py-2.5 text-[15px] font-medium text-accent-text shadow-[0_16px_40px_-12px_rgb(24_11_234/0.9)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-14px_rgb(255_255_255/0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:translate-y-0 disabled:opacity-70 motion-reduce:transition-none"
        >
          {busy ? t.connecting : t.allow}
        </button>
        <button
          type="button"
          onClick={cancel}
          disabled={busy}
          className="glass glass-dark min-h-11 rounded-full px-6 py-2.5 text-[15px] font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {t.cancel}
        </button>
      </div>
    </section>
  );
}

// the page's shape in faint white, while the session and the app load
export function Skeleton() {
  return (
    <div aria-hidden className="relative w-full max-w-lg animate-pulse motion-reduce:animate-none">
      <div className="flex items-center gap-4">
        <div className="size-16 rounded-[22px] bg-white/20 sm:size-[72px]" />
        <div className="h-px flex-1 bg-white/25" />
        <div className="size-16 rounded-[22px] bg-white/20 sm:size-[72px]" />
      </div>
      <div className="mt-10 h-11 w-4/5 rounded-full bg-white/15" />
      <div className="mt-8 grid gap-3.5">
        {[92, 70, 84, 60].map((w) => (
          <div key={w} style={{ width: `${w}%` }} className="h-4 rounded-full bg-white/12" />
        ))}
      </div>
      <div className="mt-9 flex gap-3">
        <div className="h-11 w-24 rounded-full bg-white/25" />
        <div className="h-11 w-24 rounded-full bg-white/12" />
      </div>
    </div>
  );
}
