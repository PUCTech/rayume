"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { api, ApiError, say, type Calendar, type Experience, type JobPosting, type MyPlan, type Resume, type ResumeItem } from "@/lib/api";
import { changePassword, forgotPassword, logout, resetPassword, verifyResetCode, type User } from "@/lib/auth";
import { CaretRight, DownloadSimple, EnvelopeSimple, Trash, WarningCircle } from "@/components/icons";
import { masterTexts } from "@/lib/experiences";
import { copy, langs } from "@/lib/i18n";
import { useLang } from "../../lang";
import { primary } from "../../resumes/shared";
import { UserPhoto } from "../../user-photo";
import { chatLog, listVersions, setMe, usePlan } from "../../resumes/store";
import { toast } from "../../toast";
import { input } from "../../(auth)/form";
import { legal } from "../../legal/info";

const text = copy({
  en: {
    current: "Current password",
    forgot: "Forgot password?",
    next: "New password",
    confirm: "Confirm password",
    short: "At least 8 characters.",
    differ: "The two passwords don't match.",
    wrong: "That's not your current password.",
    tooMany: "You've changed your password 3 times today. Try again tomorrow.",
    signsOut: "A new password signs you out of every device except this one.",
    apps: (n: number) => (n === 1 ? "The app connected to your account won't be affected." : `The ${n} apps connected to your account won't be affected.`),
    save: "Save",
    saving: "Saving…",
    changed: "Password changed",
    setDone: "Password set. You can sign in with your email now.",
    emailFirst: (email: string) => `You don't have a password yet. To set one, confirm it's you with a 6-digit code we email to ${email}.`,
    emailInstead: (email: string) => `No problem: we'll email a 6-digit code to ${email}, and it takes the place of your current password.`,
    sendCode: "Email me a code",
    sending: "Sending…",
    resend: "Send it again",
    codeSent: (email: string) => `Code sent to ${email}`,
    code: "Code from the email",
    codeShape: "The code is the 6 digits in the email.",
    badCode: "That code isn't right, or it expired. Send a new one.",
    useCurrent: "Use my current password",
    dataLead: "A copy of what you have in Rayume.",
    dataLabel: "Rayume data",
    dataBody: "Your profile, experience, saved jobs and what they ask for, calendar, every resume with all its versions, your chats, connected apps, signed-in devices, payments and which features you used, as one JSON file. It downloads right away, no waiting for an email.",
    rayume: "Rayume",
    download: "Download",
    preparing: "Preparing…",
    downloading: "Your data is downloading",
    willDelete: "This will delete your account",
    willDeleteBody: "You're about to close your Rayume account. You'll be signed out everywhere, and the browser extension and connected apps stop working.",
    know: "What else you should know",
    comeback: "Sign in again within 30 days and everything is back as you left it.",
    erase: "After that, your resumes and data are erased for good, and your email and @username are free again. To have it done sooner, write to",
    usernameOnly: "If you just want to change your @username, you don't need to delete your account: edit it in",
    profile: "Personal information",
    copyFirst: "If you want a copy of your data,",
    downloadIt: "download it",
    planEnds: (plan: string) => `What's left of ${plan} ends with your account. Within 7 days of paying you can ask for all of it back in Settings, Plan.`,
    copyFirstEnd: "first. Once erased, it can't be recovered.",
    typeToConfirm: (u: string) => `Type your username (${u}) to confirm`,
    delete: "Delete account",
    deleting: "Deleting…",
  },
  "pt-BR": {
    current: "Senha atual",
    forgot: "Esqueceu a senha?",
    next: "Nova senha",
    confirm: "Confirme a senha",
    short: "Pelo menos 8 caracteres.",
    differ: "As duas senhas não são iguais.",
    wrong: "Essa não é sua senha atual.",
    tooMany: "Você já mudou sua senha 3 vezes hoje. Tente de novo amanhã.",
    signsOut: "Uma nova senha encerra sua sessão em todos os dispositivos, menos neste.",
    apps: (n: number) => (n === 1 ? "O app conectado à sua conta não é afetado." : `Os ${n} apps conectados à sua conta não são afetados.`),
    save: "Salvar",
    saving: "Salvando…",
    changed: "Senha alterada",
    setDone: "Senha definida. Agora você também entra com seu email.",
    emailFirst: (email: string) => `Você ainda não tem senha. Para definir uma, confirme que é você com um código de 6 dígitos que mandamos para ${email}.`,
    emailInstead: (email: string) => `Sem problema: mandamos um código de 6 dígitos para ${email}, e ele substitui sua senha atual.`,
    sendCode: "Me mande um código",
    sending: "Enviando…",
    resend: "Mandar de novo",
    codeSent: (email: string) => `Código enviado para ${email}`,
    code: "Código do email",
    codeShape: "O código são os 6 dígitos do email.",
    badCode: "Esse código não está certo, ou expirou. Peça um novo.",
    useCurrent: "Usar minha senha atual",
    dataLead: "Uma cópia do que você tem no Rayume.",
    dataLabel: "Dados do Rayume",
    dataBody: "Seu perfil, experiência, vagas salvas e o que elas pedem, calendário, todos os currículos com todas as versões, suas conversas, apps conectados, dispositivos conectados, pagamentos e quais recursos você usou, em um arquivo JSON. Baixa na hora, sem esperar um email.",
    rayume: "Rayume",
    download: "Baixar",
    preparing: "Preparando…",
    downloading: "Seus dados estão sendo baixados",
    willDelete: "Isso vai excluir sua conta",
    willDeleteBody: "Você está prestes a fechar sua conta do Rayume. Sua sessão será encerrada em todos os lugares, e a extensão do navegador e os apps conectados param de funcionar.",
    know: "O que mais você deve saber",
    comeback: "Entre de novo em até 30 dias e tudo volta como você deixou.",
    erase: "Depois disso, seus currículos e dados são apagados de vez, e seu email e @nome de usuário ficam livres. Para apagar antes, escreva para",
    usernameOnly: "Se você só quer mudar seu @nome de usuário, não precisa excluir a conta: edite em",
    profile: "Dados pessoais",
    copyFirst: "Se você quer uma cópia dos seus dados,",
    downloadIt: "baixe",
    planEnds: (plan: string) => `O que resta do ${plan} acaba junto com a conta. Até 7 dias depois de pagar, você pode pedir tudo de volta em Configurações, Plano.`,
    copyFirstEnd: "antes. Depois de apagados, não dá para recuperar.",
    typeToConfirm: (u: string) => `Digite seu nome de usuário (${u}) para confirmar`,
    delete: "Excluir conta",
    deleting: "Excluindo…",
  },
});

