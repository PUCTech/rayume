"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Medal as Award, Briefcase, GitBranch as FolderGit2, GraduationCap, HandHeart as HeartHandshake, type Icon as LucideIcon } from "@/components/icons";
import { ApiError, authed, type User } from "@/lib/auth";
import { kinds, listExperiences, type Experience, type Kind } from "@/lib/experiences";
import { FieldError, input } from "../../(auth)/form";
import { serif } from "../../resumes/shared";
import { dates } from "../../resumes/tex";
import { Actions, heading, lede, next as button } from "../shell";
import { clearOnboarding, readOnboarding } from "../store";

// PATCH /me's limits (docs/backend/endpoints/users.md)
const fields = [
  { k: "profession", label: "What you do", max: 100, autoComplete: "organization-title", placeholder: "CS student, Backend Developer" },
  { k: "phone", label: "Phone", max: 30, autoComplete: "tel", type: "tel", placeholder: "+55 11 99999-0000" },
  { k: "address", label: "City", max: 200, autoComplete: "address-level2", placeholder: "São Paulo, Brazil" },
] as const;
type Values = Record<(typeof fields)[number]["k"], string>;

// the resume's own section names, in its order (settings/experience uses the same ones)
const groups: Record<Kind, { title: string; icon: LucideIcon }> = {
  professional: { title: "Experience", icon: Briefcase },
  education: { title: "Education", icon: GraduationCap },
  project: { title: "Projects", icon: FolderGit2 },
  certification: { title: "Certifications", icon: Award },
  volunteering: { title: "Volunteering", icon: HeartHandshake },
};

// The second step, the import's result to check: the entries the AI found in the CV, grouped as a resume groups
// them, and the details at the top of every resume (already filled from the CV where it had them), saved with
// PATCH /me. With no entries there's nothing to write a resume from, so onboarding ends here, on /resumes.
export function Review() {
  const router = useRouter();
  // null until loaded: saving before then would send empty fields and clear what the CV filled in
  const [v, setV] = useState<Values | null>(null);
  const [found, setFound] = useState<Experience[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imported] = useState(() => !!readOnboarding().imported);

  // GET /me, not the cached session: the CV step's import just changed the profile
  useEffect(() => {
    authed<User>("GET", "/me").then(
      (u) => setV({ profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "" }),
      // failing, the form stays locked rather than save blanks over the profile
      () => setError("We couldn't load your details. Reload, or skip this for now."),
    );
    listExperiences().then(setFound, () => setFound([]));
  }, []);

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
      } else router.push("/onboarding/template");
    } catch (err) {
      setBusy(false);
      setError(err instanceof ApiError && err.status === 422 ? "Check your details and try again." : "We couldn't save that. Try again in a moment.");
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>{found === null ? "What we found" : empty ? "The top of your resume" : "Here's what we found"}</h1>
      <p className={lede}>
        {empty
          ? imported
            ? "Rayume found no jobs, projects or schools in that. Add them in Experience once you're in, or go back and paste more."
            : "Every resume opens with these. Then add your jobs, projects and schools in Experience, and Rayume writes from them."
          : "Every resume is written from this. Check it now; you can change any of it later."}
      </p>

      {found === null ? (
        <div aria-hidden className="mt-7 grid gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ob-breathe h-14 rounded-2xl bg-ink/5" style={{ "--d": `${i * 0.15}s` } as React.CSSProperties} />
          ))}
        </div>
      ) : (
        !empty && <Found entries={found} />
      )}

      <fieldset className="mt-7">
        {!empty && <legend className="mb-3 text-sm font-medium text-ink/60">At the top</legend>}
        <div className="grid gap-4">
          {fields.map((f) => (
            <label key={f.k} className="block text-sm font-medium">
              {f.label}
              <input
                name={f.k}
                type={"type" in f ? f.type : "text"}
                value={v?.[f.k] ?? ""}
                disabled={!v}
                maxLength={f.max}
                autoComplete={f.autoComplete}
                placeholder={f.placeholder}
                onChange={(e) => v && setV({ ...v, [f.k]: e.target.value })}
                className={`${input} font-normal transition-opacity disabled:opacity-60`}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {error && <FieldError id="review-error">{error}</FieldError>}

      <Actions back="/onboarding/cv">
        {empty ? (
          <button type="submit" disabled={busy || !v} className={button}>
            {busy ? "Saving…" : "Go to your resumes"}
          </button>
        ) : (
          <button type="submit" disabled={busy || !v || found === null} className={button}>
            {busy ? "Saving…" : "Continue"}
          </button>
        )}
      </Actions>
      {empty && (
        <p className="pt-3 text-center text-sm text-ink/60">
          Or <Link href="/settings/experience" className="font-medium text-accent-text underline-offset-2 hover:underline">add your experience now</Link>.
        </p>
      )}
    </form>
  );
}

// the entries, one group per resume section; they land one after another, as if laid out on the page
function Found({ entries }: { entries: Experience[] }) {
  let n = 0;
  return (
    <div className="mt-7 grid gap-6">
      {kinds
        .filter((k) => entries.some((e) => e.type === k))
        .map((k) => {
          const { title, icon: Icon } = groups[k];
          return (
            <section key={k} aria-label={title}>
              <h2 className="text-sm font-medium text-ink/60">{title}</h2>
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
                        className="flex items-start gap-3 rounded-2xl bg-mist/70 px-3.5 py-3 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-2 starting:opacity-0 lg:bg-paper"
                      >
                        <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface text-accent-text shadow-[0_1px_2px_rgb(22_27_34/0.08)]">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[15px] font-medium leading-snug">{d.title}</span>
                          {(d.organization || when) && (
                            <span className="mt-0.5 block text-sm text-ink/60">
                              {d.organization}
                              {d.organization && when && ", "}
                              {when}
                            </span>
                          )}
                          {d.hard_skills.length > 0 && (
                            <span className="mt-2 flex flex-wrap gap-1">
                              {d.hard_skills.slice(0, 5).map((s) => (
                                <span key={s} className="rounded-full bg-surface px-2 py-0.5 text-xs text-ink/70 ring-1 ring-ink/5">
                                  {s}
                                </span>
                              ))}
                              {d.hard_skills.length > 5 && <span className="px-1 py-0.5 text-xs text-ink/55">and {d.hard_skills.length - 5} more</span>}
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
