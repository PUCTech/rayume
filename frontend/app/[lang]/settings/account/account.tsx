"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError, say } from "@/lib/api";
import { link, resendVerification, setTwoStep, type Provider, type User } from "@/lib/auth";
import { Bell, ChartBar, CheckCircle, DeviceMobile, DownloadSimple, EnvelopeSimple, Key, Laptop, PuzzlePiece, SignIn as SignIn_, Trash } from "@/components/icons";
import { GitHub, Google, LinkedIn, input } from "../../(auth)/form";
import { setMe, updateMe, useMe } from "../../resumes/store";
import { Passkeys } from "./passkeys";
import { DataPage, DeletePage, Failed, PasswordPage } from "./pages";
import { RowsSkeleton, SettingsRow, SettingsHeader, SwitchRow, group, settingsMain } from "../frame";
import { toast } from "../../toast";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import type { Topic } from "./topics";

const text = copy({
  en: {
    title: "Account and data",
    lead: "How you sign in and where, a copy of your data, or closing your account.",
    methodsHint: "Passkeys, your password, two-step sign-in, GitHub, Google or LinkedIn.",
    devicesHint: "Where you're signed in, and signing the others out.",
    closeHint: "Close your account and erase your data.",
    changeHint: "Change it any time, with your current one.",
    setHint: "Set one to also sign in with your email. We email you a code.",
    change: "Change your password",
    setOne: "Set a password",
    methods: "Sign-in methods",
    emailPassword: "Email and password",
    on: "On",
    noPassword: "No password set",
    connected: "Connected",
    twoStep: "Two-step sign-in",
    twoStepHint: "Signing in with your password also asks for a 6-digit code we email you. Passkeys, GitHub, Google and LinkedIn don't ask for it.",
    confirmFirst: (email: string) => `Two-step sign-in sends codes to ${email}, so confirm it's yours first.`,
    emailLink: "Email me the link",
    linkSent: "Link sent. Open it, then reload this page.",
    toTurnOn: "Enter your password to turn it on",
    toTurnOff: "Enter your password to turn it off",
    turnOn: "Turn on",
    turnOff: "Turn off",
    saving: "Saving…",
    cancel: "Cancel",
    wrong: "That's not your password.",
    isOn: "Two-step sign-in is on",
    isOff: "Two-step sign-in is off",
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
    reminders: "Reminder emails",
    remindersHint: "On Plus and Pro, an email on the mornings something is due: an interview the next day, a date you set, or a job to follow up on.",
    usage: "Share how you use Rayume",
    usageHint: "Which features you use, never what you write. It shows us what to improve. Turning it off deletes what was recorded.",
  },
  "pt-BR": {
    title: "Conta e dados",
    lead: "Como e onde você entra, uma cópia dos seus dados, ou fechar sua conta.",
    methodsHint: "Chaves de acesso, sua senha, entrada em duas etapas, GitHub, Google ou LinkedIn.",
    devicesHint: "Onde você está conectado, e sair dos outros.",
    closeHint: "Fechar sua conta e apagar seus dados.",
    changeHint: "Mude quando quiser, com a senha atual.",
    setHint: "Defina uma para entrar também com seu email. Mandamos um código.",
    change: "Mudar sua senha",
    setOne: "Definir uma senha",
    methods: "Formas de entrar",
    emailPassword: "Email e senha",
    on: "Ativo",
    noPassword: "Sem senha definida",
    connected: "Conectado",
    twoStep: "Entrada em duas etapas",
    twoStepHint: "Ao entrar com sua senha, também pedimos um código de 6 dígitos que mandamos por email. Chaves de acesso, GitHub, Google e LinkedIn não pedem.",
    confirmFirst: (email: string) => `A entrada em duas etapas manda códigos para ${email}, então confirme antes que ele é seu.`,
    emailLink: "Me mande o link",
    linkSent: "Link enviado. Abra e depois recarregue esta página.",
    toTurnOn: "Digite sua senha para ligar",
    toTurnOff: "Digite sua senha para desligar",
    turnOn: "Ligar",
    turnOff: "Desligar",
    saving: "Salvando…",
    cancel: "Cancelar",
    wrong: "Essa não é sua senha.",
    isOn: "Entrada em duas etapas ligada",
    isOff: "Entrada em duas etapas desligada",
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
    reminders: "Emails de lembrete",
    remindersHint: "No Plus e no Pro, um email nas manhãs em que há algo a fazer: uma entrevista no dia seguinte, uma data que você marcou ou uma vaga para cobrar resposta.",
    usage: "Compartilhar como você usa o Rayume",
    usageHint: "Quais recursos você usa, nunca o que você escreve. Mostra para a gente o que melhorar. Desligar apaga o que foi registrado.",
  },
});

