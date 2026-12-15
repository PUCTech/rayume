"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, say, type Experience, type JobPosting, type Resume, type ResumeItem } from "@/lib/api";
import { changePassword, link, logout, type Provider, type User } from "@/lib/auth";
import { CheckCircle, DeviceMobile, DownloadSimple, EnvelopeSimple, Key, Laptop, PuzzlePiece, Trash, WarningCircle } from "@/components/icons";
import { FieldError, GitHub, Google, LinkedIn, input } from "../../(auth)/form";
import { PageHeader } from "../../resumes/shared";
import { useMe } from "../../resumes/store";
import { PanelsSkeleton } from "../../skeletons";
import { darkMode } from "@/lib/flags";
import { toast } from "../../toast";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    title: "Account and data",
    min8: "At least 8 characters",
    match: "Both passwords match",
    typeCurrent: "Type your current password.",
    min8Dot: "At least 8 characters.",
    mismatch: "The passwords don't match.",
    changed: "Password changed. Other devices are signed out.",
    set: "Password set",
    wrong: "That isn't your current password.",
    password: "Password",
    yours: "Your password",
    none: "No password yet",
    changeHint: "Changing it signs out your other devices.",
    setHint: "Set one to also sign in with your email.",
    change: "Change password",
    setOne: "Set a password",
    current: "Current password",
    next: "New password",
    again: "Confirm new password",
    done: ": done",
    notYet: ": not yet",
    saving: "Saving…",
    save: "Save password",
    cancel: "Cancel",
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
    downloading: "Your data is downloading",
    closeAsk: (username: string) => `This closes your account and signs you out everywhere. Type your username (${username}) to confirm.`,
    data: "Your data",
    download: "Download your data",
    downloadHint: "Your profile, experience, jobs and every resume, as one JSON file.",
    preparing: "Preparing…",
    downloadButton: "Download",
    delete: "Delete account",
    deleteHint: "You can't sign in to it again. To have your data erased too, write to us (Help, Contact us).",
    closing: "Closing…",
    themes: { system: "Match my device", light: "Light", dark: "Dark" },
    appearance: "Appearance",
  },
  "pt-BR": {
    title: "Conta e dados",
    min8: "Pelo menos 8 caracteres",
    match: "As duas senhas batem",
    typeCurrent: "Digite sua senha atual.",
    min8Dot: "Pelo menos 8 caracteres.",
    mismatch: "As senhas não batem.",
    changed: "Senha alterada. Os outros dispositivos foram desconectados.",
    set: "Senha definida",
    wrong: "Essa não é sua senha atual.",
    password: "Senha",
    yours: "Sua senha",
    none: "Nenhuma senha ainda",
    changeHint: "Mudar a senha encerra a sessão nos seus outros dispositivos.",
    setHint: "Defina uma para entrar também com seu email.",
    change: "Mudar senha",
    setOne: "Definir uma senha",
    current: "Senha atual",
    next: "Nova senha",
    again: "Confirme a nova senha",
    done: ": feito",
    notYet: ": ainda não",
    saving: "Salvando…",
    save: "Salvar senha",
    cancel: "Cancelar",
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
    downloading: "Seus dados estão sendo baixados",
    closeAsk: (username: string) => `Isso fecha sua conta e encerra todas as sessões. Digite seu nome de usuário (${username}) para confirmar.`,
    data: "Seus dados",
    download: "Baixar seus dados",
    downloadHint: "Seu perfil, experiência, vagas e todos os currículos, em um arquivo JSON.",
    preparing: "Preparando…",
    downloadButton: "Baixar",
    delete: "Excluir conta",
    deleteHint: "Você não vai conseguir entrar nela de novo. Para apagar seus dados também, escreva pra gente (Ajuda, Fale com a gente).",
    closing: "Fechando…",
    themes: { system: "Igual ao dispositivo", light: "Claro", dark: "Escuro" },
    appearance: "Aparência",
  },
});

