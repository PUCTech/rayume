"use client";

import { useEffect, useState, type FormEvent } from "react";
import { say } from "@/lib/api";
import { Fingerprint } from "@/components/icons";
import { addPasskey, alreadyHere, cancelled, listPasskeys, passkeysWork, removePasskey, wants, type Passkey } from "@/lib/passkeys";
import { copy, intl, type Lang } from "@/lib/i18n";
import { input } from "../../(auth)/form";
import { useLang } from "../../lang";
import { toast } from "../../toast";
import { group } from "../frame";
import { Failed } from "./pages";

const text = copy({
  en: {
    title: "Passkeys",
    hint: "Sign in with your fingerprint, face or screen lock. A fake site can't steal one, so it's the safest way in.",
    add: "Add a passkey",
    adding: "Follow your device…",
    on_: (browser: string, os: string) => `${browser} on ${os}`,
    unknown: "Passkey",
    added: (day: string) => `Added ${day}`,
    used: (day: string) => `last used ${day}`,
    remove: "Remove",
    removeOne: (name: string) => `Remove the passkey from ${name}`,
    isAdded: "Passkey added",
    isRemoved: "Passkey removed. You can delete it from your device too.",
    password: "Enter your password to add one",
    cancel: "Cancel",
    wrong: "That's not your password.",
    again: "Sign out and back in first, then add it within 15 minutes. That way nobody else using this browser can.",
    already: "This device already has a passkey for your account.",
    failed: "This device couldn't create a passkey.",
    noList: "Couldn't load your passkeys. Reload to try again.",
  },
  "pt-BR": {
    title: "Chaves de acesso (passkeys)",
    hint: "Entre com sua digital, seu rosto ou o bloqueio de tela. Um site falso não consegue roubar, então é o jeito mais seguro de entrar.",
    add: "Adicionar chave",
    adding: "Siga no seu dispositivo…",
    on_: (browser: string, os: string) => `${browser} no ${os}`,
    unknown: "Chave de acesso",
    added: (day: string) => `Adicionada em ${day}`,
    used: (day: string) => `último uso em ${day}`,
    remove: "Remover",
    removeOne: (name: string) => `Remover a chave de ${name}`,
    isAdded: "Chave de acesso adicionada",
    isRemoved: "Chave removida. Você pode apagar do seu dispositivo também.",
    password: "Digite sua senha para adicionar",
    cancel: "Cancelar",
    wrong: "Essa não é sua senha.",
    again: "Saia da conta, entre de novo e adicione em até 15 minutos. Assim ninguém mais que use este navegador consegue.",
    already: "Este dispositivo já tem uma chave para sua conta.",
    failed: "Este dispositivo não conseguiu criar uma chave.",
    noList: "Não deu para carregar suas chaves. Recarregue para tentar de novo.",
  },
});

const day = (iso: string, lang: Lang) => new Date(iso).toLocaleDateString(intl[lang], { day: "numeric", month: "short", year: "numeric" });

export function Passkeys({ button }: { button: string }) {
  const lang = useLang();
  const t = text[lang];
  const [list, setList] = useState<Passkey[] | null | "failed">(null);
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    listPasskeys().then(setList, () => setList("failed"));
  }, []);
  const nameOf = (p: Passkey) => (p.browser && p.os ? t.on_(p.browser, p.os) : (p.browser ?? p.os ?? t.unknown));
  const ask = (open: boolean) => (setAsking(open), setPassword(""), setFailed(""));

  const add = (e?: FormEvent) => {
    e?.preventDefault();
    setBusy("add");
    setFailed("");
    addPasskey(password || undefined)
      .then((made) => (setList((l) => [made, ...(Array.isArray(l) ? l : [])]), ask(false), toast(t.isAdded)))
      .catch((err) => {
        if (wants(err, "password_needed")) return ask(true);
        if (!cancelled(err)) setFailed(wants(err, "wrong_password") ? t.wrong : wants(err, "sign_in_again") ? t.again : alreadyHere(err) ? t.already : err instanceof DOMException ? t.failed : say(err));
      })
      .finally(() => setBusy(""));
  };
  const remove = (p: Passkey) => {
    setBusy(p.id);
    removePasskey(p.id)
      .then(() => (setList((l) => (Array.isArray(l) ? l.filter((k) => k.id !== p.id) : l)), toast(t.isRemoved)), (err) => toast(say(err), { tone: "error" }))
      .finally(() => setBusy(""));
  };

  return (
    <section aria-labelledby="passkeys-h" aria-busy={list === null} className={group}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
          <Fingerprint aria-hidden className="mt-0.5 size-5 shrink-0 text-ink/70" />
          <div className="min-w-0">
            <h2 id="passkeys-h" className="text-[15px] font-medium">{t.title}</h2>
            <p className="mt-0.5 text-[13px] leading-snug text-ink/70">{t.hint}</p>
          </div>
        </div>
        {!asking && passkeysWork() && (
          <button type="button" disabled={!!busy} onClick={() => add()} className={button}>
            {busy === "add" ? t.adding : t.add}
          </button>
        )}
      </div>
      {(asking || failed) && (
        <form onSubmit={add} className="grid gap-3 px-4 py-3.5 transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
          {asking && (
            <label className="block text-sm font-medium">
              {t.password}
              <input type="password" autoFocus required maxLength={128} autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setFailed(""))} aria-invalid={!!failed} className={`${input} font-normal`} />
            </label>
          )}
          <Failed message={failed} />
          {asking && (
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => ask(false)} className={button}>
                {t.cancel}
              </button>
              <button type="submit" disabled={!!busy || !password} className={button}>
                {busy === "add" ? t.adding : t.add}
              </button>
            </div>
          )}
        </form>
      )}
      {list === null && (
        <div className="grid gap-2 px-4 py-3.5">
          <span className="h-3.5 w-36 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
          <span className="h-3 w-48 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
        </div>
      )}
      {list === "failed" && <p className="px-4 py-3.5 text-[14px] text-ink/70">{t.noList}</p>}
      {Array.isArray(list) &&
        list.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium">{nameOf(p)}</p>
              <p className="text-[13px] text-ink/70">{[t.added(day(p.created_at, lang)), p.last_used_at && t.used(day(p.last_used_at, lang))].filter(Boolean).join(", ")}</p>
            </div>
            <button type="button" disabled={!!busy} aria-label={t.removeOne(nameOf(p))} onClick={() => remove(p)} className={button}>
              {t.remove}
            </button>
          </div>
        ))}
    </section>
  );
}
