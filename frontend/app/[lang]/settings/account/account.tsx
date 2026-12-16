"use client";

import { useEffect, useState } from "react";
import { api, say } from "@/lib/api";
import { link, type Provider, type User } from "@/lib/auth";
import { CheckCircle, CircleHalf, DeviceMobile, DownloadSimple, EnvelopeSimple, Key, Laptop, PuzzlePiece, SignIn as SignIn_, Trash } from "@/components/icons";
import { GitHub, Google, LinkedIn } from "../../(auth)/form";
import { useMe } from "../../resumes/store";
import { DataPage, DeletePage, PasswordPage } from "./pages";
import { RowsSkeleton, SettingsRow, SettingsHeader } from "../frame";
import { darkMode } from "@/lib/flags";
import { toast } from "../../toast";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import type { Topic } from "./topics";

const text = copy({
  en: {
    title: "Account and data",
    lead: "How you sign in and where, a copy of your data, or closing your account.",
    methodsHint: "Your email and password, GitHub, Google or LinkedIn.",
    devicesHint: "Where you're signed in, and signing the others out.",
    appearanceHint: "Light, dark, or your device's.",
    closeHint: "Close your account for good.",
    changeHint: "Change it any time, with your current one.",
    setHint: "Set one to also sign in with your email. We email you a code.",
    change: "Change your password",
    setOne: "Set a password",
    methods: "Sign-in methods",
    emailPassword: "Email and password",
    on: "On",
    noPassword: "No password set",
    connected: "Connected",
    opening: "Opening…",
    connect: (name: string) => `Connect ${name}`,
    activeNow: "Active now",
    active: (ago: string) => `Active ${ago}`,
    signedOut: "Signed out of your other devices",
    devices: "Devices",
    noDevices: "Couldn't load your devices. Reload to try again.",
    othersHint: "Signing the others out keeps you signed in here.",
    signingOut: "Signing out…",
    signOutOthers: "Sign out everywhere else",
    on_: (browser: string, os: string) => `${browser} on ${os}`,
    unknown: "Unknown device",
    extension: "Rayume extension",
    thisDevice: "This device",
    withExtension: "With the extension",
    download: "Download your data",
    downloadHint: "Your profile, experience, jobs and every resume, as one JSON file.",
    delete: "Delete account",
    themes: { system: "Match my device", light: "Light", dark: "Dark" },
    appearance: "Appearance",
  },
  "pt-BR": {
    title: "Conta e dados",
    lead: "Como e onde você entra, uma cópia dos seus dados, ou fechar sua conta.",
    methodsHint: "Seu email e senha, GitHub, Google ou LinkedIn.",
    devicesHint: "Onde você está conectado, e sair dos outros.",
    appearanceHint: "Claro, escuro, ou o do seu dispositivo.",
    closeHint: "Fechar sua conta de vez.",
    changeHint: "Mude quando quiser, com a senha atual.",
    setHint: "Defina uma para entrar também com seu email. Mandamos um código.",
    change: "Mudar sua senha",
    setOne: "Definir uma senha",
    methods: "Formas de entrar",
    emailPassword: "Email e senha",
    on: "Ativo",
    noPassword: "Sem senha definida",
    connected: "Conectado",
    opening: "Abrindo…",
    connect: (name: string) => `Conectar ${name}`,
    activeNow: "Ativo agora",
    active: (ago: string) => `Ativo ${ago}`,
    signedOut: "Seus outros dispositivos foram desconectados",
    devices: "Dispositivos",
    noDevices: "Não deu para carregar seus dispositivos. Recarregue para tentar de novo.",
    othersHint: "Sair dos outros não tira você daqui.",
    signingOut: "Desconectando…",
    signOutOthers: "Sair de todos os outros",
    on_: (browser: string, os: string) => `${browser} no ${os}`,
    unknown: "Dispositivo desconhecido",
    extension: "Extensão do Rayume",
    thisDevice: "Este dispositivo",
    withExtension: "Com a extensão",
    download: "Baixar seus dados",
    downloadHint: "Seu perfil, experiência, vagas e todos os currículos, em um arquivo JSON.",
    delete: "Excluir conta",
    themes: { system: "Igual ao dispositivo", light: "Claro", dark: "Escuro" },
    appearance: "Aparência",
  },
});

