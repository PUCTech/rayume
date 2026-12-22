"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Medal as Award, Briefcase, GitBranch as FolderGit2, GraduationCap, HandHeart as HeartHandshake, type Icon as LucideIcon } from "@/components/icons";
import { ApiError, authed, type User } from "@/lib/auth";
import { kinds, listExperiences, type Experience, type Kind } from "@/lib/experiences";
import { FieldError, input } from "../../(auth)/form";
import { dates } from "../../resumes/tex";
import { Actions, heading, lede, next as button } from "../shell";
import { clearOnboarding, readOnboarding } from "../store";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { CareerFields, type Career } from "../../career";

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
    opens: "Every resume opens with these. Then add your jobs, projects and schools in Experience, and Rayume writes from them.",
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
    opens: "Todo currículo começa com isto. Depois adicione seus empregos, projetos e estudos em Experiência, e o Rayume escreve a partir deles.",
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
// PATCH /me. With no entries there's nothing to write a resume from, so onboarding ends here, on /resumes.
export function Review() {
  const router = useRouter();
  const t = text[useLang()];
  // null until loaded: saving before then would send empty fields and clear what the CV filled in
  const [v, setV] = useState<Values | null>(null);
  const [career, setCareer] = useState<Career>({ career_stage: null, target_role: "" });
  const [found, setFound] = useState<Experience[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imported] = useState(() => !!readOnboarding().imported);

  // GET /me, not the cached session: the CV step's import just changed the profile
  useEffect(() => {
    authed<User>("GET", "/me").then(
      (u) => {
        setV({ profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "" });
        setCareer({ career_stage: u.career_stage, target_role: u.target_role ?? "" });
      },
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
      await authed("PATCH", "/me", { ...Object.fromEntries(Object.entries(v).map(([k, s]) => [k, s.trim() || null])), career_stage: career.career_stage, target_role: career.target_role.trim() || null, ...(empty && { onboarded: true }) });
      if (empty) {
        clearOnboarding();
        router.push("/resumes");
      } else router.push("/onboarding/template");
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
      <div className="mt-8 border-t border-ink/10 pt-7">
        <CareerFields v={career} onChange={setCareer} disabled={!v} />
      </div>
      {error && <FieldError id="review-error">{error}</FieldError>}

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
      {empty && (
        <p className="-mt-3 pb-6 text-[14px] text-ink/70">
          {t.or[0]}
          <Link href="/settings/experience" className="font-medium text-accent-text underline-offset-2 hover:underline">
            {t.or[1]}
          </Link>
          {t.or[2]}
        </p>
      )}
    </form>
  );
}

// the entries, one group per resume section; they land one after another, as if laid out on the page
function Found({ entries }: { entries: Experience[] }) {
  const t = text[useLang()];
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
                    const when = d.start ? dates(d.start, d.end) : null;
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
