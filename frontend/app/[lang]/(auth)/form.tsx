"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ChangeEvent, type ComponentProps, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, cameFrom, connecting, currentUser, lastWay, leftFor, link, login, logout, needsCode, register, resetPassword, signInUrl, signInWithPasskey, verifyEmail, unsubscribe, type Provider, type User } from "@/lib/auth";
import { afterSignIn, cancelled, passkeysWork } from "@/lib/passkeys";
import { saveOnboarding } from "../onboarding/store";
import { loadedMe, setMe } from "../resumes/store";
import { CodeStep } from "./code-step";
import { badField, failure } from "./messages";
import { brandInk } from "../(home)/brand-logo";
import { legal } from "../legal/info";
import { templateOf } from "../templates/data";
import { copy, } from "@/lib/i18n";
import { useLang } from "../lang";
import { CheckCircle, CircleNotch, Fingerprint, WarningCircle } from "@/components/icons";
import { buttonClass } from "@/components/site";

const text = copy({
  en: {
    check: "Check this field.",
    github: "Continue with GitHub",
    google: "Continue with Google",
    linkedin: "Continue with LinkedIn",
    orEmail: "or with email",
    cancelled: "Sign-in was cancelled. Pick a way in when you're ready.",
    expired: "That sign-in took too long. Try again.",
    limited: "Too many sign-in attempts from your network. Try again in 15 minutes.",
    emailMissing: (p: string) => `${p} didn't share a verified email with us. Verify it there, or sign in another way.`,
    identityTaken: (p: string) => `That ${p} account is connected to a different Rayume account. Sign in to that one instead.`,
    emailMismatch: (p: string) => `Your ${p} email isn't this account's email, so we couldn't connect it.`,
    oauthFailed: "That sign-in didn't go through. Try again, or use your email.",
    wrongPassword: "That email and password don't match an account.",
    signedInAs: (email: string, p: string) => `You're signed in as ${email}. Connect ${p} to this account?`,
    connecting: "Connecting…",
    connect: (p: string) => `Connect ${p}`,
    another: "Use another account",
    linkFirst: (p: string) => `You already have an account with this email. Sign in to it and we'll connect ${p}.`,
    email: "Email",
    emailPlaceholder: "you@example.com",
    emailMessage: "Enter an email like you@example.com.",
    password: "Password",
    passwordMessage: "Enter your password.",
    forgot: "Forgot password?",
    signingIn: "Signing in…",
    signIn: "Sign in",
    lastUsed: "Last used",
    passkey: "Sign in with a passkey",
    passkeyCancelled: "No passkey was used. Try again, or sign in another way.",
    passkeyUnknown: "That passkey doesn't open any Rayume account. Sign in another way, then add a new one in Settings.",
    passkeyFailed: "This browser couldn't use a passkey here. Sign in another way.",
    newHere: "New to Rayume?",
    create: "Create an account",
    steps: ["Account", "Password", "Name"],
    step: (n: number, of: number, name: string) => `Step ${n} of ${of}: ${name}`,
    createTitle: "Create your account",
    createLead: "Free while you hunt. It takes a minute.",
    emailTaken: "That email already has an account.",
    signInInstead: "Sign in instead",
    usernameTaken: "That username is taken. Try another.",
    username: "Username",
    usernameHint: "3 to 30 characters: lowercase letters, numbers, hyphens and underscores.",
    usernameMessage: "Use 3 to 30 lowercase letters, numbers, - or _.",
    newPasswordHint: "At least 8 characters.",
    newPasswordMessage: "Use at least 8 characters.",
    confirm: "Confirm password",
    mismatch: "The passwords don't match.",
    callYou: "What should we call you?",
    callYouMessage: "Tell us what to call you.",
    back: "Back",
    next: "Continue",
    creating: "Creating your account…",
    createAccount: "Create account",
    haveOne: "Already have an account?",
    agree: [`By creating an account you confirm you're ${legal.minimumAge} or older and agree to our `, "Terms", " and ", "Privacy Policy", "."],
    tooManyChanges: "You've changed your password 3 times today. Try again tomorrow.",
    askNew: "Ask for a new one",
    linkExpired: "That link has expired or was already used.",
    noCode: "That link is missing its code.",
    newPassword: "New password",
    saving: "Saving…",
    saveSignIn: "Save and sign in",
    noCodeVerify: "That link is missing its code. Open the one in the email again.",
    confirming: "Confirming your email…",
    verifyExpired: "That link has expired, or it was sent to an email the account no longer uses. Ask for a new one from your home page.",
    confirmed: "Thanks. Your email is confirmed.",
    toResumes: "Go to your resumes",
    stopping: "Turning them off…",
    stopFailed: "This link doesn't work anymore. You can turn the emails off in Settings, Account and data.",
    stopped: "Done. You won't get reminder emails anymore. The bell in Rayume still shows what's due.",
    toSettings: "Open Settings",
  },
  "pt-BR": {
    check: "Confira este campo.",
    github: "Continuar com GitHub",
    google: "Continuar com Google",
    linkedin: "Continuar com LinkedIn",
    orEmail: "ou com email",
    cancelled: "O login foi cancelado. Escolha como entrar quando quiser.",
    expired: "Esse login demorou demais. Tente de novo.",
    limited: "Muitas tentativas de login da sua rede. Tente de novo em 15 minutos.",
    emailMissing: (p: string) => `O ${p} não compartilhou um email verificado com a gente. Verifique lá, ou entre de outro jeito.`,
    identityTaken: (p: string) => `Essa conta do ${p} está ligada a outra conta do Rayume. Entre nela.`,
    emailMismatch: (p: string) => `Seu email do ${p} não é o email desta conta, então não conseguimos conectar.`,
    oauthFailed: "Esse login não deu certo. Tente de novo, ou use seu email.",
    wrongPassword: "Esse email e essa senha não batem com nenhuma conta.",
    signedInAs: (email: string, p: string) => `Você entrou como ${email}. Conectar o ${p} a esta conta?`,
    connecting: "Conectando…",
    connect: (p: string) => `Conectar ${p}`,
    another: "Usar outra conta",
    linkFirst: (p: string) => `Você já tem uma conta com este email. Entre nela e a gente conecta o ${p}.`,
    email: "Email",
    emailPlaceholder: "voce@exemplo.com",
    emailMessage: "Digite um email como voce@exemplo.com.",
    password: "Senha",
    passwordMessage: "Digite sua senha.",
    forgot: "Esqueceu a senha?",
    signingIn: "Entrando…",
    signIn: "Entrar",
    lastUsed: "Último uso",
    passkey: "Entrar com chave de acesso",
    passkeyCancelled: "Nenhuma chave de acesso foi usada. Tente de novo, ou entre de outro jeito.",
    passkeyUnknown: "Essa chave não abre nenhuma conta do Rayume. Entre de outro jeito e adicione uma nova nas Configurações.",
    passkeyFailed: "Este navegador não conseguiu usar uma chave de acesso aqui. Entre de outro jeito.",
    newHere: "Novo no Rayume?",
    create: "Criar uma conta",
    steps: ["Conta", "Senha", "Nome"],
    step: (n: number, of: number, name: string) => `Passo ${n} de ${of}: ${name}`,
    createTitle: "Crie sua conta",
    createLead: "Grátis enquanto você procura. Leva um minuto.",
    emailTaken: "Esse email já tem uma conta.",
    signInInstead: "Entrar nela",
    usernameTaken: "Esse nome de usuário já existe. Tente outro.",
    username: "Nome de usuário",
    usernameHint: "De 3 a 30 caracteres: letras minúsculas, números, hífens e sublinhados.",
    usernameMessage: "Use de 3 a 30 letras minúsculas, números, - ou _.",
    newPasswordHint: "Pelo menos 8 caracteres.",
    newPasswordMessage: "Use pelo menos 8 caracteres.",
    confirm: "Confirme a senha",
    mismatch: "As senhas não batem.",
    callYou: "Como devemos te chamar?",
    callYouMessage: "Diga como devemos te chamar.",
    back: "Voltar",
    next: "Continuar",
    creating: "Criando sua conta…",
    createAccount: "Criar conta",
    haveOne: "Já tem uma conta?",
    agree: [`Ao criar uma conta você confirma que tem ${legal.minimumAge} anos ou mais e concorda com nossos `, "Termos", " e com a ", "Política de Privacidade", "."],
    tooManyChanges: "Você já trocou a senha 3 vezes hoje. Tente de novo amanhã.",
    askNew: "Peça um novo",
    linkExpired: "Esse link expirou ou já foi usado.",
    noCode: "Esse link está sem o código.",
    newPassword: "Nova senha",
    saving: "Salvando…",
    saveSignIn: "Salvar e entrar",
    noCodeVerify: "Esse link está sem o código. Abra de novo o link do email.",
    confirming: "Confirmando seu email…",
    verifyExpired: "Esse link expirou, ou foi enviado para um email que a conta não usa mais. Peça um novo na sua página inicial.",
    confirmed: "Obrigado. Seu email está confirmado.",
    toResumes: "Ir para seus currículos",
    stopping: "Desligando…",
    stopFailed: "Este link não funciona mais. Você pode desligar os emails em Configurações, Conta e dados.",
    stopped: "Pronto. Você não recebe mais emails de lembrete. O sino no Rayume continua mostrando o que há para fazer.",
    toSettings: "Abrir Configurações",
  },
});
type Text = (typeof text)["en"];

