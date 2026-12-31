"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ApiError, api, say } from "@/lib/api";
import { uploadPicture, type Link, type User } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { group, SettingsHeader, SwitchRow } from "../frame";
import { isWebUrl, sameLink, shown, siteOf, withScheme, type Site } from "./links";
import { BehanceLogo, Camera, DribbbleLogo, FileText, GitlabLogo, Globe, LinkSimple, MediumLogo, Plus, Trash, WarningCircle, XLogo, YoutubeLogo } from "@/components/icons";
import { UserPhoto } from "../../user-photo";
import { toast } from "../../toast";
import { FieldError, GitHub, LinkedIn, input } from "../../(auth)/form";
import { primary, secondary } from "../../resumes/shared";
import { ProfileSkeleton } from "../../skeletons";
import { setMe, updateMe, useMe } from "../../resumes/store";
import { CareerFields, type Career } from "../../career";

// the form's fields, as text: null comes in as ""
type Me = { name: string; username: string; email: string; profession: string; summary: string; phone: string; address: string; skills: string; links: Link[] } & Career;
type TextField = Exclude<keyof Me, "links" | keyof Career>;
const asForm = (u: User): Me => ({ name: u.name, username: u.username, email: u.email, profession: u.profession ?? "", summary: u.summary ?? "", phone: u.phone ?? "", address: u.address ?? "", skills: (u.skills ?? []).join(", "), links: u.links ?? [], career_stage: u.career_stage, target_role: u.target_role ?? "" });
// the backend's RESERVED_USERNAMES (schemas.py)
const reserved = new Set(["admin", "api", "login", "settings"]);
// PATCH /me's limits (docs/backend/api.md)
const limits = { name: 100, profession: 100, summary: 2000, phone: 30, address: 200, label: 40, links: 10, skill: 40, skills: 60 } as const;

// "Python, English (Fluent, C1)" as a list: a comma inside parentheses belongs to its skill
const split = (s: string) => [...new Set(s.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean))];

const heading = "text-[15px] font-medium";

