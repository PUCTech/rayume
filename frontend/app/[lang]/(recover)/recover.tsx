"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ApiError, currentUser, forgotPassword, resetPassword, verifyResetCode } from "@/lib/auth";
import { CheckCircle } from "@/components/icons";
import { copy, } from "@/lib/i18n";
import { useLang } from "../lang";
import { FieldError, Spin, input, lead as leadClass, setSharedEmail, submit, title as titleClass, useSharedEmail } from "../(auth)/form";
import { buttonClass } from "@/components/site";
import { CodeStep, Problem } from "../(auth)/code-step";
import { failure } from "../(auth)/messages";

const text = copy({
  en: {
    home: "Rayume home",
    progress: "Progress",
    steps: ["Email", "Code", "New password"],
    stepState: (on: boolean, done: boolean): string => (done ? "done" : on ? "current step" : "not yet"),
    resetTitle: "Reset your password",
    changeTitle: "Change your password",
    emailLead: "We'll email you a 6-digit code.",
    email: "Email",
    emailPlaceholder: "you@example.com",
    badEmail: "Enter an email like you@example.com.",
    sendCode: "Send the code",
    sending: "Sending…",
    noAccount: "There's no Rayume account with this email.",
    signUp: "Sign up",
    passwordTitle: "Choose a new password",
    passwordLead: "This signs you out on your other devices.",
    newPassword: "New password",
    again: "Confirm new password",
    min8: "At least 8 characters",
    match: "Both passwords match",
    met: "done",
    unmet: "not yet",
    tooShort: "Use at least 8 characters.",
    mismatch: "The passwords don't match.",
    save: "Save password",
    saving: "Saving…",
    tooMany: "You've changed your password 3 times today. Try again tomorrow.",
    tooSlow: "Your code expired.",
    startOver: "Ask for a new code",
    doneTitle: "Password changed",
    doneLead: "You're signed out on your other devices.",
    toResumes: "Go to your resumes",
    toSettings: "Back to settings",
    remembered: "Remembered it?",
    signIn: "Sign in",
  },
  "pt-BR": {
    home: "Início do Rayume",
    progress: "Progresso",
    steps: ["Email", "Código", "Nova senha"],
    stepState: (on: boolean, done: boolean): string => (done ? "feito" : on ? "etapa atual" : "ainda não"),
    resetTitle: "Redefina sua senha",
    changeTitle: "Troque sua senha",
    emailLead: "Vamos mandar um código de 6 dígitos por email.",
    email: "Email",
    emailPlaceholder: "voce@exemplo.com",
    badEmail: "Digite um email como voce@exemplo.com.",
    sendCode: "Enviar o código",
    sending: "Enviando…",
    noAccount: "Não há uma conta no Rayume com este email.",
    signUp: "Criar conta",
    passwordTitle: "Escolha uma nova senha",
    passwordLead: "Isso encerra a sessão nos seus outros dispositivos.",
    newPassword: "Nova senha",
    again: "Confirme a nova senha",
    min8: "Pelo menos 8 caracteres",
    match: "As duas senhas batem",
    met: "feito",
    unmet: "ainda não",
    tooShort: "Use pelo menos 8 caracteres.",
    mismatch: "As senhas não batem.",
    save: "Salvar senha",
    saving: "Salvando…",
    tooMany: "Você já trocou a senha 3 vezes hoje. Tente de novo amanhã.",
    tooSlow: "Seu código expirou.",
    startOver: "Pedir um novo código",
    doneTitle: "Senha trocada",
    doneLead: "Sua sessão foi encerrada nos outros dispositivos.",
    toResumes: "Ir para seus currículos",
    toSettings: "Voltar às configurações",
    remembered: "Lembrou?",
    signIn: "Entrar",
  },
});
type Text = (typeof text)["en"];
type Step = "email" | "code" | "password" | "done";
const order: Step[] = ["email", "code", "password", "done"];

