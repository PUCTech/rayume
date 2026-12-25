"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { WarningCircle } from "@/components/icons";
import { ApiError } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { failure } from "./messages";

const text = copy({
  en: {
    codeTitle: "Check your email",
    codeLead: "We sent a 6-digit code to",
    code: "6-digit code",
    checking: "Checking…",
    wrongCode: "That code is wrong or expired.",
    lockedCode: "Too many wrong codes. Try again in 15 minutes.",
    resend: "Send a new code",
    resendIn: (s: number) => `New code in ${s}s`,
    resent: "A new code is on its way.",
    otherEmail: "Use another email",
  },
  "pt-BR": {
    codeTitle: "Olhe seu email",
    codeLead: "Mandamos um código de 6 dígitos para",
    code: "Código de 6 dígitos",
    checking: "Conferindo…",
    wrongCode: "Esse código está errado ou expirou.",
    lockedCode: "Códigos errados demais. Tente de novo em 15 minutos.",
    resend: "Enviar outro código",
    resendIn: (s: number) => `Outro código em ${s}s`,
    resent: "Outro código está a caminho.",
    otherEmail: "Usar outro email",
  },
});

const RESEND_AFTER = 30; // seconds before another code can be asked for

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-error/[0.06] px-4 py-3 text-[14px] leading-snug text-error-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-error)_22%,transparent)] transition duration-300 motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
      <WarningCircle aria-hidden weight="fill" className="mt-px size-4 shrink-0 text-error" />
      <span>{children}</span>
    </p>
  );
}

const quiet = "font-medium text-accent-text tabular-nums underline-offset-4 transition hover:underline disabled:pointer-events-none disabled:text-ink/70 pointer-coarse:min-h-11";

// Six boxes over one real input (numeric, one-time-code, so phones offer the code from the email): typing or
// pasting fills them, and the sixth digit checks it at once.
// `verify` trades the code for what comes next, `send` emails another one; without onBack the email can't be changed.
export function CodeStep<T>({ email, titleClass, leadClass, verify, send, onBack, onVerified }: { email: string; titleClass: string; leadClass: string; verify: (code: string) => Promise<T>; send: () => Promise<unknown>; onBack?: () => void; onVerified: (result: T) => void }) {
  const lang = useLang();
  const t = text[lang];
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
      const result = await verify(full);
      setState("ok");
      // a beat on the green boxes before the next step slides in
      setTimeout(() => onVerified(result), 550);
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
    send().then(
      () => setResent(true),
      (e) => setError(failure(e, lang)),
    );
  };
  return (
    <div className="grid gap-6">
      <div>
        <h1 className={titleClass}>{t.codeTitle}</h1>
        <p className={leadClass}>
          {t.codeLead}
          {/* on its own line: an address never breaks at its hyphens */}
          <span className="block truncate font-medium text-ink">{email}</span>
        </p>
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
        <div aria-hidden className="grid grid-cols-[repeat(3,minmax(0,1fr))_10px_repeat(3,minmax(0,1fr))] items-center gap-2">
          {Array.from({ length: 6 }, (_, i) => {
            const digit = code[i];
            const current = focused && !state && i === Math.min(code.length, 5);
            const tone =
              state === "ok"
                ? "bg-success/[0.08] text-success-text shadow-[0_0_0_2px_var(--color-success)]"
                : state === "bad"
                  ? "bg-surface shadow-[0_0_0_2px_var(--color-error)]"
                  : current
                    ? "bg-surface shadow-[0_0_0_2px_var(--color-accent-text),0_0_0_6px_color-mix(in_oklab,var(--color-accent)_12%,transparent)]"
                    : digit
                      ? "bg-surface shadow-card"
                      : "bg-surface/60 shadow-card";
            return [
              i === 3 && <span key="dash" className="mx-auto h-px w-2.5 bg-ink/30" />,
              <div
                key={i}
                style={{ transitionDelay: state === "ok" ? `${i * 45}ms` : undefined }}
                className={`grid h-14 place-items-center rounded-xl font-heading text-[28px] tabular-nums transition duration-200 motion-reduce:transition-none sm:h-16 ${tone} ${state === "checking" ? "animate-pulse motion-reduce:animate-none" : ""}`}
              >
                {digit && (
                  <span key={digit + i} className="transition duration-200 ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0">
                    {digit}
                  </span>
                )}
                {current && !digit && <span className="h-6 w-px animate-pulse bg-accent-text motion-reduce:animate-none" />}
              </div>,
            ];
          })}
        </div>
      </div>
      <p role="status" className="-mt-2 min-h-5 text-[14px] text-ink/70">
        {state === "checking" ? t.checking : resent && !error ? t.resent : ""}
      </p>
      <div className="-mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[14px]">
        <button type="button" onClick={resend} disabled={wait > 0} className={quiet}>
          {wait > 0 ? t.resendIn(wait) : t.resend}
        </button>
        {onBack && (
          <button type="button" onClick={onBack} className={quiet}>
            {t.otherEmail}
          </button>
        )}
      </div>
    </div>
  );
}