const text = copy({
  en: {
    title: "Personal information",
    addName: "Add your name.",
    usernameRule: "3 to 30 lowercase letters, numbers, - or _.",
    taken: "That one's taken. Try another.",
    tooLong: (n: number) => `Keep it under ${n} characters.`,
    name: "Name",
    username: "Username",
    usernameHint: "Lowercase letters, numbers, - or _.",
    profession: "What you do",
    professionHint: "Like Backend Developer or CS student",
    summary: "About you",
    summaryHint: "Two or three lines on what you do and what you want next.",
    open: "Open new resumes with a summary",
    openHint: "Written from the text above and rewritten for each job. Off, your text stays here and resumes go without it.",
    skills: "Other skills and languages",
    skillsHint: "What you know that none of your experience shows, separated by commas. Resumes list the ones a job asks for.",
    skillsLong: (n: number, each: number) => `Up to ${n} skills, ${each} characters each.`,
    links: "Links",
    linksHint: "They go on every new resume. Paste one and Rayume names it; click a name to change it.",
    linkName: (url: string) => `Name for ${url}`,
    removeLink: (name: string) => `Remove ${name}`,
    paste: "Paste a link",
    newLink: "New link",
    add: "Add",
    addSite: (site: string) => `Add ${site}`,
    portfolio: "Portfolio",
    nameLink: "Name this link.",
    badUrl: "That isn't a web address.",
    already: "That link is already on your list.",
    contact: "Contact",
    email: "Email",
    emailHint: "Changing your email isn't possible yet.",
    phone: "Phone",
    city: "City",
    cityHint: "Like São Paulo, Brazil. Recruiters want the city, not the street.",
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
    name: "Nome",
    username: "Nome de usuário",
    usernameHint: "Letras minúsculas, números, - ou _.",
    profession: "O que você faz",
    professionHint: "Como Backend Engineer ou estudante de Computação",
    summary: "Sobre você",
    summaryHint: "Duas ou três linhas sobre o que você faz e o que quer agora.",
    open: "Abrir currículos novos com um resumo",
    openHint: "Escrito a partir do texto acima e refeito para cada vaga. Desligado, seu texto fica aqui e os currículos saem sem ele.",
    skills: "Outras habilidades e idiomas",
    skillsHint: "O que você sabe e nenhuma experiência sua mostra, separado por vírgulas. Os currículos listam o que a vaga pede.",
    skillsLong: (n: number, each: number) => `Até ${n} habilidades, com ${each} caracteres cada.`,
    links: "Links",
    linksHint: "Eles entram em todo currículo novo. Cole um e o Rayume dá o nome; clique no nome para trocar.",
    linkName: (url: string) => `Nome de ${url}`,
    removeLink: (name: string) => `Remover ${name}`,
    paste: "Cole um link",
    newLink: "Novo link",
    add: "Adicionar",
    addSite: (site: string) => `Adicionar ${site}`,
    portfolio: "Portfólio",
    nameLink: "Dê um nome a este link.",
    badUrl: "Isso não é um endereço da web.",
    already: "Esse link já está na sua lista.",
    contact: "Contato",
    email: "Email",
    emailHint: "Ainda não dá para mudar o email.",
    phone: "Telefone",
    city: "Cidade",
    cityHint: "Como São Paulo, Brasil. Recrutadores querem a cidade, não a rua.",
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

// errors by field id: a field's key, or link-<i> for a link's name (its address is checked when it's added)
const check = (v: Me, t: Text): Record<string, string> => {
  const e: Record<string, string> = {};
  if (!v.name.trim()) e.name = t.addName;
  if (!/^[a-z0-9_-]{3,30}$/.test(v.username)) e.username = t.usernameRule;
  else if (reserved.has(v.username)) e.username = t.taken;
  for (const k of ["name", "profession", "summary", "phone", "address"] as const) if (v[k].length > limits[k]) e[k] = t.tooLong(limits[k]);
  if (split(v.skills).length > limits.skills || split(v.skills).some((s) => s.length > limits.skill)) e.skills = t.skillsLong(limits.skills, limits.skill);
  v.links.forEach((l, i) => {
    if (!l.label.trim()) e[`link-${i}`] = t.nameLink;
    else if (l.label.trim().length > limits.label) e[`link-${i}`] = t.tooLong(limits.label);
  });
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
      <SettingsHeader title={t.title} />
      <main className="max-w-5xl px-5 pb-24 sm:px-8 lg:px-10">
        {me ? (
          <div className="arrive grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-12">
            <Photo me={me} />
            <Form me={asForm(me)} opens={me.preferences?.summary !== false} />
          </div>
        ) : (
          <ProfileSkeleton />
        )}
      </main>
    </div>
  );
}

function Form({ me, opens }: { me: Me; opens: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const [v, setV] = useState(me);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // what's saved, to offer Save only once something differs
  const [base, setBase] = useState(me);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const touched = (id: string) => {
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== id)));
    setFailed("");
  };
  const set = (k: TextField, value: string) => {
    setV({ ...v, [k]: k === "username" ? value.toLowerCase() : value });
    touched(k);
  };
  const [draft, setDraft] = useState("");
  const setLinks = (links: Link[]) => {
    setV({ ...v, links });
    // link errors go by position, so a change re-checks them on save
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith("link-"))));
  };
  // the typed link added to the list, or an error on the new-link field (null)
  const withDraft = (): Link[] | null => {
    const raw = draft.trim();
    if (!raw) return v.links;
    const url = withScheme(raw);
    const problem = !isWebUrl(url) ? t.badUrl : v.links.some((l) => sameLink(l.url, url)) ? t.already : "";
    if (problem) {
      setErrors((e) => ({ ...e, "link-new": problem }));
      document.getElementById("me-link-new")?.focus();
      return null;
    }
    setDraft("");
    return [...v.links, { label: siteOf(url) ?? t.portfolio, url }];
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = check(v, t);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`me-${first}`)?.focus();
    const typed = withDraft();
    if (!typed) return;
    // empty texts clear their field; the email isn't the API's to change here
    const orNull = (s: string) => s.trim() || null;
    setBusy(true);
    const links = typed.map((l) => ({ ...l, label: l.label.trim() }));
    updateMe({ name: v.name.trim(), username: v.username, profession: orNull(v.profession), summary: orNull(v.summary), phone: orNull(v.phone), address: orNull(v.address), skills: split(v.skills), links, career_stage: v.career_stage, target_role: orNull(v.target_role) })
      .then(() => {
        setV({ ...v, links });
        setBase({ ...v, links });
        toast(t.saved, { ms: 5000 });
      })
      .catch((e) => {
        if (e instanceof ApiError && e.detail === "username_taken") {
          setErrors({ username: t.taken });
          document.getElementById("me-username")?.focus();
        } else setFailed(say(e));
      })
      .finally(() => setBusy(false));
  };
  // saved at once, like the switches on the other settings pages
  const [picked, setPicked] = useState<boolean | null>(null);
  const openWith = (summary: boolean) => {
    if (picked !== null) return;
    setPicked(summary);
    updateMe({ preferences: { summary } })
      .then(() => toast(t.saved, { ms: 5000 }))
      .catch((e) => toast(say(e), { tone: "error" }))
      .finally(() => setPicked(null));
  };
  const dirty = !!draft.trim() || JSON.stringify(v) !== JSON.stringify(base);
  const field = (k: TextField, label: string, extra: { hint?: string; type?: string; autoComplete?: string; disabled?: boolean; wide?: boolean } = {}) => (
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
          <span id={`me-${k}-hint`} className="mt-1.5 block text-[12px] font-normal text-ink/70">
            {extra.hint}
          </span>
        )
      )}
    </label>
  );
  const area = (k: "summary" | "skills", label: string, hint: string, height: string) => (
    <label className="block text-sm font-medium sm:col-span-2">
      {label}
      <textarea
        id={`me-${k}`}
        rows={k === "summary" ? 3 : 1}
        value={v[k]}
        onChange={(e) => set(k, e.target.value)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `me-${k}-error` : `me-${k}-hint`}
        className={`${input} field-sizing-content ${height} resize-none font-normal leading-relaxed`}
      />
      {errors[k] ? (
        <FieldError id={`me-${k}-error`}>{errors[k]!}</FieldError>
      ) : (
        <span id={`me-${k}-hint`} className="mt-1.5 block text-[12px] font-normal text-ink/70">
          {hint}
        </span>
      )}
    </label>
  );
  return (
    <form noValidate onSubmit={submit} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-9">
      <section className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-5 sm:grid-cols-2">
        {field("name", t.name, { autoComplete: "name" })}
        {field("username", t.username, { autoComplete: "username", hint: t.usernameHint })}
        {field("profession", t.profession, { autoComplete: "organization-title", hint: t.professionHint, wide: true })}
        {area("summary", t.summary, t.summaryHint, "min-h-24")}
        <div className={`${group} sm:col-span-2`}>
          <SwitchRow id="summary" Icon={FileText} title={t.open} hint={t.openHint} on={picked ?? opens} onChange={openWith} />
        </div>
        {area("skills", t.skills, t.skillsHint, "min-h-12")}
      </section>
      <section className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-5 border-t border-ink/10 pt-8 sm:grid-cols-2">
        <h2 className={`${heading} sm:col-span-2`}>{t.contact}</h2>
        {field("email", t.email, { type: "email", disabled: true, hint: t.emailHint })}
        {field("phone", t.phone, { type: "tel", autoComplete: "tel" })}
        {field("address", t.city, { autoComplete: "address-level2", hint: t.cityHint })}
      </section>
      <Links
        t={t}
        links={v.links}
        onChange={setLinks}
        errors={errors}
        draft={draft}
        onDraft={(d) => (setDraft(d), touched("link-new"))}
        onAdd={() => {
          const next = withDraft();
          if (next) setLinks(next);
        }}
      />
      <div className="border-t border-ink/10 pt-8">
        <CareerFields v={v} onChange={(c) => setV({ ...v, ...c })} />
      </div>
      {(dirty || busy) && (
        <div className="sticky bottom-(--tabbar,0px) -mx-1 flex flex-wrap items-center gap-4 border-t border-ink/10 bg-surface px-1 py-4 transition duration-300 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none">
          <button type="submit" disabled={busy} className={primary}>
            {busy ? t.saving : t.save}
          </button>
          {failed && (
            <p role="alert" className="flex items-start gap-1.5 text-sm text-error-text">
              <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
              {failed}
            </p>
          )}
        </div>
      )}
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
    <section aria-label={t.photo} className="flex flex-wrap items-center gap-5 self-start rounded-2xl bg-ink/[0.035] p-5 xl:sticky xl:top-8 xl:flex-col xl:items-start xl:p-6">
      <div className="relative">
        <UserPhoto name={me.name} src={me.picture_url} className={`size-20 text-lg transition duration-300 xl:size-24 xl:text-xl ${busy === "up" ? "opacity-50" : ""}`} />
        {busy === "up" && <span aria-hidden className="absolute inset-0 animate-pulse rounded-full ring-2 ring-accent/40 motion-reduce:animate-none" />}
      </div>
      {/* the saved details, as the app shows you */}
      <div className="min-w-0 flex-1 xl:flex-none">
        <p className="truncate text-[17px] font-medium">{me.name}</p>
        <p className="truncate text-sm text-ink/65">@{me.username}</p>
        {me.profession && <p className="mt-1 truncate text-sm text-ink/70">{me.profession}</p>}
      </div>
      <div className="flex w-full flex-wrap gap-2">
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo-file" onChange={(e) => pick(e.target.files?.[0])} />
        <label htmlFor="photo-file" className={`${secondary} cursor-pointer has-[+input:focus-visible]:ring-2 has-[+input:focus-visible]:ring-accent-text`}>
          <Camera aria-hidden className="size-4" />
          {busy === "up" ? t.uploading : me.picture_url ? t.change : t.upload}
        </label>
        {me.picture_url && (
          <button type="button" onClick={remove} disabled={!!busy} className="h-10 rounded-full px-4 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink disabled:opacity-60 pointer-coarse:h-11">
            {busy === "remove" ? t.removing : t.remove}
          </button>
        )}
      </div>
      <p className="w-full max-w-[44ch] text-[12px] leading-snug text-ink/70">{t.photoHint}</p>
    </section>
  );
}

