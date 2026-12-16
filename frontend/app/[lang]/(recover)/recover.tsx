"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { ApiError, currentUser, forgotPassword, resetPassword, verifyResetCode } from "@/lib/auth";
import { CheckCircle, WarningCircle } from "@/components/icons";
import { copy, localize } from "@/lib/i18n";
import { useLang } from "../lang";
import { Mark } from "../logo";
import { LangSwitch } from "../lang-switch";
import { FieldError, input, setSharedEmail, submit, useSharedEmail } from "../(auth)/form";
import { failure } from "../(auth)/messages";

const serif = GeistSerifRegular.className;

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
    codeTitle: "Check your email",
    codeLead: (email: string) => `We sent a 6-digit code to ${email}.`,
    noAccount: "There's no Rayume account with this email.",
    signUp: "Sign up",
    code: "6-digit code",
    checking: "Checking…",
    wrongCode: "That code is wrong or expired.",
    lockedCode: "Too many wrong codes. Try again in 15 minutes.",
    resend: "Send a new code",
    resendIn: (s: number) => `New code in ${s}s`,
    resent: "A new code is on its way.",
    otherEmail: "Use another email",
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
    codeTitle: "Olhe seu email",
    codeLead: (email: string) => `Mandamos um código de 6 dígitos para ${email}.`,
    noAccount: "Não há uma conta no Rayume com este email.",
    signUp: "Criar conta",
    code: "Código de 6 dígitos",
    checking: "Conferindo…",
    wrongCode: "Esse código está errado ou expirou.",
    lockedCode: "Códigos errados demais. Tente de novo em 15 minutos.",
    resend: "Enviar outro código",
    resendIn: (s: number) => `Outro código em ${s}s`,
    resent: "Outro código está a caminho.",
    otherEmail: "Usar outro email",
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
const RESEND_AFTER = 30; // seconds before another code can be asked for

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
    <main className="w-full max-w-md">
      <Link href={signedIn ? "/resumes" : localize(lang, "/")} aria-label={t.home} className="mx-auto mb-6 flex w-fit items-center gap-2 transition hover:opacity-80">
        <Mark className="h-7 w-auto" />
        <span className={`${serif} text-[24px] leading-none`}>Rayume</span>
      </Link>
      <div className="rounded-[28px] bg-paper/85 p-6 shadow-[0_1px_2px_rgb(22_27_34/0.06),0_32px_80px_-32px_rgb(22_27_34/0.45)] ring-1 ring-ink/10 backdrop-blur-xl sm:p-8">
        <ol aria-label={t.progress} className="mb-7 flex gap-1.5">
          {t.steps.map((label, i) => (
            <li key={label} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span className="sr-only">
                {label}: {t.stepState(i === at, i < at)}
              </span>
              <span aria-hidden className={`block h-full rounded-full bg-accent-deep transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${i < at ? "w-full" : i === at ? "w-1/3" : "w-0"}`} />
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
          {step === "code" && <CodeStep t={t} email={email} signedIn={signedIn} onBack={() => setStep("email")} onVerified={(tk) => (setToken(tk), setStep("password"))} />}
          {step === "password" && <PasswordStep t={t} token={token} onDone={() => setStep("done")} onExpired={() => setStep("email")} />}
          {step === "done" && <DoneStep t={t} signedIn={signedIn} />}
        </div>
      </div>
      {step !== "done" && (
        <p className="mt-6 text-center text-sm text-ink/65">
          {signedIn ? (
            <Link href="/settings/account" className="font-medium text-accent-text">
              {t.toSettings}
            </Link>
          ) : (
            <>
              {t.remembered}{" "}
              <Link href={localize(lang, "/login")} className="font-medium text-accent-text">
                {t.signIn}
              </Link>
            </>
          )}
        </p>
      )}
      {/* English | Português, as in the footer: this page has no footer of its own */}
      <LangSwitch className="mt-4 justify-center text-xs text-ink/55" />
    </main>
  );
}

function Heading({ title, lead }: { title: string; lead: ReactNode }) {
  return (
    <>
      <h1 className={`${serif} text-[clamp(2rem,8vw,2.4rem)] leading-[1.05] tracking-[-0.03em]`}>{title}</h1>
      <p className="mt-3 text-ink/65">{lead}</p>
    </>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl bg-error/15 px-4 py-3 text-sm text-error-text transition duration-300 motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
      <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
      <span>{children}</span>
    </p>
  );
}

const quiet = "font-medium text-accent-text transition hover:underline disabled:pointer-events-none disabled:text-ink/45 pointer-coarse:min-h-11";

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
            <Link href={localize(lang, "/signup")} className="underline underline-offset-2">
              {t.signUp}
            </Link>
          </>,
        );
        field.focus();
      } else setError(err instanceof ApiError && err.status === 422 ? t.badEmail : failure(err, lang));
    }
  };
  return (
    <form noValidate onSubmit={send} className="grid gap-5">
      <div>
        <Heading title={signedIn ? t.changeTitle : t.resetTitle} lead={t.emailLead} />
      </div>
      {error && <Problem>{error}</Problem>}
      <label className="block">
        <span className="text-sm font-medium">{t.email}</span>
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
      <button type="submit" disabled={busy} className={`${submit} disabled:opacity-70`}>
        {busy ? t.sending : t.sendCode}
      </button>
    </form>
  );
}