// /settings/account as X lays out its Account page: a row per topic, each opening a page of its own
// (/settings/account/<topic>)
export function AccountPage() {
  const me = useMe();
  const t = text[useLang()];
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/60">{t.lead}</p>
        {me ? (
          <ul className="flex flex-col">
            <SettingsRow href="/settings/account/password" Icon={Key} title={me.has_password ? t.change : t.setOne} hint={me.has_password ? t.changeHint : t.setHint} />
            <SettingsRow href="/settings/account/sign-in" Icon={SignIn_} title={t.methods} hint={t.methodsHint} />
            <SettingsRow href="/settings/account/devices" Icon={Laptop} title={t.devices} hint={t.devicesHint} />
            {darkMode && <SettingsRow href="/settings/account/appearance" Icon={CircleHalf} title={t.appearance} hint={t.appearanceHint} />}
            <SettingsRow href="/settings/account/data" Icon={DownloadSimple} title={t.download} hint={t.downloadHint} />
            <SettingsRow href="/settings/account/delete" Icon={Trash} title={t.delete} hint={t.closeHint} />
          </ul>
        ) : (
          <RowsSkeleton />
        )}
      </main>
    </div>
  );
}


// one topic of the account, under its own bar with a back arrow to the list; the section's own heading is the
// bar's title, so it stays for screen readers only
export function AccountTopic({ topic }: { topic: Topic }) {
  const me = useMe();
  const t = text[useLang()];
  const title = { password: me?.has_password === false ? t.setOne : t.change, "sign-in": t.methods, devices: t.devices, appearance: t.appearance, data: t.download, delete: t.delete }[topic];
  return (
    <div className="text-ink">
      <SettingsHeader title={title} back="/settings/account" />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-4 sm:px-6 [&>section>h2]:sr-only">
        {topic === "devices" ? (
          <Devices />
        ) : topic === "appearance" ? (
          <Appearance />
        ) : !me ? (
          <RowsSkeleton />
        ) : topic === "password" ? (
          <PasswordPage me={me} />
        ) : topic === "sign-in" ? (
          <SignIn me={me} />
        ) : topic === "data" ? (
          <DataPage username={me.username} />
        ) : (
          <DeletePage me={me} />
        )}
      </main>
    </div>
  );
}

const heading = "text-sm font-medium text-ink/60";
const row = "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-ink/10";
const secondary = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11";

const providers: { id: Provider; name: string; Logo: () => React.JSX.Element; on: (u: User) => boolean }[] = [
  { id: "github", name: "GitHub", Logo: GitHub, on: (u) => u.github_connected },
  { id: "google", name: "Google", Logo: Google, on: (u) => u.google_connected },
  { id: "linkedin", name: "LinkedIn", Logo: LinkedIn, on: (u) => u.linkedin_connected },
];

