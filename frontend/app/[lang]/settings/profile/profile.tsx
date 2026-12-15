"use client";

import { useRef, useState, type FormEvent } from "react";
import { ApiError, api, say } from "@/lib/api";
import { showIn, uploadPicture, type User } from "@/lib/auth";
import { copy, setLocaleCookie, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import { Camera, WarningCircle, CheckCircle } from "@/components/icons";
import { UserPhoto } from "../../user-photo";
import { toast } from "../../toast";
import { FieldError, input } from "../../(auth)/form";
import { PageHeader, primary } from "../../resumes/shared";
import { ProfileSkeleton } from "../../skeletons";
import { setMe, updateMe, useMe } from "../../resumes/store";

// the form's fields, as text: null comes in as ""
type Me = { name: string; username: string; email: string; profession: string; phone: string; address: string; language: "en" | "pt-BR" };
const asForm = (u: User): Me => ({ name: u.name, username: u.username, email: u.email, profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "", language: u.language });
// the backend's RESERVED_USERNAMES (schemas.py)
const reserved = new Set(["admin", "api", "login", "settings"]);
// PATCH /me's limits (docs/backend/endpoints/users.md)
const limits = { name: 100, profession: 100, phone: 30, address: 200 } as const;

const heading = "text-sm font-medium text-ink/60";

const text = copy({
  en: {
    title: "Personal information",
    addName: "Add your name.",
    usernameRule: "3 to 30 lowercase letters, numbers, - or _.",
    taken: "That one's taken. Try another.",
    tooLong: (n: number) => `Keep it under ${n} characters.`,
    you: "You",
    name: "Name",
    username: "Username",
    usernameHint: "Lowercase letters, numbers, - or _.",
    profession: "What you do",
    professionHint: "Like Backend Developer or CS student",
    contact: "Contact and preferences",
    email: "Email",
    emailHint: "Changing your email isn't possible yet.",
    phone: "Phone",
    city: "City",
    cityHint: "Like São Paulo, Brazil. Recruiters want the city, not the street.",
    language: "Language",
    languageHint: "The language Rayume speaks to you in. Your resumes keep their own.",
    saving: "Saving…",
    save: "Save changes",
    saved: "Saved. Resumes you've already made keep their old details.",
    tooBig: "That photo is over 2 MB. Pick a smaller one.",
    updated: "Photo updated",
    notPhoto: "That file isn't a JPEG, PNG or WebP photo.",
    removed: "Photo removed",
    photo: "Your photo",
    uploading: "Uploading…",
    change: "Change photo",
    upload: "Upload a photo",
    removing: "Removing…",
    remove: "Remove",
    photoHint: "JPEG, PNG or WebP, up to 2 MB. It shows in the app only, never on your resumes.",
  },
  "pt-BR": {
    title: "Dados pessoais",
    addName: "Coloque seu nome.",
    usernameRule: "De 3 a 30 letras minúsculas, números, - ou _.",
    taken: "Esse já existe. Tente outro.",
    tooLong: (n: number) => `Use menos de ${n} caracteres.`,
    you: "Você",
    name: "Nome",
    username: "Nome de usuário",
    usernameHint: "Letras minúsculas, números, - ou _.",
    profession: "O que você faz",
    professionHint: "Como Backend Engineer ou estudante de Computação",
    contact: "Contato e preferências",
    email: "Email",
    emailHint: "Ainda não dá para mudar o email.",
    phone: "Telefone",
    city: "Cidade",
    cityHint: "Como São Paulo, Brasil. Recrutadores querem a cidade, não a rua.",
    language: "Idioma",
    languageHint: "O idioma em que o Rayume fala com você. Seus currículos mantêm o deles.",
    saving: "Salvando…",
    save: "Salvar alterações",
    saved: "Salvo. Os currículos que você já fez mantêm os dados antigos.",
    tooBig: "Essa foto tem mais de 2 MB. Escolha uma menor.",
    updated: "Foto atualizada",
    notPhoto: "Esse arquivo não é uma foto JPEG, PNG ou WebP.",
    removed: "Foto removida",
    photo: "Sua foto",
    uploading: "Enviando…",
    change: "Trocar foto",
    upload: "Enviar uma foto",
    removing: "Removendo…",
    remove: "Remover",
    photoHint: "JPEG, PNG ou WebP, até 2 MB. Ela aparece só no app, nunca nos seus currículos.",
  },
});
type Text = (typeof text)["en"];

const check = (v: Me, t: Text): Partial<Record<keyof Me, string>> => {
  const e: Partial<Record<keyof Me, string>> = {};
  if (!v.name.trim()) e.name = t.addName;
  if (!/^[a-z0-9_-]{3,30}$/.test(v.username)) e.username = t.usernameRule;
  else if (reserved.has(v.username)) e.username = t.taken;
  for (const k of ["name", "profession", "phone", "address"] as const) if (v[k].length > limits[k]) e[k] = t.tooLong(limits[k]);
  return e;
};

// Personal information (/settings/profile): who you are on Rayume, the fields PATCH /me takes. Changing them
// leaves the resumes you've made as they are; new ones start from your experience (/settings/experience).
// The email shows but doesn't change here: the API has no way to verify a new one yet. Saved with PATCH /me.
export function Profile() {
  const me = useMe();
  const t = text[useLang()];
  return (
    <div className="text-ink">
      <PageHeader title={t.title} className="max-w-5xl" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
        {me ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
            <Photo me={me} />
            <Form me={asForm(me)} />
          </div>
        ) : (
          <ProfileSkeleton />
        )}
      </main>
    </div>
  );
}