const label = "block text-sm font-medium";
const secondary = "inline-flex h-10 w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-4 text-[14px] font-medium text-ink shadow-card transition duration-200 hover:-translate-y-px active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 pointer-coarse:h-11";
const link = "font-medium text-accent-text underline underline-offset-2";

export function Failed({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="flex items-start gap-1.5 text-sm text-error-text">
      <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
      {message}
    </p>
  ) : null;
}

// /settings/account/password, X's Change your password: the current one (Forgot password? under it), the new one
// twice, Save. Without the current one (forgotten, or an account that only signs in with GitHub, Google or
// LinkedIn and has none yet), a 6-digit code emailed to you takes its place, on this same page: a session alone
// never sets a password. The current one goes to POST /auth/password/change; the code to /auth/password/verify,
// then /auth/password/reset. Either keeps you signed in here and signs out the rest.
export function PasswordPage({ me }: { me: User }) {
  const t = text[useLang()];
  const [byEmail, setByEmail] = useState(!me.has_password);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const empty = { current: "", code: "", next: "", confirm: "" };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({});
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  // apps connect with tokens of their own (/settings/apps), which a new password leaves alone
  const [apps, setApps] = useState(0);
  useEffect(() => {
    api<{ revoked_at: string | null }[]>("/me/tokens").then((list) => setApps(list.filter((k) => !k.revoked_at).length), () => {});
  }, []);
  const set = (k: keyof typeof v, value: string) => (setV({ ...v, [k]: value }), setErrors({ ...errors, [k]: undefined }), setFailed(""));
  const focus = (id: string) => setTimeout(() => document.getElementById(id)?.focus());
  const viaEmail = (on: boolean) => (setByEmail(on), setSent(false), setV(empty), setErrors({}), setFailed(""));
  const send = () => {
    setSending(true);
    setFailed("");
    forgotPassword(me.email)
      .then(() => (setSent(true), toast(t.codeSent(me.email)), focus("pw-code")))
      .catch((err) => setFailed(say(err)))
      .finally(() => setSending(false));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = {
      code: byEmail && !/^\d{6}$/.test(v.code.trim()) ? t.codeShape : undefined,
      next: v.next.length < 8 ? t.short : undefined,
      confirm: v.next !== v.confirm ? t.differ : undefined,
    };
    setErrors(found);
    const first = (["code", "next", "confirm"] as const).find((k) => found[k]);
    if (first) return document.getElementById(`pw-${first}`)?.focus();
    setBusy(true);
    const done = byEmail ? verifyResetCode(me.email, v.code.trim()).then((token) => resetPassword(token, v.next)) : changePassword(v.current, v.next);
    done
      .then((user) => {
        toast(me.has_password ? t.changed : t.setDone);
        setMe(user);
        viaEmail(false);
      })
      .catch((err) => {
        const detail = err instanceof ApiError ? err.detail : null;
        if (detail === "wrong_password") {
          setErrors({ current: t.wrong });
          focus("pw-current");
        } else if (detail === "invalid_code") {
          setErrors({ code: t.badCode });
          focus("pw-code");
        } else setFailed(detail === "too_many_password_changes" ? t.tooMany : say(err));
      })
      .finally(() => setBusy(false));
  };
  const field = (k: keyof typeof v, name: string, autoComplete: string, code = false) => (
    <label className={label}>
      {name}
      <input
        id={`pw-${k}`}
        type={code ? "text" : "password"}
        inputMode={code ? "numeric" : undefined}
        maxLength={code ? 6 : 128}
        required
        autoComplete={autoComplete}
        value={v[k]}
        onChange={(e) => set(k, code ? e.target.value.replace(/\D/g, "") : e.target.value)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `pw-${k}-error` : undefined}
        className={`${input} font-normal ${code ? "tracking-[0.3em]" : ""}`}
      />
      {errors[k] && (
        <span id={`pw-${k}-error`} className="mt-1.5 block text-sm font-normal text-error-text">
          {errors[k]}
        </span>
      )}
    </label>
  );
  const row = "-mx-3 -my-2 flex min-h-11 items-center justify-between rounded-2xl px-3 text-left text-[15px] font-medium transition hover:bg-ink/[0.05]";
  const ready = (byEmail ? sent && v.code : v.current) && v.next && v.confirm;
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {byEmail ? (
        <>
          <p className="text-[15px] leading-relaxed text-ink/75">{me.has_password ? t.emailInstead(me.email) : t.emailFirst(me.email)}</p>
          {sent ? (
            <>
              {field("code", t.code, "one-time-code", true)}
              <button type="button" onClick={send} disabled={sending} className="-mt-2 w-fit text-sm font-medium text-accent-text disabled:opacity-60">
                {sending ? t.sending : t.resend}
              </button>
            </>
          ) : (
            <button type="button" onClick={send} disabled={sending} className={secondary}>
              <EnvelopeSimple aria-hidden className="size-4" />
              {sending ? t.sending : t.sendCode}
            </button>
          )}
          {me.has_password && (
            <button type="button" onClick={() => viaEmail(false)} className={row}>
              {t.useCurrent}
              <CaretRight aria-hidden className="size-4 text-ink/70" />
            </button>
          )}
        </>
      ) : (
        <>
          {field("current", t.current, "current-password")}
          <button type="button" onClick={() => viaEmail(true)} className={row}>
            {t.forgot}
            <CaretRight aria-hidden className="size-4 text-ink/70" />
          </button>
        </>
      )}
      {(!byEmail || sent) && (
        <>
          {field("next", t.next, "new-password")}
          {field("confirm", t.confirm, "new-password")}
          <div className="grid gap-3 text-[13px] text-ink/70">
            <p>{t.signsOut}</p>
            {apps > 0 && <p>{t.apps(apps)}</p>}
          </div>
        </>
      )}
      <Failed message={failed} />
      {(!byEmail || sent) && (
        <button type="submit" disabled={busy || !ready} className={`${primary} justify-self-end disabled:opacity-50 disabled:shadow-none`}>
          {busy ? t.saving : t.save}
        </button>
      )}
    </form>
  );
}

