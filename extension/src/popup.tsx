import { useId, useState, type FormEvent } from "react";
import { Mark } from "../../frontend/app/logo";

// Appearance only: nothing reads the page or calls the API yet. The capture below is demo data, and ?state= in
// popup.html picks a screen while designing (signed-out, review, empty, saved, error).
type Screen = "signed-out" | "review" | "empty" | "saved" | "error";
type Job = { title: string; company: string; url?: string; description: string };

const SITE = "https://rayume.com";
const demo: Job = {
  title: "Software Engineer Intern",
  company: "Nubank",
  url: "https://boards.greenhouse.io/nubank/jobs/demo",
  description:
    "You'll ship features in our mobile banking app with Kotlin and Clojure, pair with senior engineers every week, and own one service end to end by the end of the internship.\n\nWe look for students graduating in 2027 who have built something on their own, write clear code, and like explaining their decisions.",
};

// the app's class strings (frontend/app/(auth)/form.tsx, resumes/shared.tsx), so the popup reads as Rayume
const input =
  "mt-1.5 w-full rounded-2xl bg-surface px-4 py-2.5 text-[15px] ring-1 ring-ink/10 transition placeholder:text-ink/40 hover:ring-ink/20 focus:outline-none focus:ring-2 focus:ring-accent-text aria-invalid:ring-2 aria-invalid:ring-error";
const primary =
  "inline-flex w-full items-center justify-center rounded-full bg-accent-deep px-5 py-3 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] disabled:opacity-60";
const secondary =
  "inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-[15px] font-medium text-ink/80 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25 active:scale-[0.97]";
const heading = "font-serif text-[1.65rem] leading-[1.05] tracking-[-0.02em]";

const host = (url?: string) => {
  try {
    return new URL(url ?? "").hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

export function Popup() {
  const start = new URLSearchParams(location.search).get("state") as Screen | null;
  const [screen, setScreen] = useState<Screen>(start ?? "review");
  const [job, setJob] = useState<Job>(start === "empty" ? { title: "", company: "", description: "" } : demo);

  return (
    <div className="flex w-[380px] flex-col">
      <header className="flex items-center justify-between px-5 pt-4">
        <a href={SITE} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full">
          <Mark className="h-6 w-auto text-accent-deep" />
          <span className="font-serif text-xl tracking-[-0.02em]">Rayume</span>
        </a>
        {(screen === "review" || screen === "empty" || screen === "error") && (
          <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-medium text-on-ink transition hover:bg-ink/85">
            My jobs
          </a>
        )}
      </header>

      <main className="px-5 pb-5 pt-4">
        {screen === "signed-out" && <SignedOut />}
        {screen === "saved" && <Saved job={job} />}
        {(screen === "review" || screen === "empty" || screen === "error") && (
          <Review job={job} empty={screen === "empty"} failed={screen === "error"} onSave={(j) => (setJob(j), setScreen("saved"))} />
        )}
      </main>
    </div>
  );
}

function SignedOut() {
  return (
    <div>
      <h1 className={heading}>Sign in to save jobs</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">Save a posting from any site in one click, then tailor your resume to it.</p>
      <div className="mt-5 grid gap-2.5">
        <a href={`${SITE}/login`} target="_blank" rel="noreferrer" className={primary}>
          Sign in
        </a>
        <a href={`${SITE}/signup`} target="_blank" rel="noreferrer" className={secondary}>
          Create an account
        </a>
      </div>
    </div>
  );
}

// What was captured, shown before anything is sent: hidden text on the page can't ride along unseen
// (docs/security/README.md, prompt injection). Every field stays editable.
function Review({ job, empty, failed, onSave }: { job: Job; empty: boolean; failed: boolean; onSave: (j: Job) => void }) {
  const [v, setV] = useState(job);
  const [missing, setMissing] = useState<Partial<Record<keyof Job, boolean>>>({});
  const id = useId();
  const from = host(v.url);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = { title: !v.title.trim(), company: !v.company.trim(), description: !v.description.trim() };
    setMissing(found);
    if (!Object.values(found).some(Boolean)) onSave(v);
  };
  const bind = (k: "title" | "company" | "description") => ({
    value: v[k],
    "aria-invalid": !!missing[k],
    onChange: (e: { target: { value: string } }) => {
      setV((o) => ({ ...o, [k]: e.target.value }));
      setMissing((o) => ({ ...o, [k]: false }));
    },
  });

  return (
    <form onSubmit={submit} noValidate>
      <h1 className={heading}>{empty ? "No job found on this page" : "Save this job"}</h1>
      <p className="mt-1.5 text-sm text-ink/60">{empty ? "Paste it here instead." : from ? `From ${from}. Check it before saving.` : "Check it before saving."}</p>

      {failed && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-error/15 px-4 py-3 text-sm font-medium text-error-text">
          <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0">
            <circle cx="8" cy="8" r="8" className="fill-error" />
            <path d="M8 4.5v4M8 11h.01" stroke="white" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          Couldn't save it. Try again in a moment.
        </p>
      )}

      <div className="mt-4 grid gap-3.5">
        <label className="block">
          <span className="text-sm font-medium">Job title</span>
          <input {...bind("title")} autoComplete="off" className={input} aria-describedby={missing.title ? `${id}-t` : undefined} />
          {missing.title && <Missing id={`${id}-t`}>Enter the job title.</Missing>}
        </label>
        <label className="block">
          <span className="text-sm font-medium">Company</span>
          <input {...bind("company")} autoComplete="organization" className={input} aria-describedby={missing.company ? `${id}-c` : undefined} />
          {missing.company && <Missing id={`${id}-c`}>Enter the company.</Missing>}
        </label>
        <label className="block">
          <span className="text-sm font-medium">Description</span>
          <textarea
            {...bind("description")}
            rows={6}
            className={`${input} block h-28 resize-none leading-relaxed [scrollbar-width:thin]`}
            aria-describedby={missing.description ? `${id}-d` : undefined}
          />
          {missing.description && <Missing id={`${id}-d`}>Paste the job description.</Missing>}
        </label>
      </div>

      <button type="submit" className={`${primary} mt-5`}>
        Save job
      </button>
    </form>
  );
}

function Missing({ id, children }: { id: string; children: string }) {
  return (
    <span id={id} role="alert" className="mt-1.5 block text-xs font-medium text-error-text">
      {children}
    </span>
  );
}

function Saved({ job }: { job: Job }) {
  return (
    <div>
      <span className="grid size-10 place-items-center rounded-full bg-success/15">
        <svg aria-hidden viewBox="0 0 16 16" className="size-5 text-success">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h1 className={`${heading} mt-4`}>Saved to your jobs</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">
        {job.title} at {job.company}. Tailor your resume to it now, or later from your jobs.
      </p>
      <div className="mt-5 grid gap-2.5">
        <a href={`${SITE}/resumes`} target="_blank" rel="noreferrer" className={primary}>
          Tailor my resume
        </a>
        <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className={secondary}>
          Open my jobs
        </a>
      </div>
    </div>
  );
}