function Form({ me }: { me: Me }) {
  const lang = useLang();
  const t = text[lang];
  const [v, setV] = useState(me);
  const [errors, setErrors] = useState<ReturnType<typeof check>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const set = (k: keyof Me, value: string) => {
    setV({ ...v, [k]: k === "username" ? value.toLowerCase() : value });
    setErrors({ ...errors, [k]: undefined });
    setSaved(false);
    setFailed("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = check(v, t);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`me-${first}`)?.focus();
    // empty texts clear their field; the email isn't the API's to change here
    const orNull = (s: string) => s.trim() || null;
    setBusy(true);
    updateMe({ name: v.name.trim(), username: v.username, profession: orNull(v.profession), phone: orNull(v.phone), address: orNull(v.address), language: v.language })
      .then(() => {
        setSaved(true);
        // a new language is the whole app's: the cookie follows the account, and the page shows in it (lib/auth.ts)
        if (v.language !== lang) {
          setLocaleCookie(v.language);
          showIn(v.language);
        }
      })
      .catch((e) => {
        if (e instanceof ApiError && e.detail === "username_taken") {
          setErrors({ username: t.taken });
          document.getElementById("me-username")?.focus();
        } else setFailed(say(e));
      })
      .finally(() => setBusy(false));
  };
  const field = (k: Exclude<keyof Me, "language">, label: string, extra: { hint?: string; type?: string; autoComplete?: string; disabled?: boolean; wide?: boolean } = {}) => (
    <label className={`block text-sm font-medium ${extra.wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input
        id={`me-${k}`}
        type={extra.type ?? "text"}
        value={v[k]}
        onChange={(e) => set(k, e.target.value)}
        autoComplete={extra.autoComplete}
        disabled={extra.disabled}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `me-${k}-error` : extra.hint ? `me-${k}-hint` : undefined}
        className={`${input} font-normal disabled:bg-mist disabled:text-ink/60`}
      />
      {errors[k] ? (
        <FieldError id={`me-${k}-error`}>{errors[k]!}</FieldError>
      ) : (
        extra.hint && (
          <span id={`me-${k}-hint`} className="mt-1.5 block text-xs font-normal text-ink/55">
            {extra.hint}
          </span>
        )
      )}
    </label>
  );
  return (
    <form noValidate onSubmit={submit} className="grid gap-9">
      <section className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
        <h2 className={`${heading} sm:col-span-2`}>{t.you}</h2>
        {field("name", t.name, { autoComplete: "name" })}
        {field("username", t.username, { autoComplete: "username", hint: t.usernameHint })}
        {field("profession", t.profession, { autoComplete: "organization-title", hint: t.professionHint, wide: true })}
      </section>
      <section className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
        <h2 className={`${heading} sm:col-span-2`}>{t.contact}</h2>
        {field("email", t.email, { type: "email", disabled: true, hint: t.emailHint })}
        {field("phone", t.phone, { type: "tel", autoComplete: "tel" })}
        {field("address", t.city, { autoComplete: "address-level2", hint: t.cityHint })}
        <label className="block text-sm font-medium">
          {t.language}
          <select value={v.language} onChange={(e) => set("language", e.target.value as Lang)} aria-describedby="me-language-hint" className={`${input} font-normal`}>
            <option value="en" lang="en">English</option>
            <option value="pt-BR" lang="pt-BR">Português (Brasil)</option>
          </select>
          <span id="me-language-hint" className="mt-1.5 block text-xs font-normal text-ink/55">
            {t.languageHint}
          </span>
        </label>
      </section>
      <div className="flex flex-wrap items-center gap-4 border-t border-ink/10 pt-6">
        <button type="submit" disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
          {busy ? t.saving : t.save}
        </button>
        <p role="status" className={`flex items-start gap-1.5 text-sm ${failed ? "text-error-text" : "text-success-text"}`}>
          {failed ? <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" /> : saved && <CheckCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />}
          {failed || (saved && t.saved)}
        </p>
      </div>
    </form>
  );
}

// Your photo: upload one (JPEG, PNG or WebP up to 2 MB; the API stores a clean 512 px copy), change it, or go back to
// your initials. A provider's avatar from signing up counts as a photo until you remove or replace it.
function Photo({ me }: { me: User }) {
  const t = text[useLang()];
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "up" | "remove">("");
  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return toast(t.tooBig, { tone: "error" });
    setBusy("up");
    uploadPicture(f)
      .then((u) => (setMe(u), toast(t.updated)))
      .catch((e) => toast(e?.detail === "invalid_picture" ? t.notPhoto : say(e), { tone: "error" }))
      .finally(() => {
        setBusy("");
        if (file.current) file.current.value = "";
      });
  };
  const remove = () => {
    setBusy("remove");
    api<User>("/me/picture", { method: "DELETE" })
      .then((u) => (setMe(u), toast(t.removed)))
      .catch((e) => toast(say(e), { tone: "error" }))
      .finally(() => setBusy(""));
  };
  return (
    <section aria-label={t.photo} className="flex flex-wrap items-center gap-5 self-start rounded-[28px] bg-mist/60 p-5 ring-1 ring-ink/5 lg:sticky lg:top-8 lg:flex-col lg:p-6 lg:text-center">
      <div className="relative">
        <UserPhoto name={me.name} src={me.picture_url} className={`size-20 text-lg transition duration-300 lg:size-28 lg:text-2xl ${busy === "up" ? "opacity-50" : ""}`} />
        {busy === "up" && <span aria-hidden className="absolute inset-0 animate-pulse rounded-full ring-2 ring-accent/40 motion-reduce:animate-none" />}
      </div>
      {/* the saved details, as the app shows you */}
      <div className="min-w-0 flex-1 lg:flex-none">
        <p className="truncate text-[17px] font-medium">{me.name}</p>
        <p className="truncate text-sm text-ink/60">@{me.username}</p>
        {me.profession && <p className="mt-1 truncate text-sm text-ink/70">{me.profession}</p>}
      </div>
      <div className="flex w-full flex-wrap gap-2 lg:justify-center">
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo-file" onChange={(e) => pick(e.target.files?.[0])} />
        <label htmlFor="photo-file" className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] has-[+input:focus-visible]:ring-2 pointer-coarse:min-h-11">
          <Camera aria-hidden className="size-4" />
          {busy === "up" ? t.uploading : me.picture_url ? t.change : t.upload}
        </label>
        {me.picture_url && (
          <button type="button" onClick={remove} disabled={!!busy} className="rounded-full px-4 py-2 text-sm font-medium text-ink/60 transition hover:bg-ink/5 hover:text-ink disabled:opacity-60 pointer-coarse:min-h-11">
            {busy === "remove" ? t.removing : t.remove}
          </button>
        )}
      </div>
      <p className="w-full text-xs text-ink/55">{t.photoHint}</p>
    </section>
  );
}