// 16px on phones, or iOS Safari zooms the page when an input takes focus
export const input =
  "mt-2 block w-full rounded-xl bg-surface px-3.5 py-3 text-base text-ink shadow-card transition-shadow duration-150 placeholder:text-ink/50 hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_20%,transparent),0_1px_2px_rgb(22_27_34/0.06)] focus:outline-none focus:shadow-[0_0_0_2px_var(--color-accent-text),0_0_0_6px_color-mix(in_oklab,var(--color-accent)_12%,transparent)] disabled:opacity-60 sm:text-[15px] aria-invalid:shadow-[0_0_0_1px_var(--color-error),0_0_0_5px_color-mix(in_oklab,var(--color-error)_10%,transparent)] aria-invalid:focus:shadow-[0_0_0_2px_var(--color-error-text),0_0_0_6px_color-mix(in_oklab,var(--color-error)_12%,transparent)] aria-invalid:animate-shake motion-reduce:animate-none";

// the auth pages' title and the line under it (docs/design/SYSTEM.md, Type: page title)
export const title = "font-heading max-w-[18ch] text-[28px] leading-[1.05] tracking-[-0.02em] sm:text-[38px]";
export const lead = "mt-3 max-w-[40ch] text-[15px] leading-relaxed text-ink/70 sm:text-[16px]";