export function AccountPage() {
  const me = useMe();
  const t = text[useLang()];
  return (
    <div className="text-ink">
      <PageHeader title={t.title} className="max-w-5xl" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
        {me ? (
          // two columns on a wide screen: how you sign in on the left, where you're signed in and your data on the right
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-x-8">
            <div className="grid gap-12">
              <Password hasPassword={me.has_password} />
              <SignIn me={me} />
            </div>
            <div className="grid gap-12">
              <Devices />
              {darkMode && <Appearance />}
              <Account username={me.username} />
            </div>
          </div>
        ) : (
          <PanelsSkeleton />
        )}
      </main>
    </div>
  );
}

const heading = "text-sm font-medium text-ink/60";
const row = "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-ink/10";
const secondary = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11";

// Change the password (the current one first), or set one on an account that signs in with GitHub, Google or
// LinkedIn only. The API signs out every other device when it changes.
function Password({ hasPassword }: { hasPassword: boolean }) {
  const t = text[useLang()];
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<{ field: "current" | "next" | "again"; text: string } | null>(null);
  // the API's only rule is 8 to 128 characters (schemas.py); the input caps 128
  const checks = [
    { ok: next.length >= 8, text: t.min8 },
    { ok: !!again && again === next, text: t.match },
  ];
  const [busy, setBusy] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (hasPassword && !current) return setError({ field: "current", text: t.typeCurrent });
    if (next.length < 8) return setError({ field: "next", text: t.min8Dot });
    if (again !== next) return setError({ field: "again", text: t.mismatch });
    setBusy(true);
    changePassword(hasPassword ? current : null, next)
      .then(() => {
        toast(hasPassword ? t.changed : t.set);
        setOpen(false);
        setCurrent("");
        setNext("");
        setAgain("");
      })
      .catch((e) => setError(e?.detail === "wrong_password" ? { field: "current", text: t.wrong } : { field: "next", text: say(e) }))
      .finally(() => setBusy(false));
  };
  return (
    <section aria-labelledby="password-h" className="grid gap-3">
      <h2 id="password-h" className={heading}>
        {t.password}
      </h2>
      <div className="rounded-2xl bg-surface ring-1 ring-ink/10">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Key aria-hidden className="size-5 shrink-0 text-ink/50" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">{hasPassword ? t.yours : t.none}</p>
              <p className="text-[13px] text-ink/60">{hasPassword ? t.changeHint : t.setHint}</p>
            </div>
          </div>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} className={secondary}>
              {hasPassword ? t.change : t.setOne}
            </button>
          )}
        </div>
        {open && (
          <form noValidate onSubmit={submit} className="grid gap-4 border-t border-ink/10 px-4 py-4 transition duration-200 ease-out motion-reduce:transition-none starting:opacity-0">
            {hasPassword && (
              <label className="block text-sm font-medium">
                {t.current}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  onChange={(e) => (setCurrent(e.target.value), setError(null))}
                  aria-invalid={error?.field === "current"}
                  aria-describedby={error?.field === "current" ? "pw-current-error" : undefined}
                  className={`${input} font-normal`}
                />
                {error?.field === "current" && <FieldError id="pw-current-error">{error.text}</FieldError>}
              </label>
            )}
            <label className="block text-sm font-medium">
              {t.next}
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={next}
                onChange={(e) => (setNext(e.target.value), setError(null))}
                aria-invalid={error?.field === "next"}
                aria-describedby={error?.field === "next" ? "pw-next-error pw-checks" : "pw-checks"}
                className={`${input} font-normal`}
              />
              {error?.field === "next" && <FieldError id="pw-next-error">{error.text}</FieldError>}
            </label>
            <label className="block text-sm font-medium">
              {t.again}
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={again}
                onChange={(e) => (setAgain(e.target.value), setError(null))}
                aria-invalid={error?.field === "again"}
                aria-describedby={error?.field === "again" ? "pw-again-error pw-checks" : "pw-checks"}
                className={`${input} font-normal`}
              />
              {error?.field === "again" && <FieldError id="pw-again-error">{error.text}</FieldError>}
            </label>
            <ul id="pw-checks" className="grid gap-1.5 text-[13px]">
              {checks.map((c) => (
                <li key={c.text} className={`flex items-center gap-2 transition-colors duration-200 ${c.ok ? "text-success-text" : "text-ink/55"}`}>
                  <CheckCircle aria-hidden weight={c.ok ? "fill" : "regular"} className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${c.ok ? "scale-110" : "text-ink/30"}`} />
                  {c.text}
                  <span className="sr-only">{c.ok ? t.done : t.notYet}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="inline-flex items-center rounded-full bg-accent-deep px-4 py-2 text-sm font-medium text-white transition active:scale-[0.97] disabled:opacity-60 pointer-coarse:py-3">
                {busy ? t.saving : t.save}
              </button>
              <button type="button" onClick={() => (setOpen(false), setError(null), setNext(""), setAgain(""))} className={secondary}>
                {t.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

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
    link(p, "/settings/account").catch((e) => (toast(say(e), { tone: "error" }), setBusy("")));
  };
  return (
    <section aria-labelledby="signin-h" className="grid gap-3">
      <h2 id="signin-h" className={heading}>
        {t.methods}
      </h2>
      <ul className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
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
        <ul aria-busy={devices === null} className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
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

// Your data and the account itself: a copy of everything (the right the privacy page promises), and closing the
// account (DELETE /me: disabled, signed out everywhere; erasing the data is still a request by email).
function Account({ username }: { username: string }) {
  const t = text[useLang()];
  const [busy, setBusy] = useState<"" | "data" | "delete">("");
  const [failed, setFailed] = useState("");
  const download = async () => {
    setBusy("data");
    setFailed("");
    try {
      const [me, experiences, jobs, items] = await Promise.all([api("/me"), api<Experience[]>("/experiences"), api<JobPosting[]>("/job-postings"), api<ResumeItem[]>("/resumes")]);
      const resumes = await Promise.all(items.map((r) => api<Resume>(`/resumes/${r.public_id}`)));
      const full = await Promise.all(jobs.map((j) => api<JobPosting>(`/job-postings/${j.public_id}`)));
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), me, experiences, jobs: full, resumes }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `rayume-${username}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast(t.downloading);
    } catch (e) {
      setFailed(say(e));
    } finally {
      setBusy("");
    }
  };
  const remove = async () => {
    if (prompt(t.closeAsk(username)) !== username) return;
    setBusy("delete");
    try {
      await api("/me", { method: "DELETE" });
      await logout();
      window.location.replace("/");
    } catch (e) {
      setFailed(say(e));
      setBusy("");
    }
  };
  return (
    <section aria-labelledby="data-h" className="grid gap-3">
      <h2 id="data-h" className={heading}>
        {t.data}
      </h2>
      <div className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
          <div className="min-w-56 flex-1">
            <p className="text-[15px] font-medium">{t.download}</p>
            <p className="text-[13px] text-ink/60">{t.downloadHint}</p>
          </div>
          <button type="button" onClick={download} disabled={!!busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
            <DownloadSimple aria-hidden className="size-4" />
            {busy === "data" ? t.preparing : t.downloadButton}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
          <div className="min-w-56 flex-1">
            <p className="text-[15px] font-medium">{t.delete}</p>
            <p className="text-[13px] text-ink/60">{t.deleteHint}</p>
          </div>
          <button type="button" onClick={remove} disabled={!!busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-error-text ring-1 ring-error/30 transition hover:bg-error/10 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
            <Trash aria-hidden className="size-4" />
            {busy === "delete" ? t.closing : t.delete}
          </button>
        </div>
      </div>
      {failed && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-error-text">
          <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
          {failed}
        </p>
      )}
    </section>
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