// /settings/account/data, X's Download an archive of your data: what's in it, then Rayume with its button.
// Everything is one JSON file built in the browser from the API, so it downloads at once.
export function DataPage({ username }: { username: string }) {
  const t = text[useLang()];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const download = async () => {
    setBusy(true);
    setFailed("");
    try {
      const [me, experiences, ...translated] = await Promise.all([api("/me"), api<Experience[]>("/experiences"), ...langs.map(masterTexts)]);
      const [jobs, items, usage, calendar, plan] = await Promise.all([api<JobPosting[]>("/job-postings"), api<ResumeItem[]>("/resumes"), api<object[]>("/events"), api<Calendar>("/calendar"), api<MyPlan>("/me/plan")]);
      const [chats, skills, apps, devices] = await Promise.all([api<object[]>("/chats/export"), api<object[]>("/skills"), api<object[]>("/me/tokens"), api<{ sessions: object[] }>("/auth/sessions")]);
      // one resume at a time: each asks for all its versions at once
      const resumes = [];
      for (const { public_id: id, title } of items) {
        const [versions, chat] = await Promise.all([listVersions(id), chatLog(id)]);
        resumes.push({ public_id: id, title, versions: await Promise.all(versions.map((v) => api<Resume>(`/resumes/${id}/versions/${v.version}`))), chat });
      }
      const full = await Promise.all(jobs.map((j) => api<JobPosting>(`/job-postings/${j.public_id}`)));
      const sent = await Promise.all(jobs.flatMap((j) => (j.sent_resume ? [api<Resume>(`/resumes/${j.sent_resume.public_id}/versions/${j.sent_resume.version}`)] : [])));
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), me, experiences, translations: translated, jobs: full, calendar_events: calendar.events, resumes, sent_resumes: sent, chats, job_skills: skills, connected_apps: apps, devices: devices.sessions, usage, payments: plan.payments }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `rayume-${username}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast(t.downloading);
    } catch (e) {
      setFailed(say(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink/70">{t.dataLead}</p>
      <h2 className="pt-2 text-sm font-medium text-ink/70">{t.dataLabel}</h2>
      <p className="text-[15px] leading-relaxed text-ink/75">{t.dataBody}</p>
      <div className="flex items-center justify-between gap-4 border-b border-ink/10 py-4">
        <p className="text-[15px] font-medium">{t.rayume}</p>
        <button type="button" onClick={download} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-on-ink transition hover:bg-ink/85 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
          <DownloadSimple aria-hidden className="size-4" />
          {busy ? t.preparing : t.download}
        </button>
      </div>
      <Failed message={failed} />
    </div>
  );
}

// /settings/account/delete, X's Deactivate account: whose account, what happens, what else to know, then the
// button, which waits for the username typed in. DELETE /me disables the account; erasing is a request by email.
export function DeletePage({ me }: { me: User }) {
  const t = text[useLang()];
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (typed.trim().toLowerCase() !== me.username) return;
    setBusy(true);
    try {
      await api("/me", { method: "DELETE" });
      await logout();
      window.location.replace("/");
    } catch (err) {
      setFailed(say(err));
      setBusy(false);
    }
  };
  const plan = usePlan().data?.periods[0];
  const heading = "text-sm font-medium text-ink/70";
  const body = "text-[15px] leading-relaxed text-ink/75";
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-3 border-b border-ink/10 pb-5">
        <UserPhoto name={me.name} src={me.picture_url} className="size-11" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium">{me.name}</p>
          <p className="truncate text-sm text-ink/70">@{me.username}</p>
        </div>
      </div>
      <h2 className={heading}>{t.willDelete}</h2>
      <p className={body}>{t.willDeleteBody}</p>
      <h2 className={`${heading} pt-2`}>{t.know}</h2>
      <p className={body}>{t.comeback}</p>
      <p className={body}>
        {t.erase}{" "}
        <a href={`mailto:${legal.email}`} className={link}>
          {legal.email}
        </a>
        .
      </p>
      {plan && <p className={body}>{t.planEnds(plan.plan === "pro" ? "Pro" : "Plus")}</p>}
      <p className={body}>
        {t.usernameOnly}{" "}
        <Link href="/settings/profile" className={link}>
          {t.profile}
        </Link>
        .
      </p>
      <p className={body}>
        {t.copyFirst}{" "}
        <Link href="/settings/account/data" className={link}>
          {t.downloadIt}
        </Link>{" "}
        {t.copyFirstEnd}
      </p>
      <form onSubmit={remove} className="grid gap-4 pt-2">
        <label className={label}>
          {t.typeToConfirm(me.username)}
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${input} font-normal`} />
        </label>
        <Failed message={failed} />
        <button
          type="submit"
          disabled={busy || typed.trim().toLowerCase() !== me.username}
          className="inline-flex w-fit items-center gap-1.5 rounded-full bg-error px-5 py-2.5 text-sm font-medium text-white transition hover:bg-error/90 active:scale-[0.97] disabled:opacity-50 pointer-coarse:min-h-11"
        >
          <Trash aria-hidden className="size-4" />
          {busy ? t.deleting : t.delete}
        </button>
      </form>
    </div>
  );
}
