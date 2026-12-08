import { useEffect, useRef, useState, type FormEvent } from "react";
import { capture, type Captured } from "./capture";
import { Mark } from "../../frontend/app/logo";
import nubank from "../../frontend/public/logos/nubank.svg";
import resumePdf from "../../frontend/public/resumes/classic.pdf?url";
import resumePng from "../../frontend/public/resumes/classic.png";

// The job is read from the open LinkedIn tab (capture.ts); nothing calls the API yet: the "tailoring" is a timer and
// the resume is the landing page's real render. ?state= in popup.html opens a screen on the demo job while designing
// (npm run dev, outside the extension): job, none, signed-out, working, saved, result.
type Screen = "job" | "none" | "signed-out" | "working" | "saved" | "result";
type Job = Omit<Captured, "html"> & { html?: string };
type Message = { from: "you" | "rayume"; text: string };

const SITE = "https://rayume.com";
const demo: Job = {
  title: "Software Engineer Intern",
  company: "Nubank",
  place: "São Paulo, hybrid",
  logo: nubank,
  url: "https://www.linkedin.com/jobs/view/demo",
  description:
    "You'll ship features in our mobile banking app with Kotlin and Clojure, pair with senior engineers every week, and own one service end to end by the end of the internship.\n\nWhat we look for\nStudents graduating in 2027 or 2028. Something you built on your own, in any language. Clear writing in pull requests and design docs. Comfort asking questions early.\n\nNice to have\nExperience with functional programming, mobile apps or distributed systems.",
};
const steps = (job: Job) => ["Reading the posting", "Picking your strongest projects", `Rewriting bullets for ${job.company}`, "Compiling the PDF"];
const replies = ["Done. Your summary is two lines now.", "Done. Kotlin and Clojure lead your skills.", "Done. The Trilha bullet leads with the 40% drop in load time."];

// the app's class strings (frontend/app/resumes/shared.tsx), so the popup reads as Rayume
const primary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent-deep px-5 py-3 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97]";
const secondary =
  "inline-flex items-center justify-center rounded-full px-5 py-3 text-[15px] font-medium text-ink/80 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25 active:scale-[0.97]";
const heading = "font-serif text-[1.65rem] leading-[1.05] tracking-[-0.02em]";
const sheet = "overflow-hidden rounded-xl bg-white ring-1 ring-ink/10 shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)]";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Popup() {
  const designing = new URLSearchParams(location.search).get("state") as Screen | null;
  const [screen, setScreen] = useState<Screen | null>(designing);
  const [job, setJob] = useState<Job>(demo);

  // activeTab: clicking the toolbar icon grants this one tab, so the extension has no standing access to LinkedIn
  useEffect(() => {
    if (designing) return;
    (async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !/^https:\/\/www\.linkedin\.com\/jobs\//.test(tab.url ?? "")) return setScreen("none");
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: capture });
      const found = res?.result as Captured | null | undefined;
      if (!found) return setScreen("none");
      console.debug("[rayume] captured", found);
      setJob(found);
      setScreen("job");
    })().catch(() => setScreen("none"));
  }, [designing]);

  return (
    <div className="relative flex max-h-[600px] w-[400px] flex-col">
      <header className="flex shrink-0 items-center justify-between px-5 pt-4">
        <a href={SITE} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full">
          <Mark className="h-6 w-auto text-accent-deep" />
          <span className="font-serif text-xl tracking-[-0.02em]">Rayume</span>
        </a>
        {screen !== "signed-out" && (
          <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-medium text-on-ink transition hover:bg-ink/85">
            My jobs
          </a>
        )}
      </header>

      {screen === "job" && <JobScreen job={job} onSave={() => setScreen("saved")} onTailor={() => setScreen("working")} />}
      {screen === "none" && <NoJob />}
      {screen === "signed-out" && <SignedOut />}
      {screen === "working" && <Working job={job} onDone={() => setScreen("result")} />}
      {screen === "saved" && <Saved job={job} onTailor={() => setScreen("working")} />}
      {screen === "result" && <Result job={job} />}
    </div>
  );
}