// a busy button keeps its width-giving label and gains a spinner
export const Spin = () => <CircleNotch aria-hidden className="animate-spin motion-reduce:animate-none" />;

// a field's message, under it; the jobs page's save dialog uses it too
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-[13px] font-medium text-error-text transition duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
      <WarningCircle aria-hidden weight="fill" className="mt-[2px] size-3.5 shrink-0 text-error" />
      {children}
    </span>
  );
}

function Field({ label, hint, error, ...props }: { label: string; hint?: string; error?: ReactNode } & ComponentProps<"input">) {
  const id = useId();
  return (
    <label className="block">
      <span className="text-[14px] font-medium">{label}</span>
      <input required {...props} aria-invalid={!!error} aria-describedby={error || hint ? id : undefined} className={input} />
      {error ? (
        <FieldError id={id}>{error}</FieldError>
      ) : (
        hint && <span id={id} className="mt-2 block text-[13px] text-ink/70">{hint}</span>
      )}
    </label>
  );
}

// Our own messages in place of the browser's validation bubbles (the forms are noValidate). Each input
// carries its message in data-message, one per field for both empty and malformed. check() marks every
// invalid field on submit and focuses the first; typing in a field clears its error.
function useErrors() {
  const [errors, setErrors] = useState<Record<string, ReactNode>>({});
  const t = text[useLang()];
  const check = (form: HTMLFormElement) => {
    const found: Record<string, ReactNode> = {};
    let first: HTMLInputElement | undefined;
    for (const el of form.querySelectorAll("input")) {
      const mismatch = el.name === "confirm" && el.value !== (form.elements.namedItem("password") as HTMLInputElement).value;
      // disabled inputs (the folded confirm field) are skipped, as the browser would
      if (!el.willValidate || (el.validity.valid && !mismatch)) continue;
      found[el.name] = el.dataset.message ?? t.check;
      first ??= el;
    }
    setErrors(found);
    first?.focus();
    return !first;
  };
  const clear = (e: FormEvent<HTMLFormElement>) => {
    const { name } = e.target as HTMLInputElement;
    if (errors[name]) setErrors((o) => ({ ...o, [name]: "" }));
  };
  return { errors, setErrors, check, clear };
}

// A message about the whole form, not one field, so it isn't drawn under one: a callout over the fields,
// like the account-link notice
export function Notice({ className = "mt-6", children }: { className?: string; children: ReactNode }) {
  return (
    <p role="alert" className={`${className} flex items-start gap-2.5 rounded-xl bg-error/[0.06] px-4 py-3 text-[14px] leading-snug text-error-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-error)_22%,transparent)] transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0`}>
      <WarningCircle aria-hidden weight="fill" className="mt-px size-4 shrink-0 text-error" />
      <span>{children}</span>
    </p>
  );
}

// GitHub from Simple Icons (CC0); Google's four-colour G and LinkedIn's blue "in", as their sign-in branding asks
export function GitHub() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="size-5">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function Google() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function LinkedIn() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <path
        style={{ fill: brandInk("#0A66C2") }}
        d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
      />
    </svg>
  );
}

const provider = buttonClass({ variant: "secondary", size: "lg", className: "w-full gap-2.5" });

export const submit = buttonClass({ size: "lg", className: "w-full" });


// on the button of the way this browser last signed in. Beside it, not in it, so the button keeps its name
function LastUsed({ id, className = "" }: { id: string; className?: string }) {
  return (
    <span id={id} className={`pointer-events-none absolute -top-2 right-3 z-10 whitespace-nowrap rounded-full bg-surface px-2 py-1 text-[11px] font-medium leading-none text-accent-text shadow-card transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${className}`}>
      {text[useLang()].lastUsed}
    </span>
  );
}