// Forgot, change and set a password, as one card that moves through its steps: the email, the 6-digit code
// from it (POST /auth/password/verify), then the new password (POST /auth/password/reset, which signs every
// session out and this one in). Signed in, the email is already yours and the way back is settings.
export function Recover() {
  const lang = useLang();
  const t = text[lang];
  // the email: what was typed here, else the signed-in account's, else what the sign-in page's field held
  const shared = useSharedEmail();
  const [typed, setTyped] = useState<string | null>(null);
  const [account, setAccount] = useState("");
  const email = typed ?? (account || shared);
  const signedIn = !!account;
  const [step, setStep] = useState<Step>("email");
  const [token, setToken] = useState("");
  useEffect(() => {
    currentUser().then((user) => user && setAccount(user.email), () => {});
  }, []);
  const at = order.indexOf(step);
  return (
    <div>
      <ol aria-label={t.progress} className="mb-10 flex gap-1.5">
        {t.steps.map((label, i) => (
          <li key={label} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
            <span className="sr-only">
              {label}: {t.stepState(i === at, i < at)}
            </span>
            <span
              aria-hidden
              className={`block h-full origin-left rounded-full bg-accent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${i < at ? "scale-x-100" : i === at ? "scale-x-[0.35]" : "scale-x-0"}`}
            />
          </li>
        ))}
      </ol>
      {/* each step slides in as the last one finishes; keyed, so it remounts and its first field takes focus */}
      <div key={step} className="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-x-6 starting:opacity-0">
        {step === "email" && (
          <EmailStep
            t={t}
            email={email}
            signedIn={signedIn}
            onEmail={(e) => (setTyped(e), setSharedEmail(e))}
            onSent={() => setStep("code")}
          />
        )}
        {step === "code" && (
          <CodeStep
            email={email}
            titleClass={titleClass}
            leadClass={leadClass}
            verify={(code) => verifyResetCode(email.trim(), code)}
            send={() => forgotPassword(email.trim())}
            onBack={signedIn ? undefined : () => setStep("email")}
            onVerified={(tk) => (setToken(tk), setStep("password"))}
          />
        )}
        {step === "password" && <PasswordStep t={t} token={token} onDone={() => setStep("done")} onExpired={() => setStep("email")} />}
        {step === "done" && <DoneStep t={t} signedIn={signedIn} />}
      </div>
      {step !== "done" && (
        <p className="mt-8 text-[14px] text-ink/70">
          {signedIn ? (
            <Link href="/settings/account" className="font-medium text-accent-text underline-offset-4 hover:underline">
              {t.toSettings}
            </Link>
          ) : (
            <>
              {t.remembered}{" "}
              <Link href={"/login"} className="font-medium text-accent-text underline-offset-4 hover:underline">
                {t.signIn}
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}

function Heading({ title, lead }: { title: string; lead: ReactNode }) {
  return (
    <>
      <h1 className={titleClass}>{title}</h1>
      <p className={leadClass}>{lead}</p>
    </>
  );
}

function EmailStep({ t, email, signedIn, onEmail, onSent }: { t: Text; email: string; signedIn: boolean; onEmail: (e: string) => void; onSent: () => void }) {
  const lang = useLang();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<ReactNode>("");
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const field = e.currentTarget.elements.namedItem("email") as HTMLInputElement;
    if (!field.validity.valid) {
      setBad(t.badEmail);
      return field.focus();
    }
    setBusy(true);
    setError("");
    try {
      await forgotPassword(email.trim());
      onSent();
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.detail === "no_account") {
        setBad(
          <>
            {t.noAccount}{" "}
            <Link href={"/signup"} className="underline underline-offset-2">
              {t.signUp}
            </Link>
          </>,
        );
        field.focus();
      } else setError(err instanceof ApiError && err.status === 422 ? t.badEmail : failure(err, lang));
    }
  };
  return (
    <form noValidate onSubmit={send} className="grid gap-6">
      <div>
        <Heading title={signedIn ? t.changeTitle : t.resetTitle} lead={t.emailLead} />
      </div>
      {error && <Problem>{error}</Problem>}
      <label className="block">
        <span className="text-[14px] font-medium">{t.email}</span>
        <input
          name="email"
          type="email"
          required
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(e) => (onEmail(e.target.value), setBad(""))}
          placeholder={t.emailPlaceholder}
          aria-invalid={!!bad}
          aria-describedby={bad ? "recover-email-error" : undefined}
          className={input}
        />
        {bad && <FieldError id="recover-email-error">{bad}</FieldError>}
      </label>
      <button type="submit" disabled={busy} className={submit}>
        {busy && <Spin />}
        {busy ? t.sending : t.sendCode}
      </button>
    </form>
  );
}

function PasswordStep({ t, token, onDone, onExpired }: { t: Text; token: string; onDone: () => void; onExpired: () => void }) {
  const lang = useLang();
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [bad, setBad] = useState<{ field: "next" | "again"; text: string } | null>(null);
  const [error, setError] = useState<ReactNode>("");
  const [busy, setBusy] = useState(false);
  const checks = [
    { ok: next.length >= 8, text: t.min8 },
    { ok: !!again && again === next, text: t.match },
  ];
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return setBad({ field: "next", text: t.tooShort });
    if (again !== next) return setBad({ field: "again", text: t.mismatch });
    setBusy(true);
    setError("");
    try {
      await resetPassword(token, next);
      onDone();
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 400)
        setError(
          <>
            {t.tooSlow}{" "}
            <button type="button" onClick={onExpired} className="font-medium underline underline-offset-2">
              {t.startOver}
            </button>
          </>,
        );
      else setError(err instanceof ApiError && err.detail === "too_many_password_changes" ? t.tooMany : failure(err, lang));
    }
  };
  const field = (name: "next" | "again", label: string, value: string, set: (v: string) => void, autoFocus = false) => (
    <label className="block">
      <span className="text-[14px] font-medium">{label}</span>
      <input
        type="password"
        autoComplete="new-password"
        maxLength={128}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => (set(e.target.value), setBad(null))}
        aria-invalid={bad?.field === name}
        aria-describedby={bad?.field === name ? `recover-${name}-error recover-checks` : "recover-checks"}
        className={input}
      />
      {bad?.field === name && <FieldError id={`recover-${name}-error`}>{bad.text}</FieldError>}
    </label>
  );
  return (
    <form noValidate onSubmit={save} className="grid gap-6">
      <div>
        <Heading title={t.passwordTitle} lead={t.passwordLead} />
      </div>
      {error && <Problem>{error}</Problem>}
      {field("next", t.newPassword, next, setNext, true)}
      {field("again", t.again, again, setAgain)}
      <ul id="recover-checks" className="-mt-1 grid gap-1.5 text-[13px]">
        {checks.map((c) => (
          <li key={c.text} className={`flex items-center gap-2 transition-colors duration-200 ${c.ok ? "text-success-text" : "text-ink/65"}`}>
            <CheckCircle aria-hidden weight={c.ok ? "fill" : "regular"} className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${c.ok ? "scale-110 text-success" : "text-ink/30"}`} />
            {c.text}
            <span className="sr-only">{c.ok ? t.met : t.unmet}</span>
          </li>
        ))}
      </ul>
      <button type="submit" disabled={busy} className={submit}>
        {busy && <Spin />}
        {busy ? t.saving : t.save}
      </button>
    </form>
  );
}

function DoneStep({ t, signedIn }: { t: Text; signedIn: boolean }) {
  return (
    <div className="grid gap-6" role="status">
      {/* the tick pops in, and one ring spreads from it */}
      <span className="relative grid size-14 place-items-center">
        <span aria-hidden className="absolute inset-0 rounded-full bg-success/25 opacity-0 transition duration-700 ease-out motion-reduce:hidden starting:scale-50 starting:opacity-100" />
        <CheckCircle aria-hidden weight="fill" className="size-14 text-success transition duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none starting:scale-50 starting:opacity-0" />
      </span>
      <div>
        <Heading title={t.doneTitle} lead={t.doneLead} />
      </div>
      <div className="grid w-full gap-3">
        <Link href="/resumes" className={submit}>
          {t.toResumes}
        </Link>
        {signedIn && (
          <Link href="/settings/account" className={buttonClass({ variant: "secondary", size: "lg", className: "w-full" })}>
            {t.toSettings}
          </Link>
        )}
      </div>
    </div>
  );
}
