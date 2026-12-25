"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Fingerprint } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonClass } from "@/components/site";
import { currentUser, restoredKey, type User } from "@/lib/auth";
import { addPasskey, alreadyHere, cancelled, dontAsk, listPasskeys, passkeysWork, wants } from "@/lib/passkeys";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { LoadingLabel } from "../../loading-label";
import { Notice, Spin, lead, submit, title } from "../form";
import { failure } from "../messages";

const text = copy({
  en: {
    title: "Skip the password next time",
    lead: "With a passkey, your fingerprint, face or screen lock signs you in. There's nothing to remember, and nothing a fake site can steal.",
    create: "Create a passkey",
    creating: "Follow your device…",
    later: "Not now",
    private: "Your fingerprint and face never leave your device.",
    done: "Your passkey is ready",
    doneLead: "Next time, choose “Sign in with a passkey”.",
    cancelled: "No passkey was created. Try again, or do it later in Settings.",
    old: "You signed in a while ago. You can add one in Settings, Account and data.",
    failed: "This device couldn't create a passkey. You can try from another one in Settings.",
  },
  "pt-BR": {
    title: "Entre sem senha da próxima vez",
    lead: "Com uma chave de acesso (passkey), sua digital, seu rosto ou o bloqueio de tela abre sua conta. Nada para lembrar, e nada que um site falso possa roubar.",
    create: "Criar chave de acesso",
    creating: "Siga no seu dispositivo…",
    later: "Agora não",
    private: "Sua digital e seu rosto nunca saem do seu dispositivo.",
    done: "Sua chave está pronta",
    doneLead: "Da próxima vez, escolha “Entrar com chave de acesso”.",
    cancelled: "Nenhuma chave foi criada. Tente de novo, ou crie depois nas Configurações.",
    old: "Faz um tempo que você entrou. Dá para adicionar uma em Configurações, Conta e dados.",
    failed: "Este dispositivo não conseguiu criar uma chave. Tente em outro, nas Configurações.",
  },
});

export function Bones() {
  return (
    <div role="status" aria-busy="true">
      <LoadingLabel />
      <div aria-hidden>
        <Skeleton className="h-10 w-4/5 rounded-full" />
        <Skeleton className="mt-4 h-4 w-full rounded-full" />
        <Skeleton className="mt-2 h-4 w-3/4 rounded-full" />
        <Skeleton className="mt-8 h-[74px] rounded-2xl" />
        <Skeleton className="mt-8 h-12 rounded-full" />
        <Skeleton className="mt-3 h-12 rounded-full" />
      </div>
    </div>
  );
}

// Between signing in and the page they wanted: a passkey, for an account without one on a device that can keep it.
// Anyone else goes straight on, and so does everybody if the check itself fails.
export function Offer({ to, restored }: { to: string; restored: boolean }) {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [me, setMe] = useState<User | null>(null);
  const [state, setState] = useState<"" | "busy" | "done">("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (restored) sessionStorage.setItem(restoredKey, "1"); // a provider's sign-in says it in the URL (restored.tsx)
    let gone = false;
    const check = async () => {
      const user = await currentUser();
      // a new account has onboarding ahead of it, and is asked the next time it signs in
      if (!user?.onboarded || !passkeysWork() || !(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) return null;
      if (!(await listPasskeys()).length) return user;
      dontAsk();
      return null;
    };
    check().catch(() => null).then((user) => {
      if (gone) return;
      if (user) setMe(user);
      else router.replace(to);
    });
    return () => void (gone = true);
  }, [router, to, restored]);

  useEffect(() => {
    if (state !== "done") return;
    const id = setTimeout(() => router.replace(to), 1800);
    return () => clearTimeout(id);
  }, [state, router, to]);

  const create = () => {
    setState("busy");
    setError("");
    addPasskey().then(
      () => (dontAsk(), setState("done")),
      (e) => {
        setState("");
        setError(cancelled(e) ? t.cancelled : wants(e, "password_needed") || wants(e, "sign_in_again") ? t.old : alreadyHere(e) || e instanceof DOMException ? t.failed : failure(e, lang));
      },
    );
  };

  if (!me) return <Bones />;
  const done = state === "done";
  return (
    <div className="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-x-6 starting:opacity-0">
      <div role="status">
        <h1 className={title}>{done ? t.done : t.title}</h1>
        <p className={lead}>{done ? t.doneLead : t.lead}</p>
      </div>
      {error && <Notice>{error}</Notice>}
      {/* the account the passkey opens, as the device will list it */}
      <div className={`mt-7 flex items-center gap-3.5 rounded-2xl px-4 py-4 transition-shadow duration-500 motion-reduce:transition-none ${done ? "shadow-[0_0_0_2px_var(--color-success)]" : "shadow-card"}`}>
        <span className="relative grid size-11 shrink-0 place-items-center">
          {state === "busy" && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/20 motion-reduce:animate-none" />}
          <span className={`relative grid size-11 place-items-center rounded-full transition-colors duration-500 motion-reduce:transition-none ${done ? "bg-success/[0.1] text-success-text" : "bg-accent/[0.08] text-accent-text"}`}>
            {done ? (
              <CheckCircle aria-hidden weight="fill" className="size-6 transition duration-300 ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0" />
            ) : (
              <Fingerprint aria-hidden className="size-6" />
            )}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{me.name}</span>
          <span className="block truncate text-[13px] text-ink/70">{me.email}</span>
        </span>
      </div>
      <p className="mt-3 text-[13px] text-ink/70">{t.private}</p>
      <div inert={done} className={`mt-7 grid gap-3 transition-opacity duration-300 motion-reduce:transition-none ${done ? "opacity-0" : ""}`}>
        <button type="button" disabled={!!state} onClick={create} className={submit}>
          {state === "busy" && <Spin />}
          {state === "busy" ? t.creating : t.create}
        </button>
        <button type="button" disabled={!!state} onClick={() => (dontAsk(), router.replace(to))} className={buttonClass({ variant: "ghost", size: "lg", className: "w-full" })}>
          {t.later}
        </button>
      </div>
    </div>
  );
}