// LinkedIn's image, shown from its URL and never sent to the API; the company's initial when there's none
function Logo({ job, size = "size-11" }: { job: Job; size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-ink/10`}>
      {job.logo ? <img src={job.logo} alt="" className={job.logo === demo.logo ? "w-1/2" : "size-full object-cover"} /> : <span className="font-serif text-lg text-ink/60">{job.company.charAt(0)}</span>}
    </span>
  );
}

// the job in one line, kept on top while Rayume works and on the result
function JobRow({ job }: { job: Job }) {
  return (
    <div className="flex items-center gap-3">
      <Logo job={job} size="size-9" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{job.title}</p>
        <p className="truncate text-[13px] text-ink/60">{job.company}</p>
      </div>
    </div>
  );
}

// Everything Rayume picked up from the listing, shown before anything is saved: hidden text on the page can't
// ride along unseen (docs/security/README.md, prompt injection).
function JobScreen({ job, onSave, onTailor }: { job: Job; onSave: () => void; onTailor: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <main className="flex min-h-0 flex-col px-5 pb-5 pt-4">
      <article className="flex min-h-0 flex-col rounded-[26px] bg-white p-5 shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)]">
        <div className="flex items-start gap-3">
          <Logo job={job} />
          <div className="min-w-0">
            <h1 className="font-serif text-[1.35rem] leading-[1.1] tracking-[-0.02em]">{job.title}</h1>
            <p className="mt-1 text-sm text-ink/60">
              {[job.company, job.place].filter(Boolean).join(", ")}
            </p>
          </div>
        </div>

        <div className={`relative mt-4 min-h-0 ${open ? "overflow-y-auto [scrollbar-width:thin]" : "max-h-32 overflow-hidden"}`}>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink/75">{job.description}</p>
          {!open && <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-white" />}
        </div>
        <div className="mt-3 flex items-center justify-between text-[13px] font-medium">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded-full text-accent-text hover:underline">
            {open ? "Show less" : "Show the full description"}
          </button>
          <a href={job.url} target="_blank" rel="noreferrer" className="rounded-full text-ink/60 hover:text-ink">
            Open on LinkedIn
          </a>
        </div>
      </article>

      <div className="mt-4 grid shrink-0 grid-cols-[auto_1fr] gap-2.5">
        <button type="button" onClick={onSave} className={secondary}>
          Save for later
        </button>
        <button type="button" onClick={onTailor} className={primary}>
          Tailor my resume
        </button>
      </div>
    </main>
  );
}

function NoJob() {
  return (
    <main className="px-5 pb-5 pt-5">
      <h1 className={heading}>Open a job on LinkedIn</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">Open the extension on a job listing and Rayume picks up the title, company and description for you.</p>
      <a href="https://www.linkedin.com/jobs/" target="_blank" rel="noreferrer" className={`${primary} mt-5 w-full`}>
        Find jobs on LinkedIn
      </a>
    </main>
  );
}

function SignedOut() {
  return (
    <main className="px-5 pb-5 pt-5">
      <h1 className={heading}>Sign in to save jobs</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">Save a LinkedIn job in one click, then tailor your resume to it.</p>
      <div className="mt-5 grid gap-2.5">
        <a href={`${SITE}/login`} target="_blank" rel="noreferrer" className={primary}>
          Sign in
        </a>
        <a href={`${SITE}/signup`} target="_blank" rel="noreferrer" className={secondary}>
          Create an account
        </a>
      </div>
    </main>
  );
}

// The resume under frosted glass while a band of light runs down it, and the current step shimmering below, the
// way a chatbot shows it's thinking. Reduced motion: no band, the step text holds still.
function Working({ job, onDone }: { job: Job; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const lines = steps(job);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => s + 1), reduced() ? 600 : 1300);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (step >= lines.length) onDone();
  }, [step, lines.length, onDone]);

  return (
    <main className="flex flex-col px-5 pb-5 pt-4">
      <JobRow job={job} />
      <div className={`${sheet} relative mt-4 h-[380px]`}>
        <img src={resumePng} alt="" className="w-full scale-[1.02] opacity-50 blur-[5px]" />
        <span aria-hidden className="absolute inset-x-0 top-0 h-1/3 animate-scan bg-linear-to-b from-transparent via-accent/20 to-transparent motion-reduce:hidden" />
      </div>
      <p role="status" className="mt-4 flex items-center gap-2 text-[15px] font-medium">
        <Mark className="h-4 w-auto shrink-0 text-accent-deep" />
        <span key={step} className="shimmer text-ink/45 transition-opacity duration-300 starting:opacity-0">
          {lines[Math.min(step, lines.length - 1)]}
        </span>
      </p>
    </main>
  );
}

function Saved({ job, onTailor }: { job: Job; onTailor: () => void }) {
  return (
    <main className="px-5 pb-5 pt-4">
      <JobRow job={job} />
      <span className="mt-6 grid size-10 place-items-center rounded-full bg-success/15">
        <svg aria-hidden viewBox="0 0 16 16" className="size-5 text-success">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h1 className={`${heading} mt-4`}>Saved to your jobs</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">It's in My jobs whenever you want to tailor your resume to it.</p>
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-2.5">
        <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className={secondary}>
          Open my jobs
        </a>
        <button type="button" onClick={onTailor} className={primary}>
          Tailor it now
        </button>
      </div>
    </main>
  );
}

// The tailored resume: a preview that opens full size, the download, and a chat to ask for changes. Each change
// redraws the page from blurred to sharp, so it's clear something happened.
function Result({ job }: { job: Job }) {
  const [messages, setMessages] = useState<Message[]>([
    { from: "rayume", text: `Tailored to ${job.title} at ${job.company}. Kotlin moved to the top of your skills, and two bullets now lead with mobile work.` },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [preview, setPreview] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // braces: scrollIntoView returns a Promise in newer Chrome, and an effect may only return its clean-up
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "end" });
  }, [messages, busy]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setMessages((m) => [...m, { from: "you", text }]);
    setDraft("");
    setBusy(true);
    setTimeout(() => {
      setMessages((m) => [...m, { from: "rayume", text: replies[m.length % replies.length] }]);
      setVersion((v) => v + 1);
      setBusy(false);
    }, 1800);
  };

  return (
    <main className="flex h-[548px] flex-col px-5 pb-4 pt-4">
      <div className="flex shrink-0 gap-4">
        <button type="button" onClick={() => setPreview(true)} aria-label="Preview the resume" className={`${sheet} group relative h-[168px] w-[130px] shrink-0 cursor-zoom-in`}>
          <img key={version} src={resumePng} alt="" className={`w-full transition-[filter,opacity] duration-700 starting:opacity-50 starting:blur-[5px] ${busy ? "opacity-50 blur-[3px]" : ""}`} />
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-ink/80 py-1 text-xs font-medium text-on-ink opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            Preview
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <JobRow job={job} />
          <div className="mt-auto grid gap-2">
            <a href={resumePdf} download={`Resume - ${job.company}.pdf`} className={`${primary} py-2.5`}>
              Download PDF
            </a>
            <button type="button" onClick={() => setPreview(true)} className={`${secondary} py-2.5`}>
              Preview
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto border-t border-ink/10 pt-4 [scrollbar-width:thin]" aria-live="polite">
        <div className="grid gap-3">
          {messages.map((m, i) =>
            m.from === "you" ? (
              <p key={i} className="ml-auto max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-sm text-on-ink">
                {m.text}
              </p>
            ) : (
              <p key={i} className="flex max-w-[92%] gap-2 text-sm leading-relaxed text-ink/80">
                <Mark className="mt-1 h-3.5 w-auto shrink-0 text-accent-deep" />
                {m.text}
              </p>
            ),
          )}
          {busy && (
            <p className="flex items-center gap-2 text-sm font-medium">
              <Mark className="h-3.5 w-auto shrink-0 text-accent-deep" />
              <span className="shimmer text-ink/45">Updating your resume</span>
            </p>
          )}
          <div ref={end} />
        </div>
      </div>

      <form onSubmit={send} className="mt-3 flex shrink-0 items-center gap-2 rounded-full bg-surface p-1.5 pl-4 ring-1 ring-ink/10 transition focus-within:ring-2 focus-within:ring-accent-text">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask for a change"
          aria-label="Ask for a change"
          className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-ink/40 focus:outline-none"
        />
        <button type="submit" disabled={!draft.trim() || busy} aria-label="Send" className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-deep text-white transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.94] disabled:bg-ink/15">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4">
            <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>

      {preview && <Preview job={job} onClose={() => setPreview(false)} />}
    </main>
  );
}

// the page at full width over the popup; Escape or Close returns to the chat
function Preview({ job, onClose }: { job: Job; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal aria-label="Resume preview" className="absolute inset-0 z-10 flex flex-col bg-paper transition-opacity duration-200 starting:opacity-0">
      <div className="flex shrink-0 items-center justify-between px-5 py-3">
        <span className="text-sm font-medium">Resume for {job.company}</span>
        <div className="flex gap-2">
          <a href={resumePdf} download={`Resume - ${job.company}.pdf`} className="rounded-full bg-accent-deep px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))]">
            Download
          </a>
          <button ref={close} type="button" onClick={onClose} className="rounded-full px-3.5 py-1.5 text-[13px] font-medium text-ink/80 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25">
            Close
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 [scrollbar-width:thin]">
        <img src={resumePng} alt={`Your resume tailored to ${job.title} at ${job.company}`} className={`${sheet} w-full`} />
      </div>
    </div>
  );
}