// plain links: the API redirects to the provider and back, then sets the refresh cookie (docs/backend/api.md)
// `offer`: they come back by the page that offers a passkey. Only the browser knows if it should, so it's added on the click
// `row`: side by side at every width, so sign in fits the screen
function Providers({ redirectTo = "/home", offer, last, row }: { redirectTo?: string; offer?: boolean; last?: string | null; row?: boolean }) {
  const lang = useLang();
  const t = text[lang];
  return (
    <>
      {/* phones: the three side by side, named by the provider alone (the full label stays their accessible name) */}
      <div className={`grid grid-cols-3 gap-2 ${row ? "mt-5" : "mt-6 sm:mt-8 sm:grid-cols-1 sm:gap-2.5"}`}>
        {([
          ["github", <GitHub key="i" />, t.github, "GitHub"],
          ["google", <Google key="i" />, t.google, "Google"],
          ["linkedin", <LinkedIn key="i" />, t.linkedin, "LinkedIn"],
        ] as const).map(([p, icon, label, short]) => (
          <div key={p} className="relative">
            <a href={signInUrl(p, redirectTo, lang)} onClick={(e) => (leftFor(p), (e.currentTarget.href = signInUrl(p, offer ? afterSignIn(redirectTo) : redirectTo, lang, cameFrom())))} aria-label={label} aria-describedby={last === p ? "last-used" : undefined} className={`${provider} ${row ? "gap-1.5! px-2! text-[14px]!" : "max-sm:gap-1.5 max-sm:px-2 max-sm:text-[14px]"} max-[359px]:gap-1! max-[359px]:px-1! max-[359px]:text-[12px]!`}>
              {icon}
              {!row && <span className="max-sm:hidden">{label}</span>}
              <span className={row ? "" : "sm:hidden"}>{short}</span>
            </a>
            {last === p && <LastUsed id="last-used" className={row ? "-top-3! right-1/2! translate-x-1/2" : "max-sm:-top-3 max-sm:right-1/2 max-sm:translate-x-1/2"} />}
          </div>
        ))}
      </div>
      <div className={`mt-5 flex items-center gap-4 text-[13px] text-ink/70 ${row ? "" : "sm:mt-7"}`}>
        <span className="h-px flex-1 bg-ink/10" />
        {t.orEmail}
        <span className="h-px flex-1 bg-ink/10" />
      </div>
    </>
  );
}

// Fields from docs/backend/api.md: login and signup post to /auth/login and /auth/register.
// The email typed on either page, carried over when someone switches between login and signup. It lives in
// this module, so it survives the client-side move between the two pages and not a reload; it never goes in
// the URL. Only the browser writes it (in onChange), so the copy on the server stays empty. Both fields
// subscribe rather than copying once: Next keeps a visited page mounted, so a copy would go stale.
let sharedEmail = "";
const emailListeners = new Set<() => void>();
export const setSharedEmail = (e: string) => {
  sharedEmail = e;
  emailListeners.forEach((l) => l());
};
const subscribeEmail = (l: () => void) => {
  emailListeners.add(l);
  return () => emailListeners.delete(l);
};
export const useSharedEmail = () => useSyncExternalStore(subscribeEmail, () => sharedEmail, () => "");

// A signed-in visitor has no use for these forms: on to where they were going. Off while `skip`, when the
// page has something to say first (a failed or pending connection).
function useSignedInAway(to: string, skip = false) {
  const router = useRouter();
  useEffect(() => {
    if (skip) return;
    currentUser().then((user) => user && router.replace(to), () => {});
  }, [to, skip, router]);
}

const names: Record<Provider, string> = { github: "GitHub", google: "Google", linkedin: "LinkedIn" };

// What a failed OAuth sign-in tells the person, from the reason the API adds to ?error=oauth_failed
// (docs/backend/api.md). No reason: bad state, a provider error or a
// disabled account, which all get the generic line.
function oauthMessage(t: Text, reason?: string, p?: Provider) {
  const name = p && names[p];
  if (reason === "cancelled") return t.cancelled;
  if (reason === "expired") return t.expired;
  if (reason === "rate_limited") return t.limited;
  if (name && reason === "email_missing") return t.emailMissing(name);
  if (name && reason === "identity_taken") return t.identityTaken(name);
  if (name && reason === "email_mismatch") return t.emailMismatch(name);
  return t.oauthFailed;
}