// Six boxes over one real input (numeric, one-time-code, so phones offer the code from the email): typing or
// pasting fills them, and the sixth digit checks it at once.
function CodeStep({ t, email, signedIn, onBack, onVerified }: { t: Text; email: string; signedIn: boolean; onBack: () => void; onVerified: (token: string) => void }) {
  const lang = useLang();
  const field = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(true);
  const [state, setState] = useState<"" | "checking" | "ok" | "bad">("");
  const [error, setError] = useState("");
  const [wait, setWait] = useState(RESEND_AFTER);
  const [resent, setResent] = useState(false);
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);
  const check = async (full: string) => {
    setState("checking");
    setError("");
    try {
      const token = await verifyResetCode(email.trim(), full);
      setState("ok");
      // a beat on the green boxes before the next step slides in
      setTimeout(() => onVerified(token), 550);
    } catch (e) {
      setState("bad");
      setError(e instanceof ApiError && e.status === 400 ? t.wrongCode : e instanceof ApiError && e.status === 429 ? t.lockedCode : failure(e, lang));
      setCode("");
      field.current?.focus();
    }
  };
  const type = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (state === "bad") setState("");
    if (digits.length === 6 && state !== "checking") check(digits);
  };
  const resend = () => {
    setWait(RESEND_AFTER);
    setError("");
    forgotPassword(email.trim()).then(
      () => setResent(true),
      (e) => setError(failure(e, lang)),
    );
  };
  return (
    <div className="grid gap-5">
      <div>
        <Heading title={t.codeTitle} lead={t.codeLead(email)} />
      </div>
      {error && <Problem>{error}</Problem>}
      <div className={`relative ${state === "bad" ? "animate-shake motion-reduce:animate-none" : ""}`}>
        <input
          ref={field}
          id="recover-code"
          value={code}
          onChange={(e) => type(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={state === "checking" || state === "ok"}
          aria-label={t.code}
          aria-invalid={state === "bad"}
          className="absolute inset-0 z-10 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        />
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length: 6 }, (_, i) => {
            const digit = code[i];
            const current = focused && !state && i === Math.min(code.length, 5);
            const tone =
              state === "ok"
                ? "bg-success/10 ring-2 ring-success text-success-text"
                : state === "bad"
                  ? "bg-surface ring-2 ring-error"
                  : current
                    ? "bg-surface ring-2 ring-accent-text"
                    : "bg-surface ring-1 ring-ink/10";
            return (
              <div
                key={i}
                style={{ transitionDelay: state === "ok" ? `${i * 45}ms` : undefined }}
                className={`grid h-14 place-items-center rounded-2xl text-2xl font-medium tabular-nums transition duration-200 motion-reduce:transition-none sm:h-16 ${tone} ${state === "checking" ? "animate-pulse motion-reduce:animate-none" : ""}`}
              >
                {digit && (
                  <span key={digit + i} className="transition duration-200 ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0">
                    {digit}
                  </span>
                )}
                {current && !digit && <span className="h-6 w-px animate-pulse bg-accent-text motion-reduce:animate-none" />}
              </div>
            );
          })}
        </div>
      </div>
      <p role="status" className="min-h-5 text-sm text-ink/60">
        {state === "checking" ? t.checking : resent && !error ? t.resent : ""}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <button type="button" onClick={resend} disabled={wait > 0} className={quiet}>
          {wait > 0 ? t.resendIn(wait) : t.resend}
        </button>
        {!signedIn && (
          <button type="button" onClick={onBack} className={quiet}>
            {t.otherEmail}
          </button>
        )}
      </div>
    </div>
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
      <span className="text-sm font-medium">{label}</span>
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
    <form noValidate onSubmit={save} className="grid gap-5">
      <div>
        <Heading title={t.passwordTitle} lead={t.passwordLead} />
      </div>
      {error && <Problem>{error}</Problem>}
      {field("next", t.newPassword, next, setNext, true)}
      {field("again", t.again, again, setAgain)}
      <ul id="recover-checks" className="-mt-1 grid gap-1.5 text-[13px]">
        {checks.map((c) => (
          <li key={c.text} className={`flex items-center gap-2 transition-colors duration-200 ${c.ok ? "text-success-text" : "text-ink/55"}`}>
            <CheckCircle aria-hidden weight={c.ok ? "fill" : "regular"} className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${c.ok ? "scale-110 text-success" : "text-ink/30"}`} />
            {c.text}
            <span className="sr-only">{c.ok ? t.met : t.unmet}</span>
          </li>
        ))}
      </ul>
      <button type="submit" disabled={busy} className={`${submit} disabled:opacity-70`}>
        {busy ? t.saving : t.save}
      </button>
    </form>
  );
}

function DoneStep({ t, signedIn }: { t: Text; signedIn: boolean }) {
  return (
    <div className="grid justify-items-center gap-5 text-center" role="status">
      {/* the tick pops in, and one ring spreads from it */}
      <span className="relative grid size-16 place-items-center">
        <span aria-hidden className="absolute inset-0 rounded-full bg-success/25 opacity-0 transition duration-700 ease-out motion-reduce:hidden starting:scale-50 starting:opacity-100" />
        <CheckCircle aria-hidden weight="fill" className="size-16 text-success transition duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none starting:scale-50 starting:opacity-0" />
      </span>
      <div>
        <Heading title={t.doneTitle} lead={t.doneLead} />
      </div>
      <div className="grid w-full gap-3">
        <Link href="/resumes" className={submit}>
          {t.toResumes}
        </Link>
        {signedIn && (
          <Link href="/settings/account" className="inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97]">
            {t.toSettings}
          </Link>
        )}
      </div>
    </div>
  );
}
