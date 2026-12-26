"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Accordion } from "@base-ui/react/accordion";
import { WarningCircle as AlertCircle, ArrowDown, ArrowUp, Check, CaretDown as ChevronDown, CircleNotch as LoaderCircle, Plus, Sparkle as Sparkles, Trash as Trash2, X } from "@/components/icons";
import { say as sayAny } from "@/lib/api";
import { ApiError, currentUser } from "@/lib/auth";
import { caps, correctProfile, correctWords, createExperience, deleteExperience, kinds, listExperiences, masterTexts, refineExperience, reorderExperiences, translateMaster, updateExperience, type EntryWords, type Experience as Entry, type ExperienceData, type Kind, type MasterTexts, type ProfileWords } from "@/lib/experiences";
import { GitHub } from "../../(auth)/form";
import { Dates, input, Labeled, quiet, Text } from "../../resumes/content";
import { master } from "../../resumes/data";
import { PageHeader, secondary } from "../../resumes/shared";
import { reloadExperiences } from "../../resumes/store";
import { ExperienceSkeleton } from "../../skeletons";
import { tidy } from "../../resumes/tex";
import { copy, isLang, langs, pageLang, tongue, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import { Words } from "../../words";
import { Skeleton } from "@/components/ui/skeleton";
import { GitHubImport } from "./github";

const signIn = `/login?${new URLSearchParams({ redirect_to: "/settings/experience" })}`;

// What each type is called on the page, what its title and organization are called and whether it needs one
// (a project needn't belong to anyone, so only its organization is optional), an example title, and what to tell
// Rayume about it for Rewrite with Rayume. add, remove and fresh are its buttons and its new form's heading.
type Section = { title: string; add: string; remove: string; fresh: string; name: string; org: string; orgRequired: boolean; example: string; prompt: string };
const text = copy({
  en: {
    sections: {
      professional: { title: "Experience", add: "Add job", remove: "Remove job", fresh: "New job", name: "Job title", org: "Company", orgRequired: true, example: "Backend Engineer", prompt: "Where you worked and when, what you built, and what changed because of it" },
      education: { title: "Education", add: "Add school", remove: "Remove school", fresh: "New school", name: "Degree", org: "School", orgRequired: true, example: "B.S. in Computer Science", prompt: "What you studied, where, and the months you started and finished (or will)" },
      project: { title: "Projects", add: "Add project", remove: "Remove project", fresh: "New project", name: "Project name", org: "Organization", orgRequired: false, example: "pix-kit", prompt: "What you built, with what, and who used it" },
      certification: { title: "Certifications", add: "Add certification", remove: "Remove certification", fresh: "New certification", name: "Name", org: "Issuer", orgRequired: true, example: "AWS Certified Developer", prompt: "The certification, who issued it, and the month you got it" },
      volunteering: { title: "Volunteering", add: "Add volunteer role", remove: "Remove volunteer role", fresh: "New volunteer role", name: "Role", org: "Organization", orgRequired: true, example: "Coding mentor", prompt: "Where you helped, when, and what you did" },
    } as Record<Kind, Section>,
    offline: "Couldn't reach Rayume. Check your connection and try again.",
    signedOut: "You've been signed out. Sign in again to keep editing.",
    busy: "That's a lot of rewrites for one minute. Try again in a moment.",
    daily: "You've used today's AI. It opens up again over the next 24 hours; editing by hand still works.",
    changed: "This entry changed while the AI was writing, so your version stayed. Try again.",
    ai: "Rayume couldn't write that up just now. Nothing was saved; try again in a moment.",
    tooLong: (title: number, bullet: number, skill: number) => `Something is too long: titles take ${title} characters, bullets ${bullet} and skills ${skill}.`,
    failed: "Couldn't save that change. Try again.",
    title: "Your experience",
    openMaster: "Open master resume",
    github: "Import from GitHub",
    tellHint: "One or two lines, the way you'd tell a friend. Rayume writes the entry and you check it.",
    write: "Write it up",
    writing: "Writing it up",
    byHand: "Fill in the fields",
    inWords: "Say it in your words",
    noLoad: "Couldn't load your experience.",
    retry: "Try again",
    saving: "Saving",
    saved: "Saved",
    hint: "Changes save as you type",
    startTitle: "Start from your CV",
    startBody: "Every resume starts from what's here. Bring your CV, or tell Rayume in a few taps, and these sections fill in.",
    start: "Add your experience",
    now: "now",
    location: "Location",
    locationOptional: "Location (optional)",
    locationPlaceholder: "City, or Remote",
    dates: "Dates",
    datesOptional: "Dates (optional)",
    bullets: "Bullets",
    bulletsOptional: "Bullets (optional)",
    bullet: (n: number) => `Bullet ${n}`,
    deleteBullet: (n: number) => `Delete bullet ${n}`,
    deleteThis: "Delete this bullet",
    newBullet: "New bullet",
    bulletPlaceholder: "What you built, and what changed because of it",
    hard: "Hard skills",
    hardLabel: "Hard skills, comma separated",
    hardOptional: "Hard skills, comma separated (optional)",
    soft: "Soft skills",
    softLabel: "Soft skills, comma separated",
    softOptional: "Soft skills, comma separated (optional)",
    ownWords: "In your own words",
    ownWordsLabel: "In your own words, for Rewrite with Rayume (optional)",
    addBullet: "Add bullet",
    link: "Verification link (optional)",
    code: "Exam code (optional)",
    badLink: "That link doesn't open a page. Copy it from the browser's address bar.",
    section: "Section (optional)",
    sectionPlaceholder: (usual: string) => `${usual}, or a name like Hackathons`,
    sectionName: "Section name",
    addHere: "Add entry",
    removeHere: "Remove entry",
    entryName: "Name",
    moveUp: (title: string) => `Move ${title} up`,
    up: "Move up",
    moveDown: (title: string) => `Move ${title} down`,
    down: "Move down",
    rewriting: "Rewriting",
    rewriteAgain: "Press again: this replaces your edits",
    rewrite: "Rewrite with Rayume",
    removeAgain: "Press again to remove",
    optional: (label: string) => `${label} (optional)`,
    cancel: "Cancel",
    adding: "Adding",
    inLanguage: "Language",
    translating: (to: string) => `Writing your experience in ${to}`,
    translatedHint: "Rayume translated these. What you correct stays",
    profile: "Profile",
    profession: "Profession",
    summary: "Summary",
    stale: "The original changed after you corrected this.",
    untranslated: "Rayume couldn't translate this one without changing a fact.",
    translateAgain: "Translate again",
  },
  "pt-BR": {
    sections: {
      professional: { title: "Experiência", add: "Adicionar emprego", remove: "Remover emprego", fresh: "Novo emprego", name: "Cargo", org: "Empresa", orgRequired: true, example: "Backend Engineer", prompt: "Onde você trabalhou e quando, o que construiu e o que mudou por causa disso" },
      education: { title: "Formação", add: "Adicionar formação", remove: "Remover formação", fresh: "Nova formação", name: "Curso", org: "Instituição", orgRequired: true, example: "Bacharelado em Ciência da Computação", prompt: "O que você estudou, onde, e os meses em que começou e terminou (ou vai terminar)" },
      project: { title: "Projetos", add: "Adicionar projeto", remove: "Remover projeto", fresh: "Novo projeto", name: "Nome do projeto", org: "Organização", orgRequired: false, example: "pix-kit", prompt: "O que você construiu, com o quê, e quem usou" },
      certification: { title: "Certificações", add: "Adicionar certificação", remove: "Remover certificação", fresh: "Nova certificação", name: "Nome", org: "Emissor", orgRequired: true, example: "AWS Certified Developer", prompt: "A certificação, quem emitiu e o mês em que você conseguiu" },
      volunteering: { title: "Voluntariado", add: "Adicionar voluntariado", remove: "Remover voluntariado", fresh: "Novo voluntariado", name: "Função", org: "Organização", orgRequired: true, example: "Mentoria de programação", prompt: "Onde você ajudou, quando e o que fez" },
    },
    offline: "Não conseguimos falar com o Rayume. Confira sua conexão e tente de novo.",
    signedOut: "Sua sessão acabou. Entre de novo para continuar editando.",
    busy: "Muitas reescritas em um minuto. Tente de novo daqui a pouco.",
    daily: "Você usou a IA de hoje. Ela volta aos poucos nas próximas 24 horas; editar à mão continua funcionando.",
    changed: "Este item mudou enquanto a IA escrevia, então a sua versão ficou. Tente de novo.",
    ai: "O Rayume não conseguiu escrever isso agora. Nada foi salvo; tente de novo daqui a pouco.",
    link: "Link de verificação (opcional)",
    code: "Código do exame (opcional)",
    badLink: "Esse link não abre uma página. Copie da barra de endereço do navegador.",
    tooLong: (title: number, bullet: number, skill: number) => `Algo está longo demais: títulos aceitam ${title} caracteres, tópicos ${bullet} e habilidades ${skill}.`,
    failed: "Não deu para salvar essa mudança. Tente de novo.",
    title: "Sua experiência",
    openMaster: "Abrir currículo mestre",
    github: "Importar do GitHub",
    tellHint: "Uma ou duas linhas, como contaria a um amigo. O Rayume escreve o item e você confere.",
    write: "Escrever",
    writing: "Escrevendo",
    byHand: "Preencher os campos",
    inWords: "Contar do meu jeito",
    noLoad: "Não deu para carregar sua experiência.",
    retry: "Tentar de novo",
    saving: "Salvando",
    saved: "Salvo",
    hint: "As mudanças salvam enquanto você digita",
    startTitle: "Comece pelo seu CV",
    startBody: "Todo currículo começa daqui. Traga seu CV ou conte em poucos toques, e estas seções se preenchem.",
    start: "Adicionar sua experiência",
    now: "atual",
    location: "Local",
    locationOptional: "Local (opcional)",
    locationPlaceholder: "Cidade, ou Remoto",
    dates: "Datas",
    datesOptional: "Datas (opcional)",
    bullets: "Tópicos",
    bulletsOptional: "Tópicos (opcional)",
    bullet: (n: number) => `Tópico ${n}`,
    deleteBullet: (n: number) => `Apagar o tópico ${n}`,
    deleteThis: "Apagar este tópico",
    newBullet: "Novo tópico",
    bulletPlaceholder: "O que você construiu, e o que mudou por causa disso",
    hard: "Habilidades técnicas",
    hardLabel: "Habilidades técnicas, separadas por vírgula",
    hardOptional: "Habilidades técnicas, separadas por vírgula (opcional)",
    soft: "Habilidades comportamentais",
    softLabel: "Habilidades comportamentais, separadas por vírgula",
    softOptional: "Habilidades comportamentais, separadas por vírgula (opcional)",
    ownWords: "Com suas palavras",
    ownWordsLabel: "Com suas palavras, para Reescrever com o Rayume (opcional)",
    addBullet: "Adicionar tópico",
    section: "Seção (opcional)",
    sectionPlaceholder: (usual: string) => `${usual}, ou um nome como Hackathons`,
    sectionName: "Nome da seção",
    addHere: "Adicionar item",
    removeHere: "Remover item",
    entryName: "Nome",
    moveUp: (title: string) => `Subir ${title}`,
    up: "Subir",
    moveDown: (title: string) => `Descer ${title}`,
    down: "Descer",
    rewriting: "Reescrevendo",
    rewriteAgain: "Clique de novo: isso substitui suas edições",
    rewrite: "Reescrever com o Rayume",
    removeAgain: "Clique de novo para remover",
    optional: (label: string) => `${label} (opcional)`,
    cancel: "Cancelar",
    adding: "Adicionando",
    inLanguage: "Idioma",
    translating: (to: string) => `Escrevendo sua experiência em ${to.toLowerCase()}`,
    translatedHint: "O Rayume traduziu isto. O que você corrigir fica",
    profile: "Perfil",
    profession: "Profissão",
    summary: "Resumo",
    stale: "O original mudou depois da sua correção.",
    untranslated: "O Rayume não conseguiu traduzir este sem mudar um fato.",
    translateAgain: "Traduzir de novo",
  },
});
type Text = (typeof text)["en"];
// a new entry's form before anything is typed; skills stay text until it's sent
const empty = { title: "", organization: "", url: "", location: "", start: null as string | null, end: null as string | null, bullets: [""], hard: "", soft: "" };

// The page's sections: one per type, and one per name its entries carry (Hackathons, Awards), after Projects as the
// resume prints them. A named one's new entries are written as its first.
// under a name of its own an entry isn't called by its type: a prize is no "project"
const wordsFor = (t: Text, kind: Kind, section?: string | null) => ({ ...t.sections[kind], ...(section && { remove: t.removeHere, add: t.addHere, ...(kind === "project" && { name: t.entryName }) }) });
type Group = { key: string; kind: Kind; name?: string; mine: Entry[] };
const sectionKey = (e: Entry) => e.data.section?.toLowerCase() ?? e.type;
function groupsOf(entries: Entry[]): Group[] {
  const named = new Map<string, Group>();
  for (const e of entries)
    if (e.data.section) {
      const key = sectionKey(e);
      if (!named.has(key)) named.set(key, { key: `named-${named.size}`, kind: e.type, name: e.data.section, mine: [] });
      named.get(key)!.mine.push(e);
    }
  return kinds.flatMap((kind) => [{ key: kind, kind, mine: entries.filter((e) => e.type === kind && !e.data.section) }, ...(kind === "project" ? named.values() : [])]);
}

// bullets keep <b>, <i> and <u> (docs/backend/api.md); the form shows and writes plain text
const plain = (s: string) => s.replace(/<\/?[biu]>/g, "");
const skills = (s: string) => [...new Set(s.split(",").map(tidy).filter(Boolean))];

// what went wrong, in words, by the API's status (ApiError: 0 means it wasn't reached)
function say(e: unknown) {
  const t: Text = text[pageLang()];
  const status = e instanceof ApiError ? e.status : -1;
  if (status === 0) return t.offline;
  if (status === 401) return t.signedOut;
  if (status === 429) return e instanceof ApiError && e.detail === "daily_limit" ? t.daily : t.busy;
  if (status === 409) return e instanceof ApiError && String(e.detail).startsWith("too_many_") ? sayAny(e) : t.changed;
  // 502 is any failed AI call (unreachable, timed out, or an answer past the caps), never the text's fault
  if (status === 502) return t.ai;
  if (status === 422 && JSON.stringify((e as ApiError).detail).includes('"url"')) return t.badLink;
  if (status === 422) return t.tooLong(caps.title, caps.bullet, caps.skill);
  return t.failed;
}

// Your experience, outside any resume (/settings/experience): the Master Resume entries the API keeps
// (docs/backend/api.md), one section per type. A new entry's fields are filled in by hand and
// saved as they are (POST with data, no AI); after that every field saves itself (PATCH), entries move up and
// down within their section (PUT /experiences/order), and once you've described one in your own words Rayume can
// rewrite it from that (/refine), the page's only AI call.
// Signed out, it sends you to sign in and back.
// shortcut: the master resume's editor still keeps its own copy in localStorage, so the two differ until
// /resumes is wired to the API.
// Its words also exist in the other language, for the resumes written in it: the switch by the title shows them, translated
// the first time they're needed, and a correction there is never overwritten (docs/backend/api.md).
export function Experience() {
  const router = useRouter();
  const t = text[useLang()];
  const [entries, setEntries] = useState<Entry[] | null>(null);
  // the language it was written in, and the one on screen (null: the same)
  const [home, setHome] = useState<string>();
  const [other, setOther] = useState<Lang | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // whose GitHub: the profile's link, when it has one
  const [handle, setHandle] = useState("");
  const [github, setGithub] = useState(false);
  const saves = useSaves();
  const { settled } = saves;
  useEffect(() => {
    let live = true;
    currentUser()
      .then((user) => {
        if (!user) throw new ApiError(401);
        if (live) setHandle(user.links.find((l) => /^https:\/\/(www\.)?github\.com\/[^/]+\/?$/i.test(l.url))?.url.replace(/^.*github\.com\/|\/$/gi, "") ?? "");
        return settled();
      }) // the other view's last edits are in the list
      .then(() => Promise.all([listExperiences(), masterTexts("en")]))
      .then(([list, texts]) => {
        if (!live) return;
        setEntries(list);
        setHome(texts.written_in);
        // the home page's "Import my GitHub projects" comes here with it open
        if (new URLSearchParams(location.search).has("github")) {
          setGithub(true);
          history.replaceState(null, "", location.pathname);
        }
      })
      .catch((e) => {
        if (!live) return;
        if (e instanceof ApiError && e.status === 401) router.replace(signIn);
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [router, attempt, other, settled]);
  // the other pages keep their own copy of the list: read it again on the way out
  useEffect(() => () => void settled().then(reloadExperiences), [settled]);
  const show = (tag: string) => {
    setEntries(null);
    setFailed(false);
    setOther(tag !== home && isLang(tag) ? tag : null);
  };
  return (
    <div className="text-ink">
      <PageHeader title={t.title}>
        {home && (entries === null || entries.length > 0) && <Languages home={home} value={other ?? home} onChange={show} />}
        <button type="button" onClick={() => setGithub(true)} className={secondary}>
          <GitHub />
          {t.github}
        </button>
        <Link href={`/resumes/${master.id}`} className={secondary}>
          {t.openMaster}
        </Link>
      </PageHeader>
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-4 sm:px-8">
        {failed ? (
          <Failed text={t.noLoad} retry={() => (setFailed(false), setAttempt((n) => n + 1))} />
        ) : !entries ? (
          <ExperienceSkeleton />
        ) : other ? (
          <Translated key={other} entries={entries} lang={other} saves={saves} />
        ) : (
          <Editor initial={entries} saves={saves} />
        )}
      </main>
      <GitHubImport open={github} username={handle} onClose={() => setGithub(false)} onAdded={() => (setEntries(null), setAttempt((n) => n + 1))} />
    </div>
  );
}

function Languages({ home, value, onChange }: { home: string; value: string; onChange: (tag: string) => void }) {
  const t = text[useLang()];
  return (
    <div role="radiogroup" aria-label={t.inLanguage} className="flex rounded-full bg-ink/[0.05] p-0.5">
      {[...new Set([home, ...langs])].map((tag) => (
        <label
          key={tag}
          lang={tag}
          className="flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium text-ink/70 transition hover:text-ink has-checked:bg-surface has-checked:text-ink has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-accent-text motion-reduce:transition-none pointer-coarse:h-11"
        >
          <input type="radio" name="master-language" value={tag} checked={value === tag} onChange={() => onChange(tag)} className="sr-only" />
          {tongue(tag)}
        </label>
      ))}
    </div>
  );
}

function Failed({ text: said, retry }: { text: string; retry: () => void }) {
  const t = text[useLang()];
  return (
    <div role="alert" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-error/15 px-4 py-3 text-sm text-error-text">
      <AlertCircle aria-hidden className="size-4 shrink-0 text-error" />
      <span className="flex-1">{said}</span>
      <button type="button" onClick={retry} className="rounded-full px-3 py-1.5 font-medium transition hover:bg-error/15 pointer-coarse:min-h-11">
        {t.retry}
      </button>
    </div>
  );
}

type Status = "idle" | "saving" | "saved" | { error: string };

// One request at a time, in the order they were made: a PATCH sends the entry's whole data, so a later edit
// has to land after an earlier one, and a reorder has to see an entry just added.
function useSaves() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);
  // A change already shown on the page; on failure the page says why and failed brings back what the API has, so it
  // never shows something that wasn't saved.
  const run = <T,>(work: () => Promise<T>, failed: (e: unknown, tell: () => void) => unknown) => {
    pending.current += 1;
    setStatus("saving");
    const result = queue.current.then(work);
    queue.current = result
      .then(
        () => {},
        async (e) => {
          if (e instanceof ApiError && e.status === 401) return router.replace(signIn);
          await failed(e, () => setStatus({ error: say(e) }));
        },
      )
      .finally(() => {
        pending.current -= 1;
        if (!pending.current) setStatus((s) => (typeof s === "object" ? s : "saved"));
      });
    return result;
  };
  const settled = useCallback(() => queue.current, []);
  return { status, run, settled, last: () => pending.current === 1 };
}
type Saves = ReturnType<typeof useSaves>;

// stays in sight down a long list, so a change that didn't save is never missed
function SaveStatus({ status, hint }: { status: Status; hint: string }) {
  const t = text[useLang()];
  return (
    <div className="sticky top-14 z-20 -mx-1 flex min-h-9 items-center bg-surface px-1 py-2 text-[13px] text-ink/70 lg:top-0">
      <span role="status" className="flex items-center gap-1.5">
        {status === "saving" && (
          <>
            <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
            {t.saving}
          </>
        )}
        {status === "saved" && (
          <>
            <Check aria-hidden className="size-3.5 text-accent-text" />
            {t.saved}
          </>
        )}
        {status === "idle" && hint}
        {typeof status === "object" && (
          <span className="flex items-center gap-1.5 text-error-text">
            <AlertCircle aria-hidden className="size-3.5 text-error" />
            {status.error}
          </span>
        )}
      </span>
    </div>
  );
}

// translating is one AI call: a page drawn twice (React's strict mode, a quick switch back) waits for the same one
const asked = new Map<Lang, Promise<MasterTexts>>();
const inLang = (lang: Lang) => {
  if (!asked.has(lang)) {
    const got = masterTexts(lang).then((m) => ([m.profile, ...m.experiences].some((x) => !x.data) ? translateMaster(lang) : m));
    asked.set(lang, got);
    const done = () => void asked.delete(lang);
    got.then(done, done);
  }
  return asked.get(lang)!;
};

// The same entries in the other language: only their words can be changed here. Dates, employers and the order are the
// original's.
function Translated({ entries, lang, saves }: { entries: Entry[]; lang: Lang; saves: Saves }) {
  const t = text[useLang()];
  const [texts, setTexts] = useState<MasterTexts | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [redoing, setRedoing] = useState<string | null>(null);
  const current = useRef<MasterTexts>(null);
  const set = (next: MasterTexts) => {
    current.current = next;
    setTexts(next);
  };
  useEffect(() => {
    let live = true;
    inLang(lang).then((m) => live && set(m), (e) => live && setError(say(e)));
    return () => {
      live = false;
    };
  }, [lang, attempt]);
  const { run } = saves;
  if (error) return <Failed text={error} retry={() => (setError(""), setAttempt((n) => n + 1))} />;
  if (!texts)
    return (
      <>
        <p role="status" className="flex min-h-9 items-center gap-1.5 text-[13px] text-ink/70">
          <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
          {t.translating(tongue(lang))}
        </p>
        <ExperienceSkeleton />
      </>
    );
  const back = (e: unknown, tell: () => void) => (tell(), masterTexts(lang).then(set, () => {}));
  // what the API answers is the whole view: shown once nothing newer is on its way
  const send = (work: () => Promise<MasterTexts>) => run(() => work().then((m) => void (saves.last() && set(m))), back);
  const edit = (e: Entry, change: (d: ExperienceData) => ExperienceData) => {
    const was = current.current!.experiences.find((x) => x.experience_id === e.public_id)!;
    const { title, location, bullets, hard_skills, soft_skills, section } = change({ ...e.data, ...was.data });
    const data: EntryWords = { title, location, bullets, hard_skills, soft_skills, ...(section ? { section } : {}) };
    if (JSON.stringify(data) === JSON.stringify(was.data)) return;
    set({ ...current.current!, experiences: current.current!.experiences.map((x) => (x === was ? { ...x, data } : x)) });
    // an entry the user wrote in this language is its own original
    send(() => (was.original ? updateExperience(e.public_id, { data: { ...e.data, ...data } }).then(() => masterTexts(lang)) : correctWords(lang, e.public_id, data)));
  };
  const editProfile = (patch: Partial<ProfileWords>) => {
    const was = current.current!.profile;
    const data = { profession: null, summary: null, ...was.data, ...patch };
    if (JSON.stringify(data) === JSON.stringify(was.data)) return;
    set({ ...current.current!, profile: { ...was, data } });
    send(() => correctProfile(lang, data));
  };
  const again = (id: string) => {
    setRedoing(id);
    send(() => translateMaster(lang, id)).catch(() => {}).finally(() => setRedoing(null));
  };
  const note = (id: string, x: { data: unknown; stale: boolean }) =>
    (x.stale || !x.data) && (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-warning/12 px-3 py-2 text-[13px] text-warning-text">
        <span className="flex-1">{x.data ? t.stale : t.untranslated}</span>
        <button type="button" disabled={redoing !== null} onClick={() => again(id)} className="flex items-center gap-1.5 font-medium underline-offset-2 hover:underline disabled:opacity-60 pointer-coarse:min-h-11">
          {redoing === id && <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />}
          {t.translateAgain}
        </button>
      </div>
    );
  const p = texts.profile;
  return (
    <div className="animate-in fade-in duration-300 motion-reduce:animate-none">
      <SaveStatus status={saves.status} hint={t.translatedHint} />
      {/* the profile in the language it was written in is Settings → Profile's */}
      {!p.original && (
        <section aria-labelledby="exp-profile" className="grid grid-cols-1 gap-x-10 gap-y-3 border-t border-ink/10 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-8">
          <h2 id="exp-profile" className="text-[17px] font-medium">
            {t.profile}
          </h2>
          <div className="min-w-0 space-y-3 rounded-2xl bg-surface p-4 shadow-card">
            {note("profile", p)}
            {p.data && (
              <fieldset disabled={redoing === "profile"} className="space-y-3 disabled:opacity-60">
                <Labeled label={t.profession}>
                  <Text value={p.data.profession ?? ""} label={t.profession} maxLength={100} empty onSave={(v) => editProfile({ profession: tidy(v) || null })} />
                </Labeled>
                <Labeled label={t.summary}>
                  <Text value={p.data.summary ?? ""} label={t.summary} multiline maxLength={2000} empty onSave={(v) => editProfile({ summary: tidy(v) || null })} />
                </Labeled>
              </fieldset>
            )}
          </div>
        </section>
      )}
      {groupsOf(entries).map(({ key, kind, name, mine }) => {
        // the heading in this language: any of its entries' words has it
        const called = name && (mine.map((e) => texts.experiences.find((x) => x.experience_id === e.public_id)?.data?.section).find(Boolean) ?? name);
        return (
          mine.length > 0 && (
            <Kindred key={key} id={key} kind={kind} name={called} count={mine.length}>
              {mine.map((e) => {
                const x = texts.experiences.find((x) => x.experience_id === e.public_id);
                return x && <Card key={e.public_id} entry={{ ...e, data: { ...e.data, ...x.data } }} busy={redoing === e.public_id} edit={(change) => edit(e, change)} note={note(e.public_id, x) || undefined} fixed={!x.data} />;
              })}
            </Kindred>
          )
        );
      })}
    </div>
  );
}

function Editor({ initial, saves }: { initial: Entry[]; saves: Saves }) {
  const t = text[useLang()];
  const [entries, setEntries] = useState(initial);
  // the list as the last change left it, for changes made before React renders again (two quick saves)
  const current = useRef(initial);
  const set = (next: Entry[]) => {
    current.current = next;
    setEntries(next);
  };
  // failed instead says it itself (a new entry's form); without it the list goes back to what the API has
  const run = <T,>(work: () => Promise<T>, failed?: (e: unknown) => void) =>
    saves.run(work, (e, tell) => (failed ? failed(e) : (tell(), listExperiences().then(set, () => {}))));

  // an entry's data with a change, saved whole (PATCH replaces data); nothing is sent when nothing changed
  const edit = (id: string, change: (d: ExperienceData) => ExperienceData) => {
    const was = current.current.find((e) => e.public_id === id);
    if (!was) return;
    const data = change(was.data);
    if (JSON.stringify(data) === JSON.stringify(was.data)) return;
    set(current.current.map((e) => (e.public_id === id ? { ...e, data } : e)));
    // a usual name ("Projects") comes back as none: the entry goes to its type's own section
    run(() => updateExperience(id, { data })).then((fresh) => fresh.data.section !== data.section && saves.last() && replace(fresh), () => {});
  };
  const editRaw = (id: string, raw_text: string) => {
    const said = raw_text.trim();
    if (!said || current.current.find((e) => e.public_id === id)?.raw_text === said) return;
    set(current.current.map((e) => (e.public_id === id ? { ...e, raw_text: said } : e)));
    run(() => updateExperience(id, { raw_text: said }));
  };
  const replace = (fresh: Entry) => set(current.current.map((e) => (e.public_id === fresh.public_id ? fresh : e)));
  // up or down past the next entry of its own section; positions are the list's, across types
  const move = (id: string, up: boolean) => {
    const list = current.current;
    const me = list.find((e) => e.public_id === id)!;
    const same = list.filter((e) => sectionKey(e) === sectionKey(me));
    const other = same[same.indexOf(me) + (up ? -1 : 1)];
    if (!other) return;
    const next = list.map((e) => (e === me ? other : e === other ? me : e)).map((e, position) => ({ ...e, position }));
    set(next);
    run(() => reorderExperiences(next.map((e) => e.public_id)));
  };
  const remove = (id: string) => {
    set(current.current.filter((e) => e.public_id !== id));
    run(() => deleteExperience(id));
  };
  // shown once the API has it, and the form waits for that. Filled in by hand it needs no AI; words are written up by it
  const add: Add = (type, from) =>
    run(
      async () => {
        if (!("words" in from)) return createExperience(type, { data: from });
        const e = await createExperience(type, { raw_text: from.words });
        return from.section && e.data.section !== from.section ? updateExperience(e.public_id, { data: { ...e.data, section: from.section } }) : e;
      },
      () => {},
    ).then((fresh) => {
      set([...current.current, fresh]);
      return fresh;
    });
  const [rewriting, setRewriting] = useState<string | null>(null);
  const rewrite = (id: string) => {
    setRewriting(id);
    run(() => refineExperience(id))
      .then(replace, () => {})
      .finally(() => setRewriting(null));
  };

  return (
    <div>
      <SaveStatus status={saves.status} hint={entries.length ? t.hint : ""} />
      {!entries.length && (
        <div className="mb-6 flex animate-in flex-col items-start gap-5 rounded-2xl bg-ink/[0.035] p-6 fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none sm:flex-row sm:items-center sm:p-8">
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{t.startTitle}</h2>
            <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed text-ink/70">{t.startBody}</p>
          </div>
          <Link href="/onboarding" className={secondary}>
            {t.start}
          </Link>
        </div>
      )}
      {groupsOf(entries).map(({ key, kind, name, mine }) => {
        return (
          <Kindred key={key} id={key} kind={kind} name={name} add={add} rename={(to) => mine.forEach((e) => edit(e.public_id, (d) => ({ ...d, section: to })))} count={mine.length}>
            {mine.map((e, i) => (
              <Card
                key={e.public_id}
                entry={e}
                busy={rewriting === e.public_id}
                edit={(change) => edit(e.public_id, change)}
                own={{
                  first: i === 0,
                  last: i === mine.length - 1,
                  editRaw: (said) => editRaw(e.public_id, said),
                  move: (up) => move(e.public_id, up),
                  remove: () => remove(e.public_id),
                  rewrite: () => rewrite(e.public_id),
                }}
              />
            ))}
          </Kindred>
        );
      })}
    </div>
  );
}

// One kind of entry: its name and its Add button on the left (above, on a phone), its entries in one card beside
// them, one open at a time. A new one's form opens over the list.
type Add = (kind: Kind, from: ExperienceData | { words: string; section?: string }) => Promise<Entry>;

function Kindred({ id: key, kind, name, add, rename, count, children }: { id: string; kind: Kind; name?: string; add?: Add; rename?: (to: string) => void; count: number; children: ReactNode }) {
  const t = text[useLang()];
  const s = wordsFor(t, kind, name);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const id = `exp-${key}`;
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-x-10 gap-y-3 border-t border-ink/10 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-8">
      <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-start">
        <h2 id={id} aria-label={name} className="min-w-0 text-[17px] font-medium lg:w-full">
          {/* a name of its own is changed here, for all its entries at once */}
          {name && rename ? <Text value={name} label={t.sectionName} maxLength={caps.section} multiline late onSave={(v) => rename(tidy(v))} className="-ml-3 bg-transparent text-[17px]! font-medium ring-transparent pointer-coarse:ring-ink/10" /> : (name ?? s.title)}
        </h2>
        {add && (
          <button type="button" disabled={adding} onClick={() => setAdding(true)} className={`${secondary} h-9 px-3.5 text-[13px] disabled:opacity-40`}>
            <Plus aria-hidden className="size-3.5" />
            {s.add}
          </button>
        )}
      </div>
      {(count > 0 || adding) && (
        <div className="min-w-0 space-y-3">
          {adding && add && <New kind={kind} section={name} add={(k, from) => add(k, from).then((e) => ("words" in from && setOpen((was) => [...was, e.public_id]), e))} onClose={() => setAdding(false)} />}
          {count > 0 && <Accordion.Root value={open} onValueChange={setOpen} className="divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">{children}</Accordion.Root>}
        </div>
      )}
    </section>
  );
}

// One entry, folded to its title and its organization and dates; open, every field saves itself. With own, it's the
// original, whole; without it, its words in the other language (note says what's wrong with them, fixed: there are none)
function Card({
  entry,
  busy,
  edit,
  own,
  note,
  fixed,
}: {
  entry: Entry;
  busy: boolean;
  edit: (change: (d: ExperienceData) => ExperienceData) => void;
  own?: { first: boolean; last: boolean; editRaw: (text: string) => void; move: (up: boolean) => void; remove: () => void; rewrite: () => void };
  note?: ReactNode;
  fixed?: boolean;
}) {
  const t = text[useLang()];
  const s = wordsFor(t, entry.type, entry.data.section);
  const d = entry.data;
  // what a first press on Remove or Rewrite asked about: a second one does it (there's no undo here)
  const [asking, setAsking] = useState<"remove" | "rewrite" | null>(null);
  const [adding, setAdding] = useState(false);
  const [from, to] = [d.start?.slice(0, 4), d.end ? d.end.slice(0, 4) : t.now];
  const range = !from ? "" : from === to ? from : `${from}–${to}`;
  const second = (what: "remove" | "rewrite", act: () => void) => () => {
    if (asking !== what) return setAsking(what);
    setAsking(null);
    act();
  };
  return (
    <Accordion.Item value={entry.public_id}>
      <Accordion.Header>
        <Accordion.Trigger className="group/e flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition hover:bg-ink/[0.025]">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium text-ink">{d.title}</span>
            {d.organization && <span className="mt-0.5 block truncate text-[13px] text-ink/70">{d.organization}</span>}
          </span>
          {range && <span className="shrink-0 text-[13px] tabular-nums text-ink/70">{range}</span>}
          <ChevronDown aria-hidden className="size-4 shrink-0 text-ink/50 transition-transform duration-200 group-data-panel-open/e:rotate-180 motion-reduce:transition-none" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        {/* while Rayume rewrites it, nothing here can change: its answer replaces the whole entry */}
        {note && <div className="px-4 pb-3 empty:hidden">{note}</div>}
        {!fixed && (
        <fieldset disabled={busy} aria-busy={busy} className="space-y-3 px-4 pb-4 pt-1 disabled:opacity-60">
          <Labeled label={s.name}>
            <Text value={d.title} label={s.name} maxLength={caps.title} onSave={(v) => edit((x) => ({ ...x, title: tidy(v) }))} className="font-medium" />
          </Labeled>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            {own && <Labeled label={s.org}>
              <Text value={d.organization ?? ""} label={s.org} maxLength={caps.organization} empty onSave={(v) => edit((x) => ({ ...x, organization: tidy(v) || null }))} />
            </Labeled>}
            <Labeled label={t.locationOptional}>
              <Text value={d.location ?? ""} label={t.location} placeholder={t.locationPlaceholder} maxLength={caps.location} empty onSave={(v) => edit((x) => ({ ...x, location: tidy(v) || null }))} />
            </Labeled>
          </div>
          {own && entry.type === "certification" && <Labeled label={t.link}>
            <Text value={d.url ?? ""} label={t.link} placeholder="https://www.credly.com/badges/" maxLength={caps.url} late empty onSave={(v) => edit((x) => ((v.trim() || null) === (x.url ?? null) ? x : { ...x, url: v.trim() || null }))} />
          </Labeled>}
          {own && entry.type === "certification" && <Labeled label={t.code}>
            <Text value={d.code ?? ""} label={t.code} placeholder="CLF-C02" maxLength={caps.code} empty onSave={(v) => edit((x) => ({ ...x, code: tidy(v) || null }))} />
          </Labeled>}
          {own && <div>
            <span className="mb-1 block text-[12px] font-medium text-ink/70">{t.dates}</span>
            <Dates start={d.start} end={d.end} onChange={(start, end) => edit((x) => ({ ...x, start, end }))} />
          </div>}
          {(d.bullets.length > 0 || adding) && <span className="block pt-1 text-[12px] font-medium text-ink/70">{t.bullets}</span>}
          {d.bullets.map((b, n) => (
            <div key={n} className="relative">
              <Text
                value={plain(b)}
                label={t.bullet(n + 1)}
                multiline
                maxLength={caps.bullet}
                // an untouched bullet keeps its bold and italic; the × deletes one (an emptied field isn't saved)
                onSave={(v) => edit((x) => ({ ...x, bullets: x.bullets.map((was, j) => (j !== n || tidy(v) === tidy(plain(was)) ? was : tidy(v))) }))}
                className="pr-8"
              />
              <button
                type="button"
                aria-label={t.deleteBullet(n + 1)}
                title={t.deleteThis}
                onClick={() => edit((x) => ({ ...x, bullets: x.bullets.filter((_, j) => j !== n) }))}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full text-ink/35 transition hover:bg-error/15 hover:text-error-text pointer-coarse:size-8"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </div>
          ))}
          {adding && (
            <Text
              value=""
              label={t.newBullet}
              placeholder={t.bulletPlaceholder}
              multiline
              late
              empty
              autoFocus
              maxLength={caps.bullet}
              onSave={(v) => {
                if (tidy(v)) edit((x) => ({ ...x, bullets: [...x.bullets, tidy(v)] }));
                setAdding(false);
              }}
            />
          )}
          <Labeled label={t.hardLabel}>
            <Text value={d.hard_skills.join(", ")} label={t.hard} placeholder="Python, PostgreSQL" empty onSave={(v) => edit((x) => ({ ...x, hard_skills: skills(v) }))} />
          </Labeled>
          <Labeled label={t.softLabel}>
            <Text value={d.soft_skills.join(", ")} label={t.soft} placeholder="Mentoring, Code review" empty onSave={(v) => edit((x) => ({ ...x, soft_skills: skills(v) }))} />
          </Labeled>
          {own && <Labeled label={t.section}>
            <Text value={d.section ?? ""} label={t.section} placeholder={t.sectionPlaceholder(s.title)} maxLength={caps.section} late empty onSave={(v) => edit((x) => ((tidy(v) || null) === (x.section ?? null) ? x : { ...x, section: tidy(v) || null }))} />
          </Labeled>}
          {/* an entry filled in by hand has none until you write one; Rewrite with Rayume turns it into the fields above */}
          {own && <Labeled label={t.ownWordsLabel}>
            <Text value={entry.raw_text} label={t.ownWords} placeholder={s.prompt} multiline maxLength={caps.raw} onSave={own.editRaw} className="text-ink/75" />
          </Labeled>}
          <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
            <div className="flex items-center gap-0.5">
              {!adding && d.bullets.length < caps.bullets && (
                <button type="button" onClick={() => setAdding(true)} className={`${quiet} pointer-coarse:min-h-11`}>
                  <Plus aria-hidden className="size-3.5" />
                  {t.addBullet}
                </button>
              )}
              {own && <>
              <button type="button" aria-label={t.moveUp(d.title)} title={t.up} disabled={own.first} onClick={() => own.move(true)} className={`${quiet} disabled:opacity-30 pointer-coarse:min-h-11`}>
                <ArrowUp aria-hidden className="size-3.5" />
              </button>
              <button type="button" aria-label={t.moveDown(d.title)} title={t.down} disabled={own.last} onClick={() => own.move(false)} className={`${quiet} disabled:opacity-30 pointer-coarse:min-h-11`}>
                <ArrowDown aria-hidden className="size-3.5" />
              </button>
              </>}
            </div>
            {own && <div className="flex items-center gap-0.5">
              {/* the only AI call on this page, and only once there's something in your own words to rewrite */}
              {entry.raw_text.trim() && (
                <button type="button" onClick={second("rewrite", own.rewrite)} onBlur={() => setAsking(null)} className={`${quiet} pointer-coarse:min-h-11 ${asking === "rewrite" ? "bg-accent/10 text-accent-text" : ""}`}>
                  {busy ? <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Sparkles aria-hidden className="size-3.5" />}
                  {busy ? t.rewriting : asking === "rewrite" ? t.rewriteAgain : t.rewrite}
                </button>
              )}
              <button
                type="button"
                onClick={second("remove", own.remove)}
                onBlur={() => setAsking(null)}
                className={`${quiet} hover:bg-error/15 hover:text-error-text pointer-coarse:min-h-11 ${asking === "remove" ? "bg-error/15 text-error-text" : ""}`}
              >
                <Trash2 aria-hidden className="size-3.5" />
                {asking === "remove" ? t.removeAgain : s.remove}
              </button>
            </div>}
          </div>
        </fieldset>
        )}
      </Accordion.Panel>
    </Accordion.Item>
  );
}

// A new entry's form: its fields, filled in by hand and saved as they are (POST with
// data), so adding an entry spends no AI call. The form stays open, says why, and keeps what you typed if it fails.
function New({ kind, section, add, onClose }: { kind: Kind; section?: string; add: Add; onClose: () => void }) {
  const t = text[useLang()];
  const s = wordsFor(t, kind, section);
  const [f, setF] = useState({ ...empty, section: section ?? "" });
  const set = (patch: Partial<typeof f>) => setF((was) => ({ ...was, ...patch }));
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [byHand, setByHand] = useState(false);
  const [words, setWords] = useState("");
  const ready = !!tidy(f.title) && (!s.orgRequired || !!tidy(f.section) || !!tidy(f.organization));
  const tell = () => {
    if (!words.trim() || working) return;
    setWorking(true);
    setError(null);
    add(kind, { words: words.trim().slice(0, caps.raw), section })
      .then(onClose)
      .catch((err) => setError(say(err)))
      .finally(() => setWorking(false));
  };
  const wrong = error && (
    <p role="alert" className="flex items-start gap-1.5 rounded-xl bg-error/15 px-3 py-2 text-[13px] text-error-text">
      <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0 text-error" />
      {error}
    </p>
  );
  const link = "rounded-full px-3 py-1.5 text-[13px] font-medium text-ink/70 transition hover:bg-ink/5 hover:text-ink disabled:opacity-40 pointer-coarse:py-2.5";
  if (!byHand)
    return (
      <form
        aria-label={s.fresh}
        onSubmit={(e) => (e.preventDefault(), tell())}
        className="rounded-2xl bg-surface p-4 shadow-card transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none"
      >
        <fieldset disabled={working} className="space-y-3">
          <div>
            <p className="text-[15px] font-medium">{section ?? s.fresh}</p>
            <p className="mt-1 text-[13px] leading-snug text-ink/70">{t.tellHint}</p>
          </div>
          {working ? (
            <div role="status" className="space-y-2.5 rounded-card p-4 shadow-card">
              <span className="sr-only">{t.writing}</span>
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
          ) : (
            <Words value={words} onChange={setWords} label={t.inWords} placeholder={s.prompt} onEnter={tell} focus tall />
          )}
          {wrong}
          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
            <button type="button" onClick={() => setByHand(true)} className={`${link} -ml-3 mr-auto`}>
              {t.byHand}
            </button>
            <button type="button" onClick={onClose} className={link}>
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={!words.trim()}
              className="flex items-center gap-1.5 rounded-full bg-accent-deep px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-accent-hover active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 pointer-coarse:py-2.5"
            >
              {working && <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />}
              {working ? t.writing : t.write}
            </button>
          </div>
        </fieldset>
      </form>
    );
  return (
    <form
      aria-label={s.fresh}
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || working) return;
        setWorking(true);
        setError(null);
        add(kind, {
          title: tidy(f.title),
          organization: tidy(f.organization) || null,
          location: tidy(f.location) || null,
          start: f.start,
          end: f.start ? f.end : null,
          bullets: f.bullets.map(tidy).filter(Boolean),
          hard_skills: skills(f.hard),
          soft_skills: skills(f.soft),
          section: tidy(f.section) || null,
          url: f.url.trim() || null,
        })
          .then(onClose)
          .catch((err) => setError(say(err)))
          .finally(() => setWorking(false));
      }}
      className="rounded-2xl bg-surface p-4 shadow-card transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none"
    >
      {/* disabled while it's sent, so nothing typed now is lost when it closes */}
      <fieldset disabled={working} className="space-y-3">
        <p className="text-[15px] font-medium">{section ?? s.fresh}</p>
        <Labeled label={s.name}>
          <input autoFocus value={f.title} maxLength={caps.title} onChange={(e) => set({ title: e.target.value })} placeholder={s.example} className={input} />
        </Labeled>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          <Labeled label={s.orgRequired ? s.org : t.optional(s.org)}>
            <input value={f.organization} maxLength={caps.organization} onChange={(e) => set({ organization: e.target.value })} className={input} />
          </Labeled>
          <Labeled label={t.locationOptional}>
            <input value={f.location} maxLength={caps.location} onChange={(e) => set({ location: e.target.value })} placeholder={t.locationPlaceholder} className={input} />
          </Labeled>
        </div>
        {kind === "certification" && (
          <Labeled label={t.link}>
            <input value={f.url} inputMode="url" maxLength={caps.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://www.credly.com/badges/" className={input} />
          </Labeled>
        )}
        <div>
          <span className="mb-1 block text-[12px] font-medium text-ink/70">{t.datesOptional}</span>
          <Dates start={f.start} end={f.end} onChange={(start, end) => set({ start, end })} />
        </div>
        <span className="block pt-1 text-[12px] font-medium text-ink/70">{t.bulletsOptional}</span>
        {f.bullets.map((b, n) => (
          <div key={n} className="relative">
            <textarea
              rows={1}
              value={b}
              maxLength={caps.bullet}
              aria-label={t.bullet(n + 1)}
              onChange={(e) => set({ bullets: f.bullets.map((x, j) => (j === n ? e.target.value.replace(/\n/g, " ") : x)) })}
              placeholder={t.bulletPlaceholder}
              className={`${input} resize-none pr-8 leading-snug [field-sizing:content]`}
            />
            {f.bullets.length > 1 && (
              <button
                type="button"
                aria-label={t.deleteBullet(n + 1)}
                title={t.deleteThis}
                onClick={() => set({ bullets: f.bullets.filter((_, j) => j !== n) })}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full text-ink/35 transition hover:bg-error/15 hover:text-error-text pointer-coarse:size-8"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>
        ))}
        {f.bullets.length < caps.bullets && (
          <button type="button" onClick={() => set({ bullets: [...f.bullets, ""] })} className={`${quiet} pointer-coarse:min-h-11`}>
            <Plus aria-hidden className="size-3.5" />
            {t.addBullet}
          </button>
        )}
        <Labeled label={t.hardOptional}>
          <input value={f.hard} onChange={(e) => set({ hard: e.target.value })} placeholder="Python, PostgreSQL" className={input} />
        </Labeled>
        <Labeled label={t.softOptional}>
          <input value={f.soft} onChange={(e) => set({ soft: e.target.value })} placeholder="Mentoring, Code review" className={input} />
        </Labeled>
        <Labeled label={t.section}>
          <input value={f.section} maxLength={caps.section} onChange={(e) => set({ section: e.target.value })} placeholder={t.sectionPlaceholder(s.title)} className={input} />
        </Labeled>
        {wrong}
        <div className="flex items-center justify-end gap-1.5 pt-1">
          <button type="button" onClick={() => setByHand(false)} className={`${link} -ml-3 mr-auto`}>
            {t.inWords}
          </button>
          <button type="button" onClick={onClose} className={link}>
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={!ready}
            className="flex items-center gap-1.5 rounded-full bg-accent-deep px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-accent-hover active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 pointer-coarse:py-2.5"
          >
            {working && <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />}
            {working ? t.adding : s.add}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
