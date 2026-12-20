"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Medal as Award, Briefcase, GitBranch as FolderGit2, GraduationCap, HandHeart as HeartHandshake, type Icon as LucideIcon } from "@/components/icons";
import { ApiError, authed, type User } from "@/lib/auth";
import { importCv, kinds, listExperiences, type Experience, type Kind } from "@/lib/experiences";
import { FieldError, input } from "../../(auth)/form";
import { dates } from "../../resumes/tex";
import { asks } from "../details/ask";
import { Actions, explain, heading, lede, next as button } from "../shell";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "../store";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    fields: { profession: ["What you do", "CS student, Backend Developer"], phone: ["Phone", "+55 11 99999-0000"], address: ["City", "São Paulo, Brazil"] } as Record<"profession" | "phone" | "address", [string, string]>,
    groups: { professional: "Experience", education: "Education", project: "Projects", certification: "Certifications", volunteering: "Volunteering" } as Record<Kind, string>,
    noLoad: "We couldn't load your details. Reload, or skip this for now.",
    check: "Check your details and try again.",
    noSave: "We couldn't save that. Try again in a moment.",
    found: "What we found",
    top: "The top of your resume",
    hereFound: "Here's what we found",
    noneFound: "Rayume found no jobs, projects or schools in that. Add them in Experience once you're in, or go back and paste more.",
    opens: "Every resume opens with these. Then tell Rayume what you've studied, built or worked on, in your own words, and it sets it out as a resume.",
    tell: "What you've done",
    tellHint: "Where you study, what you built, any job or volunteering. A few lines is enough.",
    tellExample: "Computer Science at PUC-SP since 2023. Built a bus arrival app with Next.js. Teaching assistant for Data Structures in 2024.",
    tellGo: "Read it",
    telling: "Reading…",
    writtenFrom: "Every resume is written from this. Check it now; you can change any of it later.",
    atTop: "At the top",
    saving: "Saving…",
    toResumes: "Go to your resumes",
    next: "Continue",
    or: ["Or ", "add your experience now", "."],
    more: (n: number) => `and ${n} more`,
  },
  "pt-BR": {
    fields: { profession: ["O que você faz", "Estudante de Computação, Backend Engineer"], phone: ["Telefone", "+55 11 99999-0000"], address: ["Cidade", "São Paulo, Brasil"] },
    groups: { professional: "Experiência", education: "Formação", project: "Projetos", certification: "Certificações", volunteering: "Voluntariado" },
    noLoad: "Não conseguimos carregar seus dados. Recarregue, ou pule isso por enquanto.",
    check: "Confira seus dados e tente de novo.",
    noSave: "Não conseguimos salvar. Tente de novo daqui a pouco.",
    found: "O que encontramos",
    top: "O topo do seu currículo",
    hereFound: "Olha o que encontramos",
    noneFound: "O Rayume não encontrou empregos, projetos nem estudos nisso. Adicione em Experiência depois de entrar, ou volte e cole mais.",
    opens: "Todo currículo começa com isto. Depois conte ao Rayume o que você estudou, construiu ou onde trabalhou, do seu jeito, e ele organiza como currículo.",
    tell: "O que você já fez",
    tellHint: "Onde você estuda, o que construiu, algum emprego ou voluntariado. Poucas linhas bastam.",
    tellExample: "Ciência da Computação na PUC-SP desde 2023. Fiz um app de horários de ônibus com Next.js. Monitor de Estrutura de Dados em 2024.",
    tellGo: "Ler",
    telling: "Lendo…",
    writtenFrom: "Todo currículo é escrito a partir disto. Confira agora; dá para mudar qualquer coisa depois.",
    atTop: "No topo",
    saving: "Salvando…",
    toResumes: "Ir para seus currículos",
    next: "Continuar",
    or: ["Ou ", "adicione sua experiência agora", "."],
    more: (n: number) => `e mais ${n}`,
  },
});

