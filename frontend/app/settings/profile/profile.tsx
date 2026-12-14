"use client";

import { useRef, useState, type FormEvent } from "react";
import { ApiError, api, say } from "@/lib/api";
import { uploadPicture, type User } from "@/lib/auth";
import { Camera } from "@/components/icons";
import { UserPhoto } from "../../user-photo";
import { toast } from "../../toast";
import { FieldError, input } from "../../(auth)/form";
import { PageHeader, primary } from "../../resumes/shared";
import { FormSkeleton } from "../../skeletons";
import { setMe, updateMe, useMe } from "../../resumes/store";

// the form's fields, as text: null comes in as ""
type Me = { name: string; username: string; email: string; profession: string; phone: string; address: string; language: "en" | "pt-BR" };
const asForm = (u: User): Me => ({ name: u.name, username: u.username, email: u.email, profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "", language: u.language });
// the backend's RESERVED_USERNAMES (schemas.py)
const reserved = new Set(["admin", "api", "login", "settings"]);
// PATCH /me's limits (docs/backend/endpoints/users.md)
const limits = { name: 100, profession: 100, phone: 30, address: 200 } as const;

const check = (v: Me): Partial<Record<keyof Me, string>> => {
  const e: Partial<Record<keyof Me, string>> = {};
  if (!v.name.trim()) e.name = "Add your name.";
  if (!/^[a-z0-9_-]{3,30}$/.test(v.username)) e.username = "3 to 30 lowercase letters, numbers, - or _.";
  else if (reserved.has(v.username)) e.username = "That one's taken. Try another.";
  for (const k of ["name", "profession", "phone", "address"] as const) if (v[k].length > limits[k]) e[k] = `Keep it under ${limits[k]} characters.`;
  return e;
};

// Personal information (/settings/profile): who you are on Rayume, the fields PATCH /me takes. Changing them
// leaves the resumes you've made as they are; new ones start from your experience (/settings/experience).
// The email shows but doesn't change here: the API has no way to verify a new one yet. Saved with PATCH /me.
export function Profile() {
  const me = useMe();
  return (
    <div className="text-ink">
      <PageHeader title="Personal information" className="max-w-2xl" />
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-8 sm:px-6">
        {me ? (
          <>
            <Photo me={me} />
            <Form me={asForm(me)} />
          </>
        ) : (
          <FormSkeleton />
        )}
      </main>
    </div>
  );
}

function Form({ me }: { me: Me }) {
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
    const found = check(v);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`me-${first}`)?.focus();
    // empty texts clear their field; the email isn't the API's to change here
    const t = (s: string) => s.trim() || null;
    setBusy(true);
    updateMe({ name: v.name.trim(), username: v.username, profession: t(v.profession), phone: t(v.phone), address: t(v.address), language: v.language })
      .then(() => setSaved(true))
      .catch((e) => {
        if (e instanceof ApiError && e.detail === "username_taken") {
          setErrors({ username: "That one's taken. Try another." });
          document.getElementById("me-username")?.focus();
        } else setFailed(say(e));
      })
      .finally(() => setBusy(false));
  };
  const field = (k: Exclude<keyof Me, "language">, label: string, extra: { hint?: string; type?: string; autoComplete?: string; disabled?: boolean } = {}) => (
    <label className="block text-sm font-medium">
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
    <form noValidate onSubmit={submit} className="grid gap-8">
      <section className="grid gap-5">
        <h2 className="text-sm font-medium text-ink/60">You</h2>
        {field("name", "Name", { autoComplete: "name" })}
        {field("username", "Username", { autoComplete: "username", hint: "Lowercase letters, numbers, - or _." })}
        {field("profession", "What you do", { autoComplete: "organization-title", hint: "Like Backend Developer or CS student" })}
      </section>
      <section className="grid gap-5">
        <h2 className="text-sm font-medium text-ink/60">Contact</h2>
        {field("email", "Email", { type: "email", disabled: true, hint: "Changing your email isn't possible yet." })}
        {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
        {field("address", "City", { autoComplete: "address-level2", hint: "Like São Paulo, Brazil. Recruiters want the city, not the street." })}
      </section>
      <section className="grid gap-5">
        <h2 className="text-sm font-medium text-ink/60">Preferences</h2>
        <label className="block text-sm font-medium">
          Language
          <select value={v.language} onChange={(e) => set("language", e.target.value)} className={`${input} font-normal`}>
            <option value="en">English</option>
            <option value="pt-BR">Português (Brasil)</option>
          </select>
        </label>
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
          {busy ? "Saving…" : "Save changes"}
        </button>
        <p role="status" className={`text-sm ${failed ? "text-error-text" : "text-success-text"}`}>
          {failed || (saved && "Saved. Resumes you've already made keep their old details.")}
        </p>
      </div>
    </form>
  );
}

// Your photo: upload one (JPEG, PNG or WebP up to 2 MB; the API stores a clean 512 px copy), change it, or go back to
// your initials. A provider's avatar from signing up counts as a photo until you remove or replace it.
function Photo({ me }: { me: User }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "up" | "remove">("");
  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return toast("That photo is over 2 MB. Pick a smaller one.", { tone: "error" });
    setBusy("up");
    uploadPicture(f)
      .then((u) => (setMe(u), toast("Photo updated")))
      .catch((e) => toast(e?.detail === "invalid_picture" ? "That file isn't a JPEG, PNG or WebP photo." : say(e), { tone: "error" }))
      .finally(() => {
        setBusy("");
        if (file.current) file.current.value = "";
      });
  };
  const remove = () => {
    setBusy("remove");
    api<User>("/me/picture", { method: "DELETE" })
      .then((u) => (setMe(u), toast("Photo removed")))
      .catch((e) => toast(say(e), { tone: "error" }))
      .finally(() => setBusy(""));
  };
  return (
    <section aria-label="Your photo" className="mb-10 flex flex-wrap items-center gap-5">
      <div className="relative">
        <UserPhoto name={me.name} src={me.picture_url} className={`size-20 text-lg transition duration-300 ${busy === "up" ? "opacity-50" : ""}`} />
        {busy === "up" && <span aria-hidden className="absolute inset-0 animate-pulse rounded-full ring-2 ring-accent/40 motion-reduce:animate-none" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo-file" onChange={(e) => pick(e.target.files?.[0])} />
        <label htmlFor="photo-file" className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] has-[+input:focus-visible]:ring-2 pointer-coarse:min-h-11">
          <Camera aria-hidden className="size-4" />
          {busy === "up" ? "Uploading…" : me.picture_url ? "Change photo" : "Upload a photo"}
        </label>
        {me.picture_url && (
          <button type="button" onClick={remove} disabled={!!busy} className="rounded-full px-4 py-2 text-sm font-medium text-ink/60 transition hover:bg-ink/5 hover:text-ink disabled:opacity-60 pointer-coarse:min-h-11">
            {busy === "remove" ? "Removing…" : "Remove"}
          </button>
        )}
      </div>
      <p className="w-full text-xs text-ink/55">JPEG, PNG or WebP, up to 2 MB. It shows in the app only, never on your resumes.</p>
    </section>
  );
}