// a known site's mark (GitHub and LinkedIn in their own colours, as on Account and data), or a globe
const mark = "size-5 shrink-0 text-ink/65";
const marks: Partial<Record<Site, ReactNode>> = {
  GitHub: <GitHub />,
  LinkedIn: <LinkedIn />,
  GitLab: <GitlabLogo aria-hidden className={mark} />,
  Behance: <BehanceLogo aria-hidden className={mark} />,
  Dribbble: <DribbbleLogo aria-hidden className={mark} />,
  Medium: <MediumLogo aria-hidden className={mark} />,
  X: <XLogo aria-hidden className={mark} />,
  YouTube: <YoutubeLogo aria-hidden className={mark} />,
};
const SiteMark = ({ url }: { url: string }) => {
  const site = siteOf(url);
  return (site && marks[site]) ?? <Globe aria-hidden className={mark} />;
};

// where a missing GitHub or LinkedIn starts, so the user only types their handle
const starts = { GitHub: "github.com/", LinkedIn: "linkedin.com/in/" } as const;

// Links as a list, like Sign-in methods: each one's mark, its name (edited in place) and its address; the last row
// takes a new one, pasted whole. A missing GitHub or LinkedIn is one click away.
function Links({ t, links, onChange, errors, draft, onDraft, onAdd }: { t: Text; links: Link[]; onChange: (links: Link[]) => void; errors: Record<string, string>; draft: string; onDraft: (d: string) => void; onAdd: () => void }) {
  const full = links.length >= limits.links;
  const missing = (Object.keys(starts) as (keyof typeof starts)[]).filter((s) => !links.some((l) => siteOf(l.url) === s));
  const enter = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter adds the link rather than saving the whole form
    if (e.key === "Enter") {
      e.preventDefault();
      onAdd();
    }
  };
  const start = (site: keyof typeof starts) => {
    onDraft(starts[site]);
    const field = document.getElementById("me-link-new") as HTMLInputElement | null;
    field?.focus();
    requestAnimationFrame(() => field?.setSelectionRange(starts[site].length, starts[site].length));
  };
  return (
    <section aria-labelledby="me-links" className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-ink/10 pt-8">
      <div>
        <h2 id="me-links" className={heading}>
          {t.links}
        </h2>
        <p className="mt-1 max-w-[52ch] text-[13px] text-ink/70">{t.linksHint}</p>
      </div>
      <ul className="divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
        {links.map((l, i) => {
          const error = errors[`link-${i}`];
          return (
            <li key={l.url} className="flex items-center gap-3 py-2 pl-4 pr-1.5 transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
              <span className="shrink-0"><SiteMark url={l.url} /></span>
              <div className="min-w-0 flex-1">
                <input
                  id={`me-link-${i}`}
                  value={l.label}
                  onChange={(e) => onChange(links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  aria-label={t.linkName(shown(l.url))}
                  aria-invalid={!!error}
                  aria-describedby={error ? `me-link-${i}-error` : undefined}
                  className="-ml-1.5 w-full max-w-64 rounded-lg bg-transparent px-1.5 py-0.5 text-base font-medium outline-none transition hover:bg-ink/[0.04] focus:bg-surface focus:ring-2 focus:ring-accent-text aria-invalid:ring-2 aria-invalid:ring-error sm:text-[15px]"
                />
                <a href={l.url} target="_blank" rel="noreferrer noopener" className="block truncate text-[13px] text-ink/65 transition hover:text-ink hover:underline">
                  {shown(l.url)}
                </a>
                {error && <FieldError id={`me-link-${i}-error`}>{error}</FieldError>}
              </div>
              <button type="button" onClick={() => onChange(links.filter((_, j) => j !== i))} aria-label={t.removeLink(l.label || shown(l.url))} title={t.removeLink(l.label || shown(l.url))} className="grid size-11 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-error-text active:scale-95">
                <Trash aria-hidden className="size-[18px]" />
              </button>
            </li>
          );
        })}
        {!full && (
          // the ring sits on the row: the field inside it is bare
          <li className="flex items-center gap-3 py-1.5 pl-4 pr-1.5 first:rounded-t-2xl last:rounded-b-2xl focus-within:ring-2 focus-within:ring-accent-text">
            <LinkSimple aria-hidden className="size-5 shrink-0 text-ink/65" />
            <input
              id="me-link-new"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoComplete="url"
              spellCheck={false}
              value={draft}
              onChange={(e) => onDraft(e.target.value)}
              onKeyDown={enter}
              placeholder={t.paste}
              aria-label={t.newLink}
              aria-invalid={!!errors["link-new"]}
              aria-describedby={errors["link-new"] ? "me-link-new-error" : undefined}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-ink/45 sm:text-[15px]"
            />
            <button
              type="button"
              onClick={onAdd}
              disabled={!draft.trim()}
              className={`${secondary} h-9 px-3.5 disabled:opacity-0`}
            >
              <Plus aria-hidden className="size-4" />
              {t.add}
            </button>
          </li>
        )}
      </ul>
      {errors["link-new"] && <FieldError id="me-link-new-error">{errors["link-new"]}</FieldError>}
      {!full && missing.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {missing.map((site) => (
            <button key={site} type="button" onClick={() => start(site)} className={`${secondary} h-9 pl-3 font-normal`}>
              {site === "GitHub" ? <GitHub /> : <LinkedIn />}
              {t.addSite(site)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