// The API sends the browser back here with ?error=oauth_failed (and maybe a reason), or with
// ?error=account_link_required when the provider's email already has an account: then `linking` is that
// provider. Signing in to that account by email connects it and goes on to redirectTo; signed in already
// (or back from another provider), the page asks before connecting, since the session may be another account.
// A signed-in visitor otherwise goes straight on, and so does one back from an expired callback: LinkedIn
// can call back twice, and the first call signed them in. `idle` is the page's fallback before the query is
// read, which mustn't move anyone on.
export function LoginForm({ oauthFailed, reason, provider: failed, linking, redirectTo, idle, heading }: { heading: ReactNode; oauthFailed?: boolean; reason?: string; provider?: Provider; linking?: Provider; redirectTo: string; idle?: boolean }) {
  const { errors, setErrors, check, clear } = useErrors();
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [busy, setBusy] = useState(false);
  // a failed OAuth sign-in, over the providers; `error` is the email form's, over its fields
  const [notice, setNotice] = useState(oauthFailed ? oauthMessage(t, reason, failed) : "");
  const [error, setError] = useState("");
  const [session, setSession] = useState<User | null>(null);
  // two-step sign-in: the right password, held while the code from the email is typed. Dropped when the page goes
  const [password, setPassword] = useState("");
  useEffect(() => () => setPassword(""), []);
  const email = useSharedEmail();
  const last = useSyncExternalStore(() => () => {}, lastWay, () => null);
  const canPasskey = useSyncExternalStore(() => () => {}, passkeysWork, () => true);
  const back = linking && `${"/login"}?${new URLSearchParams({ error: "account_link_required", provider: linking, redirect_to: redirectTo })}`;

  useSignedInAway(redirectTo, idle || !!linking || (oauthFailed && reason !== "expired"));
  useEffect(() => {
    if (linking) currentUser().then(setSession, () => {});
  }, [linking]);

  const connect = async () => {
    setBusy(true);
    try {
      await link(linking!, redirectTo);
    } catch (e) {
      setError(failure(e, lang));
      setBusy(false);
    }
  };

  const goOn = async () => {
    if (linking) await link(linking, redirectTo);
    else router.push(afterSignIn(redirectTo));
  };

  const signIn = async (form: HTMLFormElement) => {
    const field = form.elements.namedItem("password") as HTMLInputElement;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await login(email, field.value);
      await goOn();
    } catch (e) {
      setBusy(false);
      if (needsCode(e)) return setPassword(field.value);
      const bad = badField(e, lang);
      if (bad) {
        setErrors({ [bad[0]]: bad[1] });
        (form.elements.namedItem(bad[0]) as HTMLInputElement | null)?.focus();
      } else if (e instanceof ApiError && e.status === 401) {
        // as Google and GitHub do: the wrong password goes, and the cursor waits for the next one
        setError(t.wrongPassword);
        field.value = "";
        field.focus();
      } else setError(failure(e, lang));
    }
  };

  const usePasskey = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await signInWithPasskey();
      if (linking) await link(linking, redirectTo);
      else router.push(redirectTo);
    } catch (e) {
      setBusy(false);
      setError(cancelled(e) ? t.passkeyCancelled : e instanceof ApiError && e.status === 401 ? t.passkeyUnknown : e instanceof DOMException ? t.passkeyFailed : failure(e, lang));
    }
  };

  if (password)
    return (
      <div className="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-x-6 starting:opacity-0">
        <CodeStep
          email={email}
          titleClass={title}
          leadClass={lead}
          verify={(code) => login(email, password, code)}
          send={() => login(email, password).then(goOn, (e) => { if (!needsCode(e)) throw e; })}
          onBack={() => setPassword("")}
          onVerified={() => void goOn().catch((e) => (setPassword(""), setError(failure(e, lang))))}
        />
      </div>
    );

  if (linking && session)
    return (
      <>
        {heading}
        <p role="status" className="mt-8 rounded-xl bg-accent/[0.06] px-4 py-3 text-[14px] leading-snug text-accent-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent)_20%,transparent)]">
          {t.signedInAs(session.email, names[linking])}
        </p>
        {error && <Notice className="mt-4">{error}</Notice>}
        <div className="mt-6 grid gap-3">
          <button type="button" disabled={busy} onClick={connect} className={submit}>
            {busy && <Spin />}
            {busy ? t.connecting : t.connect(names[linking])}
          </button>
          <button type="button" onClick={() => logout().then(() => setSession(null))} className={provider}>
            {t.another}
          </button>
        </div>
      </>
    );

  return (
    <>
      {heading}
      {notice && <Notice>{notice}</Notice>}
      {linking && (
        <p role="status" className="mt-8 rounded-xl bg-accent/[0.06] px-4 py-3 text-[14px] leading-snug text-accent-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent)_20%,transparent)]">
          {t.linkFirst(names[linking])}
        </p>
      )}
      <Providers redirectTo={back ?? redirectTo} offer={!back} last={last} row />
      {/* preventDefault keeps the browser from submitting by GET, which would put the password in the URL; method="post"
          covers a submit before React has loaded, when there's no handler yet */}
      <form
        method="post"
        noValidate
        onInput={clear}
        onSubmit={(e) => {
          e.preventDefault();
          if (check(e.currentTarget)) signIn(e.currentTarget);
        }}
        className="mt-4 grid grid-cols-1 gap-4"
      >
        {error && <Notice className="">{error}</Notice>}
        <Field label={t.email} name="email" type="email" autoComplete="email" placeholder={t.emailPlaceholder} data-message={t.emailMessage} error={errors.email} value={email} onChange={(e) => setSharedEmail(e.target.value)} />
        {/* the link sits on the label's row but after the field in the DOM, so Tab goes email, password, then here */}
        <div className="relative">
          <Field label={t.password} name="password" type="password" autoComplete="current-password" maxLength={128} data-message={t.passwordMessage} error={errors.password} />
          <Link href={"/forgot-password"} className="absolute -top-2.5 right-0 rounded-full py-2.5 text-[13px] font-medium text-accent-text transition hover:text-ink">
            {t.forgot}
          </Link>
        </div>
        <div className="relative mt-1">
          <button type="submit" disabled={busy} aria-describedby={last === "password" ? "last-used" : undefined} className={submit}>
            {busy && <Spin />}
            {busy ? t.signingIn : t.signIn}
          </button>
          {last === "password" && <LastUsed id="last-used" />}
        </div>
        {canPasskey && (
          <div className="relative -mt-1.5">
            <button type="button" disabled={busy} onClick={usePasskey} aria-describedby={last === "passkey" ? "last-used" : undefined} className={`${provider} max-[359px]:gap-1.5! max-[359px]:px-2! max-[359px]:text-[14px]!`}>
              <Fingerprint aria-hidden className="size-5!" />
              {t.passkey}
            </button>
            {last === "passkey" && <LastUsed id="last-used" />}
          </div>
        )}
      </form>
      <p className="mt-5 text-[14px] text-ink/70">
        {t.newHere}{" "}
        <Link href={redirectTo.startsWith("/connect?") ? `/signup?${new URLSearchParams({ redirect_to: redirectTo })}` : "/signup"} className="font-medium text-accent-text underline-offset-4 hover:underline">
          {t.create}
        </Link>
      </p>
      <Agree />
    </>
  );
}