// PATCH /me's limits (docs/backend/endpoints/users.md)
const fields = [
  { k: "profession", max: 100, autoComplete: "organization-title" },
  { k: "phone", max: 30, autoComplete: "tel", type: "tel" },
  { k: "address", max: 200, autoComplete: "address-level2" },
] as const;
type Values = Record<(typeof fields)[number]["k"], string>;

// each kind's icon, in the resume's order (settings/experience uses the same names)
const icons: Record<Kind, LucideIcon> = {
  professional: Briefcase,
  education: GraduationCap,
  project: FolderGit2,
  certification: Award,
  volunteering: HeartHandshake,
};

// The second step, the import's result to check: the entries the AI found in the CV, grouped as a resume groups
// them, and the details at the top of every resume (already filled from the CV where it had them), saved with
// PATCH /me. Then on to the questions about what the CV left out (details), or to the template when it left nothing. With no entries there's nothing to write a resume from, so onboarding ends here, on /resumes.
export function Review() {
  const router = useRouter();
  const t = text[useLang()];
  // null until loaded: saving before then would send empty fields and clear what the CV filled in
  const [v, setV] = useState<Values | null>(null);
  const [found, setFound] = useState<Experience[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imported, setImported] = useState(() => !!readOnboarding().imported);
  // no CV: a few lines in the user's own words go through the same import (POST /experiences/import)
  const [told, setTold] = useState("");
  const [telling, setTelling] = useState(false);
  const tell = async () => {
    const said = told.trim();
    if (!said) return;
    setTelling(true);
    setError("");
    try {
      await importCv(said);
      saveOnboarding({ imported: said });
      setImported(true);
      // the import fills the profile's empty fields too: show them, keeping anything typed here already
      const [list, u] = await Promise.all([listExperiences(), authed<User>("GET", "/me")]);
      setV((was) => ({ profession: was?.profession || u.profession || "", phone: was?.phone || u.phone || "", address: was?.address || u.address || "" }));
      setFound(list);
    } catch (e) {
      setError(explain(e));
    }
    setTelling(false);
  };

  // GET /me, not the cached session: the CV step's import just changed the profile
  useEffect(() => {
    authed<User>("GET", "/me").then(
      (u) => setV({ profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "" }),
      // failing, the form stays locked rather than save blanks over the profile
      () => setError(t.noLoad),
    );
    listExperiences().then(setFound, () => setFound([]));
  }, [t]);

  const empty = found !== null && found.length === 0;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!v) return;
    setBusy(true);
    setError("");
    try {
      // empty means none: the API takes null for each of these
      // with no entries this is the end of onboarding, so it's marked done in the same call
      await authed("PATCH", "/me", { ...Object.fromEntries(Object.entries(v).map(([k, s]) => [k, s.trim() || null])), ...(empty && { onboarded: true }) });
      if (empty) {
        clearOnboarding();
        router.push("/resumes");
      } else router.push(asks(found ?? []).length ? "/onboarding/details" : "/onboarding/template");
    } catch (err) {
      setBusy(false);
      setError(err instanceof ApiError && err.status === 422 ? t.check : t.noSave);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
      <h1 className={`font-heading ${heading}`}>{found === null ? t.found : empty ? t.top : t.hereFound}</h1>
      <p className={lede}>
        {empty ? (imported ? t.noneFound : t.opens) : t.writtenFrom}
      </p>

      {found === null ? (
        <div aria-hidden className="mt-8 grid gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ob-breathe h-16 rounded-2xl bg-ink/[0.05]" style={{ "--d": `${i * 0.15}s` } as React.CSSProperties} />
          ))}
        </div>
      ) : (
        !empty && <Found entries={found} />
      )}

      {empty && !imported && (
        <div className="mt-8">
          <label className="block text-[14px] font-medium">
            {t.tell}
            <span className="mt-0.5 block font-normal text-ink/70">{t.tellHint}</span>
            <textarea
              value={told}
              maxLength={20000}
              rows={4}
              disabled={telling}
              onChange={(e) => setTold(e.target.value)}
              placeholder={t.tellExample}
              className={`${input} min-h-28 resize-y font-normal leading-relaxed transition-opacity disabled:opacity-60`}
            />
          </label>
          <button type="button" onClick={tell} disabled={telling || !told.trim()} className={`${button} mt-3`}>
            {telling ? t.telling : t.tellGo}
          </button>
        </div>
      )}
      <fieldset className="mt-8">
        {!empty && <legend className="mb-3 text-[14px] font-medium text-ink/70">{t.atTop}</legend>}
        <div className="grid gap-4">
          {fields.map((f) => (
            <label key={f.k} className="block text-[14px] font-medium">
              {t.fields[f.k][0]}
              <input
                name={f.k}
                type={"type" in f ? f.type : "text"}
                value={v?.[f.k] ?? ""}
                disabled={!v}
                maxLength={f.max}
                autoComplete={f.autoComplete}
                placeholder={t.fields[f.k][1]}
                onChange={(e) => v && setV({ ...v, [f.k]: e.target.value })}
                className={`${input} font-normal transition-opacity disabled:opacity-60`}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {error && <FieldError id="review-error">{error}</FieldError>}

      {empty && (
        <p className="mt-6 text-[14px] text-ink/70">
          {t.or[0]}
          <Link
            href="/settings/experience"
            // leaving for Experience ends onboarding too: it isn't offered again on the next sign-in
            onClick={() => {
              clearOnboarding();
              markOnboarded();
            }}
            className="font-medium text-accent-text underline-offset-2 hover:underline"
          >
            {t.or[1]}
          </Link>
          {t.or[2]}
        </p>
      )}
      <Actions back="/onboarding/cv">
        {empty ? (
          <button type="submit" disabled={busy || !v} className={button}>
            {busy ? t.saving : t.toResumes}
          </button>
        ) : (
          <button type="submit" disabled={busy || !v || found === null} className={button}>
            {busy ? t.saving : t.next}
          </button>
        )}
      </Actions>
    </form>
  );
}

// the entries, one group per resume section; they land one after another, as if laid out on the page
function Found({ entries }: { entries: Experience[] }) {
  const lang = useLang();
  const t = text[lang];
  let n = 0;
  return (
    <div className="mt-8 grid gap-6">
      {kinds
        .filter((k) => entries.some((e) => e.type === k))
        .map((k) => {
          const title = t.groups[k];
          const Icon = icons[k];
          return (
            <section key={k} aria-label={title}>
              <h2 className="text-[14px] font-medium text-ink/70">{title}</h2>
              <ul className="mt-2 grid gap-2">
                {entries
                  .filter((e) => e.type === k)
                  .map((e) => {
                    const d = e.data;
                    const when = d.start ? dates(d.start, d.end, lang) : null;
                    return (
                      <li
                        key={e.public_id}
                        style={{ transitionDelay: `${n++ * 70}ms` }}
                        className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3.5 shadow-card transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
                      >
                        <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-ink/[0.05] text-ink/80">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[15px] font-medium leading-snug">{d.title}</span>
                          {(d.organization || when) && (
                            <span className="mt-0.5 block text-[14px] text-ink/70">
                              {d.organization}
                              {d.organization && when && ", "}
                              {when}
                            </span>
                          )}
                          {d.hard_skills.length > 0 && (
                            <span className="mt-2 flex flex-wrap gap-1">
                              {d.hard_skills.slice(0, 5).map((s) => (
                                <span key={s} className="rounded-full bg-ink/[0.04] px-2 py-0.5 text-[12px] text-ink/70">
                                  {s}
                                </span>
                              ))}
                              {d.hard_skills.length > 5 && <span className="px-1 py-0.5 text-[12px] text-ink/70">{t.more(d.hard_skills.length - 5)}</span>}
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            </section>
          );
        })}
    </div>
  );
}