// The ways in: each provider connected, or a button to connect it (POST /auth/{provider}/link, then back here)
function SignIn({ me }: { me: User }) {
  const t = text[useLang()];
  const [busy, setBusy] = useState<Provider | "">("");
  const connect = (p: Provider) => {
    setBusy(p);
    link(p, "/settings/account/sign-in").catch((e) => (toast(say(e), { tone: "error" }), setBusy("")));
  };
  return (
    <section aria-labelledby="signin-h" className="grid gap-3">
      <h2 id="signin-h" className={heading}>
        {t.methods}
      </h2>
      <ul className="divide-y divide-ink/10">
        <li className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <EnvelopeSimple aria-hidden className="size-5 shrink-0 text-ink/60" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">{t.emailPassword}</p>
              <p className="truncate text-[13px] text-ink/60">{me.email}</p>
            </div>
          </div>
          <span className={`text-[13px] ${me.has_password ? "text-success-text" : "text-ink/50"}`}>{me.has_password ? t.on : t.noPassword}</span>
        </li>
        {providers.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <p className="flex items-center gap-3 text-[15px] font-medium">
              <p.Logo />
              {p.name}
            </p>
            {p.on(me) ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-success-text">
                <CheckCircle aria-hidden weight="fill" className="size-4 text-success" />
                {t.connected}
              </span>
            ) : (
              <button type="button" disabled={!!busy} onClick={() => connect(p.id)} className={secondary}>
                {busy === p.id ? t.opening : t.connect(p.name)}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Device = { current: boolean; os: string | null; browser: string | null; mobile: boolean; country: string | null; extension: boolean; last_used_at: string };

// A session refreshes about every 15 minutes while it's open, so that's as fine as "last used" gets
function lastUsed(iso: string, lang: Lang) {
  const t = text[lang];
  const relative = new Intl.RelativeTimeFormat(intl[lang], { numeric: "auto" });
  const minutes = (Date.now() - Date.parse(iso)) / 60_000;
  if (minutes < 20) return t.activeNow;
  if (minutes < 60) return t.active(relative.format(-Math.round(minutes), "minute"));
  if (minutes < 60 * 24) return t.active(relative.format(-Math.round(minutes / 60), "hour"));
  return t.active(relative.format(-Math.round(minutes / (60 * 24)), "day"));
}

// Every device signed in to this account (this one first): what it is, where, when it was last used, and whether the
// browser extension rides on it. Signing the others out keeps this one.
function Devices() {
  const t = text[useLang()];
  const [devices, setDevices] = useState<Device[] | null | "failed">(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ sessions: Device[] }>("/auth/sessions").then((r) => setDevices(r.sessions), () => setDevices("failed"));
  }, []);
  const others = Array.isArray(devices) ? devices.filter((d) => !d.current).length : 0;
  const signOut = () => {
    setBusy(true);
    api("/auth/sessions/others", { method: "DELETE" })
      .then(() => (setDevices((ds) => (Array.isArray(ds) ? ds.filter((d) => d.current) : ds)), toast(t.signedOut)), (e) => toast(say(e), { tone: "error" }))
      .finally(() => setBusy(false));
  };
  return (
    <section aria-labelledby="devices-h" className="grid gap-3">
      <h2 id="devices-h" className={heading}>
        {t.devices}
      </h2>
      {devices === "failed" ? (
        <div className={row}>
          <p className="text-[15px] text-ink/70">{t.noDevices}</p>
        </div>
      ) : (
        <ul aria-busy={devices === null} className="divide-y divide-ink/10">
          {devices === null
            ? [0, 1].map((i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3.5">
                  <span className="size-10 shrink-0 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  <span className="grid gap-2">
                    <span className="h-3.5 w-36 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                    <span className="h-3 w-48 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  </span>
                </li>
              ))
            : devices.map((d, i) => <DeviceRow key={i} device={d} index={i} />)}
          {others > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="text-[13px] text-ink/60">{t.othersHint}</p>
              <button type="button" disabled={busy} onClick={signOut} className={secondary}>
                {busy ? t.signingOut : t.signOutOthers}
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

function DeviceRow({ device: d, index }: { device: Device; index: number }) {
  const lang = useLang();
  const t = text[lang];
  const Icon = d.mobile ? DeviceMobile : Laptop;
  const name = d.browser && d.os ? t.on_(d.browser, d.os) : (d.browser ?? d.os ?? t.unknown);
  const where = d.country ? new Intl.DisplayNames([intl[lang]], { type: "region" }).of(d.country) : null;
  return (
    <li
      style={{ transitionDelay: `${index * 40}ms` }}
      className="flex items-center gap-3 px-4 py-3.5 transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0"
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-mist text-ink/70">
        <Icon aria-hidden className="size-5" />
        {d.extension && (
          // the extension signs in with this browser's session, so it shows as a badge on it, not a device of its own
          <span title={t.extension} className="absolute -bottom-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-accent-deep text-white ring-2 ring-surface">
            <PuzzlePiece aria-hidden weight="fill" className="size-2.5" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[15px] font-medium">
          {name}
          {d.current && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent-text">{t.thisDevice}</span>}
        </p>
        <p className="text-[13px] text-ink/60">
          {[where, d.current ? t.activeNow : lastUsed(d.last_used_at, lang), d.extension && t.withExtension].filter(Boolean).join(" · ")}
        </p>
      </div>
    </li>
  );
}

const themes = ["system", "light", "dark"] as const;
type Theme = (typeof themes)[number];

// Light, dark, or the device's: kept on this device (the root layout's script reads it before the first paint).
// Shown only while dark mode is behind its flag (lib/flags.ts).
function Appearance() {
  const t = text[useLang()];
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const v = localStorage.getItem("rayume:theme");
      return v === "light" || v === "dark" ? v : "system";
    } catch {
      return "system";
    }
  });
  const choose = (next: Theme) => {
    setTheme(next);
    try {
      if (next === "system") localStorage.removeItem("rayume:theme");
      else localStorage.setItem("rayume:theme", next);
    } catch {}
    window.dispatchEvent(new Event("rayume:theme"));
  };
  return (
    <section aria-labelledby="appearance-h" className="grid gap-3">
      <h2 id="appearance-h" className={heading}>
        {t.appearance}
      </h2>
      <div role="radiogroup" aria-labelledby="appearance-h" className="flex w-fit flex-wrap rounded-full bg-ink/5 p-1">
        {themes.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={theme === k}
            onClick={() => choose(k)}
            className={`rounded-full px-3.5 py-1.5 text-sm transition duration-200 pointer-coarse:py-2.5 ${theme === k ? "bg-surface font-medium text-ink shadow-sm" : "text-ink/60 hover:text-ink"}`}
          >
            {t.themes[k]}
          </button>
        ))}
      </div>
    </section>
  );
}