// What an account agrees to; the API saves which version (LEGAL_VERSION). On login too: a provider's button there can create one.
function Agree() {
  const t = text[useLang()];
  return (
    <p className="mt-3 text-[12px] leading-normal text-ink/70">
      {t.agree[0]}
      <Link href={"/legal/terms"} className="underline underline-offset-2 hover:text-ink">
        {t.agree[1]}
      </Link>
      {t.agree[2]}
      <Link href={"/legal/privacy"} className="underline underline-offset-2 hover:text-ink">
        {t.agree[3]}
      </Link>
      {t.agree[4]}
    </p>
  );
}

type Values = { username: string; password: string; confirm: string; name: string };

// Signup starts like login. Continuing with email and username folds GitHub and Google away and turns
// the form into three steps under a progress bar: email + username, then password, then name. Only the
// current step is mounted, so the browser checks just its fields; values live in state between steps.
export function SignupForm() {
  const lang = useLang();
  const t = text[lang];
  const steps = t.steps;
  const [email, setEmail] = useState(false);
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const [v, setV] = useState<Values>({ username: "", password: "", confirm: "", name: "" });
  const { errors, setErrors, check, clear } = useErrors();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  // "Use this template" on /templates: onboarding opens with it picked, after email or GitHub/Google alike
  // (undefined until the browser says which). Someone with an account goes back to the template, to use it there
  const picked = useSyncExternalStore(() => () => {}, () => new URLSearchParams(location.search).get("template"), () => undefined);
  const chosen = !!templateOf(picked);
  // sent by an AI app: back to its request, not to onboarding, or the app never gets connected
  const request = useSyncExternalStore(() => () => {}, connecting, () => undefined);
  const home = request ?? (chosen ? `/templates/${picked}` : "/home");
  const signIn = home === "/home" ? "/login" : `/login?${new URLSearchParams({ redirect_to: home })}`;
  useEffect(() => {
    if (chosen) saveOnboarding({ template: picked! });
  }, [chosen, picked]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reveal = () => {
    timer.current ??= setTimeout(() => setConfirm(true), 2000);
  };
  const address = useSharedEmail();
  useSignedInAway(home, picked === undefined);
  const bind = (k: keyof Values) => ({
    name: k,
    value: v[k],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setV((o) => ({ ...o, [k]: e.target.value })),
  });
  const go = (n: number) => {
    setBack(n < step);
    setStep(n);
  };
  // The last step creates the account. A taken email is most likely the person's own account: the password
  // they just typed is tried on it, and if it fits they're signed in. Otherwise (or for a taken username, or a
  // field the API refused) they go back to that field's step with it marked; anything else stays on this step
  // with a message over the fields.
  const create = async () => {
    setBusy(true);
    setError("");
    try {
      await register({ email: address, password: v.password, username: v.username, name: v.name, language: lang });
      router.push(request ?? "/onboarding");
    } catch (e) {
      const detail = e instanceof ApiError && e.status === 409 && e.detail;
      if (detail === "email_taken" && (await login(address, v.password).then(() => true, () => false))) return router.push(home);
      setBusy(false);
      if (detail === "email_taken" || detail === "username_taken") {
        go(0);
        setErrors(
          detail === "email_taken"
            ? {
                email: (
                  <>
                    {t.emailTaken}{" "}
                    <Link href={signIn} className="underline underline-offset-2">
                      {t.signInInstead}
                    </Link>
                  </>
                ),
              }
            : { username: t.usernameTaken },
        );
      } else {
        const bad = badField(e, lang);
        if (!bad) return setError(failure(e, lang));
        go(bad[0] === "password" ? 1 : bad[0] === "name" ? 2 : 0);
        setErrors({ [bad[0]]: bad[1] });
      }
    }
  };
  // each step slides in from the side it's coming from
  const enter = `grid gap-5 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:opacity-0 ${back ? "starting:-translate-x-6" : "starting:translate-x-6"}`;

  return (
    <>
      <h1 className={title}>{t.createTitle}</h1>
      <p className={lead}>{t.createLead}</p>

      {/* the steps' progress unfolds where the providers fold away, so the title never moves */}
      <div
        aria-hidden={!email}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${email ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex gap-1.5 pt-8">
            {steps.map((s, i) => (
              <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className={`block h-full origin-left rounded-full bg-accent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${i <= step ? "scale-x-100" : "scale-x-0"}`} />
              </span>
            ))}
          </div>
          <p className="mt-2.5 text-[13px] text-ink/70">{t.step(step + 1, steps.length, steps[step])}</p>
        </div>
      </div>

      {/* grid rows 1fr to 0fr folds the providers away to nothing once the email route starts */}
      <div
        inert={email}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${email ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
      >
        <div className="-mx-1 min-h-0 overflow-hidden px-1">
          {/* someone who already has an account and signs in here lands on onboarding, which sends them on to their resumes */}
          <Providers redirectTo={request ?? "/onboarding"} />
        </div>
      </div>

      <form
        method="post"
        noValidate
        onInput={clear}
        onSubmit={(e) => {
          e.preventDefault();
          if (!check(e.currentTarget)) return;
          setEmail(true);
          if (step < steps.length - 1) go(step + 1);
          else create();
        }}
        className="mt-7 grid gap-5"
      >
        {error && <Notice className="">{error}</Notice>}
        {step === 0 && (
          <div key="account" className={enter}>
            <Field
              label={t.email}
              name="email"
              type="email"
              autoComplete="email"
              placeholder={t.emailPlaceholder}
              data-message={t.emailMessage}
              error={errors.email}
              value={address}
              onChange={(e) => setSharedEmail(e.target.value)}
            />
            <Field
              label={t.username}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              pattern="[a-z0-9_\-]{3,30}"
              placeholder="lucasmendes"
              hint={t.usernameHint}
              data-message={t.usernameMessage}
              error={errors.username}
              {...bind("username")}
            />
          </div>
        )}
        {step === 1 && (
          <div key="password" className={enter}>
            {/* one block, not two grid items: the grid gap would leave space under the folded field */}
            <div>
              <Field label={t.password} type="password" autoComplete="new-password" minLength={8} maxLength={128} hint={t.newPasswordHint} data-message={t.newPasswordMessage} error={errors.password} autoFocus onFocus={reveal} {...bind("password")} />
              {/* unfolds 2s after the password field is first focused or typed in, then stays. Rows 0fr to 1fr
                  ease the buttons down; the 1-unit padding, cancelled by negative margins, keeps the focus ring
                  and the shake from being clipped */}
              <div
                inert={!confirm}
                className={`-mx-1 grid transition-[grid-template-rows,opacity] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${confirm ? "-mb-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="px-1 pt-5 pb-1">
                    <Field label={t.confirm} type="password" autoComplete="new-password" maxLength={128} disabled={!confirm} data-message={t.mismatch} error={errors.confirm} {...bind("confirm")} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {step === 2 && (
          <div key="name" className={enter}>
            <Field label={t.callYou} autoComplete="name" maxLength={100} placeholder="Lucas" data-message={t.callYouMessage} error={errors.name} autoFocus {...bind("name")} />
          </div>
        )}
        <div className="mt-2 flex gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className={buttonClass({ variant: "secondary", size: "lg" })}>
              {t.back}
            </button>
          )}
          <button type="submit" disabled={busy} className={`${submit} flex-1`}>
            {busy && <Spin />}
            {step < steps.length - 1 ? t.next : busy ? t.creating : t.createAccount}
          </button>
        </div>
      </form>
      <p className="mt-8 text-[14px] text-ink/70">
        {t.haveOne}{" "}
        <Link href={signIn} className="font-medium text-accent-text underline-offset-4 hover:underline">
          {t.signIn}
        </Link>
      </p>

      <Agree />
    </>
  );
}

// The link's token. Kept once read, since the effect below wipes the fragment and a re-render must still see
// it; a new one replaces it on hashchange (the link pasted into a tab already on this page doesn't reload it).
let linkToken = "";
const readLinkToken = () => (linkToken = new URLSearchParams(location.hash.slice(1)).get("token") ?? linkToken);
const subscribeHash = (l: () => void) => {
  addEventListener("hashchange", l);
  return () => removeEventListener("hashchange", l);
};

// From the email's link, /reset-password#token=...: the token is read from the fragment once, then wiped from
// the address bar so it isn't left in history or a shared screenshot. Saving signs every other session out and
// this one in.
export function ResetForm() {
  const { errors, check, clear } = useErrors();
  const lang = useLang();
  const t = text[lang];
  const router = useRouter();
  // null on the server and before hydration, when there's nothing to say yet
  const token = useSyncExternalStore(subscribeHash, readLinkToken, () => null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReactNode>("");
  const [v, setV] = useState({ password: "", confirm: "" });

  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname);
  }, [token]);

  const again = (
    <Link href={"/forgot-password"} className="underline underline-offset-2">
      {t.askNew}
    </Link>
  );

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await resetPassword(token!, v.password);
      router.replace("/home");
    } catch (e) {
      setBusy(false);
      setError(
        e instanceof ApiError && e.status === 400 ? <>{t.linkExpired} {again}</> : e instanceof ApiError && e.detail === "too_many_password_changes" ? t.tooManyChanges : (badField(e, lang)?.[1] ?? failure(e, lang)),
      );
    }
  };

  if (token === null) return null;
  if (!token) return <Notice>{t.noCode} {again}</Notice>;

  return (
    <form
      method="post"
      noValidate
      onInput={clear}
      onSubmit={(e) => {
        e.preventDefault();
        if (check(e.currentTarget)) save();
      }}
      className="mt-8 grid gap-5"
    >
      {error && <Notice className="">{error}</Notice>}
      <Field label={t.newPassword} name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint={t.newPasswordHint} data-message={t.newPasswordMessage} error={errors.password} autoFocus value={v.password} onChange={(e) => setV((o) => ({ ...o, password: e.target.value }))} />
      <Field label={t.confirm} name="confirm" type="password" autoComplete="new-password" maxLength={128} data-message={t.mismatch} error={errors.confirm} value={v.confirm} onChange={(e) => setV((o) => ({ ...o, confirm: e.target.value }))} />
      <button type="submit" disabled={busy} className={`${submit} mt-2`}>
        {busy && <Spin />}
        {busy ? t.saving : t.saveSignIn}
      </button>
    </form>
  );
}

type LinkWords = { missing: string; busy: string; bad: string; done: string; next: string };

// What an email's link does: `act` runs as soon as the page has the token, then the page says how it went and where to go
function FromLink({ act, refused, words, href }: { act: (token: string) => Promise<void>; refused: number; words: LinkWords; href: string }) {
  const lang = useLang();
  const token = useSyncExternalStore(subscribeHash, readLinkToken, () => null);
  const [state, setState] = useState<"busy" | "done" | "bad" | ReactNode>("busy");

  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname);
    if (!token) return;
    let live = true;
    act(token).then(
      () => live && setState("done"),
      (e) => live && setState(e instanceof ApiError && e.status === refused ? "bad" : failure(e, lang)),
    );
    return () => {
      live = false;
    };
  }, [token, lang, act, refused]);

  if (token === null) return null;
  if (!token) return <Notice>{words.missing}</Notice>;
  if (state === "busy") return <p role="status" className="mt-6 flex items-center gap-2 text-[15px] text-ink/70 [&_svg]:size-4"><Spin />{words.busy}</p>;
  if (state === "bad") return <Notice>{words.bad}</Notice>;
  if (state !== "done") return <Notice>{state}</Notice>;
  return (
    <div className="mt-6 grid gap-6 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0">
      <p className="flex items-start gap-2 text-[15px] text-success-text"><CheckCircle aria-hidden weight="fill" className="mt-px size-5 shrink-0 text-success" />{words.done}</p>
      <Link href={href} className={submit}>
        {words.next}
      </Link>
    </div>
  );
}

// The link from the sign-up email confirms it. Signed in in this browser, the home's banner goes too.
const confirmEmail = (token: string) =>
  verifyEmail(token).then(() => {
    const me = loadedMe();
    if (me) setMe({ ...me, email_verified: true });
  });
export function VerifyForm() {
  const t = text[useLang()];
  return <FromLink act={confirmEmail} refused={400} href="/resumes" words={{ missing: t.noCodeVerify, busy: t.confirming, bad: t.verifyExpired, done: t.confirmed, next: t.toResumes }} />;
}

// The link in a reminder email turns them off, signed in or not
const stopReminders = (token: string) =>
  unsubscribe(token).then(() => {
    const me = loadedMe();
    if (me) setMe({ ...me, preferences: { ...me.preferences, reminder_emails: false } });
  });
export function UnsubscribeForm() {
  const t = text[useLang()];
  return <FromLink act={stopReminders} refused={404} href="/settings/account" words={{ missing: t.noCodeVerify, busy: t.stopping, bad: t.stopFailed, done: t.stopped, next: t.toSettings }} />;
}