// /settings/account as X lays out its Account page: a row per topic, each opening a page of its own
// (/settings/account/<topic>)
export function AccountPage() {
  const me = useMe();
  const t = text[useLang()];
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} lead={t.lead} />
      <main className={settingsMain}>
        {me ? (
          <>
          <ul className={group}>
            <SettingsRow href="/settings/account/password" Icon={Key} title={me.has_password ? t.change : t.setOne} hint={me.has_password ? t.changeHint : t.setHint} />
            <SettingsRow href="/settings/account/sign-in" Icon={SignIn_} title={t.methods} hint={t.methodsHint} />
            <SettingsRow href="/settings/account/devices" Icon={Laptop} title={t.devices} hint={t.devicesHint} />
            <SettingsRow href="/settings/account/data" Icon={DownloadSimple} title={t.download} hint={t.downloadHint} />
            <SettingsRow href="/settings/account/delete" Icon={Trash} title={t.delete} hint={t.closeHint} />
          </ul>
          <div className="mt-6 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
            <SwitchRow
              id="reminders"
              Icon={Bell}
              title={t.reminders}
              hint={t.remindersHint}
              on={me.preferences.reminder_emails}
              onChange={(reminder_emails) => void updateMe({ preferences: { reminder_emails } }).catch((e) => toast(say(e), { tone: "error" }))}
            />
            <SwitchRow
              id="usage"
              Icon={ChartBar}
              title={t.usage}
              hint={t.usageHint}
              on={me.preferences.usage_events === true}
              onChange={(usage_events) => void updateMe({ preferences: { usage_events } }).catch((e) => toast(say(e), { tone: "error" }))}
            />
          </div>
          </>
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
  const title = { password: me?.has_password === false ? t.setOne : t.change, "sign-in": t.methods, devices: t.devices, data: t.download, delete: t.delete }[topic];
  return (
    <div className="text-ink">
      <SettingsHeader title={title} back="/settings/account" />
      <main className={`${settingsMain} [&>section>h2]:sr-only`}>
        {topic === "devices" ? (
          <Devices />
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

const heading = "text-[15px] font-medium";
const row = "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 shadow-card";
const secondary = "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-4 text-[14px] font-medium text-ink shadow-card transition duration-200 hover:-translate-y-px active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 pointer-coarse:h-11";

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
      <ul className={group}>
        <li className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <EnvelopeSimple aria-hidden className="size-5 shrink-0 text-ink/70" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">{t.emailPassword}</p>
              <p className="truncate text-[13px] text-ink/70">{me.email}</p>
            </div>
          </div>
          <span className={`text-[13px] ${me.has_password ? "text-success-text" : "text-ink/70"}`}>{me.has_password ? t.on : t.noPassword}</span>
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
      <Passkeys button={secondary} />
      {me.has_password && <TwoStep me={me} />}
    </section>
  );
}

// The switch moves at once, and the password under it saves the change (PUT /auth/two-step)
function TwoStep({ me }: { me: User }) {
  const t = text[useLang()];
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const on = me.two_step !== asking;
  const ask = (open: boolean) => (setAsking(open), setPassword(""), setFailed(""));
  const save = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailed("");
    setTwoStep(on, password)
      .then((user) => (setMe(user), ask(false), toast(user.two_step ? t.isOn : t.isOff)))
      .catch((err) => setFailed(err instanceof ApiError && err.detail === "wrong_password" ? t.wrong : say(err)))
      .finally(() => setBusy(false));
  };
  const sendLink = () => {
    setBusy(true);
    resendVerification()
      .then(() => toast(t.linkSent), (err) => toast(say(err), { tone: "error" }))
      .finally(() => setBusy(false));
  };
  if (!me.email_verified && !me.two_step)
    return (
      <div className={row}>
        <div className="min-w-0 flex-1 basis-60">
          <p className="text-[15px] font-medium">{t.twoStep}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-ink/70 wrap-anywhere">{t.confirmFirst(me.email)}</p>
        </div>
        <button type="button" disabled={busy} onClick={sendLink} className={secondary}>
          {t.emailLink}
        </button>
      </div>
    );
  return (
    <div className="rounded-2xl bg-surface shadow-card">
      <SwitchRow id="two-step" Icon={Key} title={t.twoStep} hint={t.twoStepHint} on={on} onChange={(next) => ask(next !== me.two_step)} />
      {asking && (
        <form onSubmit={save} className="grid gap-3 px-4 pb-4 transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
          <label className="block text-sm font-medium">
            {on ? t.toTurnOn : t.toTurnOff}
            <input type="password" autoFocus required maxLength={128} autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setFailed(""))} aria-invalid={!!failed} className={`${input} font-normal`} />
          </label>
          <Failed message={failed} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ask(false)} className={secondary}>
              {t.cancel}
            </button>
            <button type="submit" disabled={busy || !password} className={secondary}>
              {busy ? t.saving : on ? t.turnOn : t.turnOff}
            </button>
          </div>
        </form>
      )}
    </div>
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
        <ul aria-busy={devices === null} className={group}>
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
              <p className="text-[13px] text-ink/70">{t.othersHint}</p>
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
        <p className="text-[13px] text-ink/70">
          {[where, d.current ? t.activeNow : lastUsed(d.last_used_at, lang), d.extension && t.withExtension].filter(Boolean).join(" · ")}
        </p>
      </div>
    </li>
  );
}
