import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Mark } from "../../frontend/app/[lang]/logo";
import resumePng from "../../frontend/public/resumes/classic.png";
import pool from "./pool.jpg";
import { capture } from "./capture";
import { guessLang, text } from "./i18n";
import { keyFor, REPO, send, SITE, STALE, type Change, type Entry, type Job, type Me, type Session } from "./state";
import { ArrowLeft, ArrowUp, Briefcase, CheckCircle, Gear, WarningCircle } from "./icons";
import { Thumb } from "./thumb";

// The popup shows the open LinkedIn job and whatever the service worker (background.ts) is doing with it, from
// chrome.storage.local. It never calls the API itself: closing it mid-tailoring loses nothing.

// the site's class strings (frontend/components/site/layout.tsx, docs/design/SYSTEM.md), so the popup reads as Rayume
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent-deep px-5 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(22_27_34/0.18)] transition duration-200 hover:-translate-y-px hover:bg-accent-hover active:scale-[0.98] disabled:opacity-60";
const secondary =
  "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-surface px-5 text-[15px] font-medium text-ink shadow-card transition duration-200 hover:-translate-y-px active:scale-[0.98] disabled:opacity-60";
const heading = "font-serif text-[1.75rem] leading-[1.04] tracking-[-0.025em]";
const sheet = "overflow-hidden rounded-xl bg-surface shadow-card";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const tab = (url: string) => chrome.tabs.create({ url });
// the same screens in the side panel (panel.html, Settings → Extension): its full size, following the tab you're on
const panel = location.pathname.endsWith("/panel.html");

// set by each read: a LinkedIn job page is worth waiting for, any other page that shows no job is answered at once
let waitLonger = false;
// activeTab: clicking the toolbar icon grants the open tab, so the extension has no standing access to most sites
async function readTab(): Promise<Job | null> {
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!t?.id || !/^https?:\/\//.test(t.url ?? "")) return null;
  waitLonger = /linkedin\.com\/jobs|[?&]currentJobId=/.test(t.url ?? "");
  const [res] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: capture });
  const found = res?.result;
  if (!found) return null;
  console.debug("[rayume] captured", found); // the raw html stops here: it's never stored or sent
  const { html: _html, ...rest } = found;
  return rest;
}
// the words in the account's language (GET /me), the browser's until it's known
const Words = createContext(text[guessLang()]);
const useT = () => useContext(Words);

export function Popup() {
  const [job, setJob] = useState<Job | null>(); // undefined while reading the tab, null when it shows no job
  const [signedIn, setSignedIn] = useState<boolean>();
  const [noExperience, setNoExperience] = useState(false);
  const [me, setMe] = useState<Me>();
  const [stored, setEntry] = useState<Entry>();
  const entry = stored?.user === me?.public_id ? stored : undefined; // another account's work on this browser stays hidden
  // the side panel's async mode: tailor one job, open another, and come back to any of them from This session
  const [listing, setListing] = useState(false);
  const [pinned, setPinned] = useState<string>(); // a job opened from the list, not the tab's
  const session = useSession(me?.public_id);
  const tabKey = job ? keyFor(job) : "";
  const key = pinned ?? tabKey;
  const shown = pinned ? entry?.job : job;
  const lastTab = useRef("");
  const lastText = useRef(""); // the last job's description, to tell a LinkedIn pane that hasn't switched yet

  // opening the popup reads whatever the toolbar badge announced
  useEffect(() => void chrome.action.setBadgeText({ text: "" }), [stored?.phase]);

  // The popup reads the tab once. The side panel stays open, so it reads it again on a tab switch or a new page (with
  // access on the job sites the pill runs on; elsewhere only the tab the toolbar icon was clicked on).
  useEffect(() => {
    let run = 0;
    // LinkedIn's job pane lands a beat after its URL changes (and a page may still be loading when the popup opens):
    // read again soon and often, about 6 s in all, instead of making the first miss cost seconds
    const waits = [0, 200, 250, 300, 400, 500, 700, 900, 1200, 1500];
    const read = async () => {
      const mine = ++run;
      for (const [i, wait] of waits.entries()) {
        await new Promise((r) => setTimeout(r, wait));
        if (mine !== run) return;
        let found = await readTab().catch(() => null);
        if (mine !== run) return;
        // a new job's address over the last job's text: the pane hasn't switched yet
        if (found && keyFor(found) !== lastTab.current && found.description === lastText.current && i < waits.length - 1) found = null;
        if (!found && (waitLonger ? i < waits.length - 1 : i < 2)) continue;
        if (found) lastText.current = found.description;
        // a different job on the page wins over the list or a job picked from it
        const next = found ? keyFor(found) : "";
        if (next && next !== lastTab.current) (setPinned(undefined), setListing(false));
        lastTab.current = next;
        return setJob(found);
      }
    };
    void read();
    const onUpdated: Parameters<typeof chrome.tabs.onUpdated.addListener>[0] = (_id, change, t) => {
      if (!t.active || !(change.url || change.status === "complete")) return;
      if (change.url) setJob(undefined); // a new page: say so at once, the old job isn't this one
      void read();
    };
    const onActivated = () => (setJob(undefined), void read());
    if (panel) {
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.onActivated.addListener(onActivated);
    }
    send<Session>({ type: "session" }).then((s) => {
      setSignedIn(s.signedIn);
      setNoExperience(s.hasExperience === false);
      setMe(s.me);
    });
    return () => {
      run++;
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.tabs.onActivated.removeListener(onActivated);
    };
  }, []);

  // the job's progress, live: the worker writes it, even while the popup was closed
  useEffect(() => {
    if (!key) return;
    chrome.storage.local.get(key).then((all) => setEntry(all[key] as Entry | undefined));
    const listen = (changes: Record<string, chrome.storage.StorageChange>) => key in changes && setEntry(changes[key].newValue as Entry | undefined);
    chrome.storage.local.onChanged.addListener(listen);
    return () => chrome.storage.local.onChanged.removeListener(listen);
  }, [key]);

  useEffect(() => {
    if (entry?.error === "signed_out") setSignedIn(false);
  }, [entry?.error]);

  return (
    <Words.Provider value={text[me?.language ?? guessLang()]}>
    <div className={`relative flex flex-col ${panel ? "h-screen w-full" : "max-h-[600px] w-[600px]"}`}>
      <Banner signedIn={signedIn} me={signedIn ? me : undefined} onSignOut={() => send({ type: "logout" }).then(() => (setSignedIn(false), setMe(undefined)))} />
      <main className={`relative -mt-6 flex min-h-0 flex-1 flex-col rounded-t-[24px] bg-paper shadow-[0_-1px_0_color-mix(in_oklab,var(--color-ink)_6%,transparent)] ${panel ? "px-4 pb-4 pt-3" : "px-5 pb-5 pt-5"}`}>
        {/* always there in the panel, so it's found before the first job, not only after */}
        {panel && signedIn && !listing && (
          <SessionBar working={session.filter(([, e]) => isWorking(e)).length} count={session.length} onOpen={() => setListing(true)} />
        )}
        {panel && signedIn && listing ? (
          <SessionList
            entries={session}
            current={tabKey}
            onBack={() => (setListing(false), setPinned(undefined))}
            onPick={(k) => (setPinned(k === tabKey ? undefined : k), setListing(false))}
          />
        ) : !pinned && (job === undefined || (job && signedIn === undefined)) ? (
          <JobSkeleton label={text[me?.language ?? guessLang()].reading} />
        ) : !shown ? (
          !pinned && <NoJob /> // a picked job's entry is still loading: nothing, not No job

        ) : !signedIn ? (
          <SignedOut job={shown} />
        ) : (
          <Flow job={shown} entry={entry} jobKey={key} noExperience={noExperience} me={me} />
        )}
        <Footer page={shown?.url} lang={me?.language ?? guessLang()} />
      </main>
    </div>
    </Words.Provider>
  );
}

// the landing's water (frontend/app/[lang]/(home)/backdrop.tsx): a still of the baby-blue pool, the controls in light
// glass with ink text, the paper sheet rising over it
function Banner({ signedIn, me, onSignOut }: { signedIn?: boolean; me?: Me; onSignOut: () => void }) {
  const t = useT();
  return (
    // no z-index or overflow here: the account menu (z-20) has to land over the paper sheet below
    <header className={`relative shrink-0 bg-pool ${panel ? "h-[96px]" : "h-[116px]"}`}>
      <img src={pool} alt="" className="absolute inset-0 size-full object-cover" />
      <div className={`relative flex items-center justify-between px-4 ${panel ? "pt-2.5" : "pt-3.5"}`}>
        <a href={SITE} target="_blank" rel="noreferrer" aria-label={t.home} className="glass inline-flex h-11 items-center gap-2 rounded-full pl-3.5 pr-4 text-ink">
          <Mark className="h-5 w-auto" />
          <span className="font-serif text-[20px] leading-none max-[400px]:hidden">Rayume</span>
        </a>
        <div className="flex items-center gap-2">
          <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className="glass inline-flex h-11 items-center rounded-full px-4 text-[14px] font-medium text-ink">
            {t.myJobs}
          </a>
          {/* every extension setting lives on the site, on the account: this only opens that page */}
          {/* shown while sign-in is still unknown too, so My jobs doesn't slide when it's known */}
          {signedIn !== false && (
            <a href={`${SITE}/settings/extension`} target="_blank" rel="noreferrer" aria-label={t.settings} title={t.settings} className="glass grid size-11 place-items-center rounded-full text-ink">
              <Gear aria-hidden className="size-5" />
            </a>
          )}
          {me && <Account me={me} onSignOut={onSignOut} />}
          {/* while the worker says who's signed in: the avatar's place, so My jobs doesn't jump when it lands */}
          {signedIn !== false && !me && <span aria-hidden className="glass size-11 rounded-full" />}
          {signedIn === false && (
            <button type="button" onClick={() => tab(`${SITE}/login`)} className="glass inline-flex h-11 items-center rounded-full px-4 text-[14px] font-medium text-ink">
              {t.signIn}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function Avatar({ me, className }: { me: Me; className: string }) {
  const [broken, setBroken] = useState(false);
  return me.picture_url && !broken ? (
    <img src={me.picture_url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`${className} rounded-full object-cover`} />
  ) : (
    <span aria-hidden className={`${className} grid place-items-center rounded-full bg-ink text-xs font-medium text-on-ink`}>
      {initials(me.name)}
    </span>
  );
}

// who's signed in, as on the site's app bar (frontend/app/[lang]/resumes/shared.tsx): the picture opens name, email and Sign out
function Account({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => (document.removeEventListener("pointerdown", close), document.removeEventListener("keydown", close));
  }, [open]);

  return (
    <div ref={root} className="relative z-20">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t.account(me.name)} className="glass grid size-11 place-items-center rounded-full p-1">
        <Avatar me={me} className="size-full" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-surface p-1.5 text-ink shadow-float">
          <div className="flex items-center gap-3 px-2.5 pb-3 pt-2">
            <Avatar me={me} className="size-9 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{me.name}</p>
              <p className="truncate text-xs text-ink/55">{me.email}</p>
            </div>
          </div>
          <div className="mx-1 mb-1 h-px bg-ink/10" />
          <button type="button" onClick={onSignOut} className="flex min-h-11 w-full items-center rounded-full px-2.5 text-left text-sm text-ink/80 hover:bg-ink/5 hover:text-ink">
            {t.signOut}
          </button>
        </div>
      )}
    </div>
  );
}

// Which screen a job is on. A phase older than STALE was cut off (the browser closed mid-call): fall back and say so.
function Flow({ job, entry, jobKey, noExperience, me }: { job: Job; entry?: Entry; jobKey: string; noExperience: boolean; me?: Me }) {
  const t = useT();
  const action = me?.preferences?.tailor_action ?? "ask"; // ?.: an API from before preferences existed
  const working = entry && ["saving", "tailoring", "changing"].includes(entry.phase);
  const stale = working && Date.now() - (entry.startedAt ?? 0) > STALE;
  const phase = !entry ? "idle" : stale ? (entry.phase === "changing" ? "ready" : entry.postingId ? "saved" : "idle") : entry.phase;
  // no experience: no Tailor button, the note says why. Checked on every open, so adding one brings Tailor back.
  const error = noExperience ? "no_experiences" : stale ? t.cutOff : entry?.error === "no_experiences" ? undefined : entry?.error;
  // Settings → Extension: "save" hides Tailor, "tailor" hides Save (unless Tailor can't run: no experience yet)
  const tailor = noExperience || action === "save" ? undefined : () => send({ type: "tailor", key: jobKey, job, template: me?.preferences?.template ?? "classic" });
  const save = tailor && action === "tailor" ? undefined : () => send({ type: "save", key: jobKey, job });

  if (phase === "tailoring") return <Working job={job} step={entry?.step} />;
  if ((phase === "ready" || phase === "changing") && entry) return <Result job={job} entry={entry} jobKey={jobKey} busy={phase === "changing"} error={error} />;
  if (phase === "saved") return <Saved job={job} onTailor={tailor} error={error} />;
  return <JobScreen job={job} saving={phase === "saving"} onSave={save} onTailor={tailor} error={error} />;
}

function Problem({ error }: { error?: string }) {
  const t = useT();
  if (!error || error === "signed_out") return null;
  return (
    // the site's error callout (frontend/app/[lang]/(auth)/form.tsx, Notice): the icon says it's an error, not the colour alone
    <p role="alert" className="mt-3 flex shrink-0 items-start gap-2 rounded-2xl bg-error/15 px-4 py-3 text-sm leading-relaxed text-error-text transition duration-300 motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
      <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
      <span>
      {error === "no_experiences" ? (
        <>
          {t.noExperience}{" "}
          <button type="button" onClick={() => tab(`${SITE}/settings/experience`)} className="rounded-full font-medium underline underline-offset-2">
            {t.addExperience}
          </button>
        </>
      ) : (
        error
      )}
      </span>
    </p>
  );
}

function Logo({ job, size = "size-11" }: { job: Job; size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-lg bg-surface shadow-card`}>
      {job.logo ? <img src={job.logo} alt="" className="size-full object-cover" /> : <span className="font-serif text-lg text-ink/60">{job.company.charAt(0)}</span>}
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

// the job card's bones while the tab is read, so the job lands in place instead of replacing a line of text
function JobSkeleton({ label }: { label: string }) {
  const bone = "rounded-full bg-ink/[0.07] animate-pulse motion-reduce:animate-none";
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="rounded-[20px] bg-surface p-5 shadow-card">
        <div className="flex items-start gap-3">
          <span className="size-11 shrink-0 animate-pulse rounded-lg bg-ink/[0.07] motion-reduce:animate-none" />
          <div className="flex-1 pt-1">
            <span className={`block h-4 w-3/4 ${bone}`} />
            <span className={`mt-2.5 block h-3 w-1/2 ${bone}`} />
          </div>
        </div>
        {["w-full", "w-11/12", "w-4/5", "w-2/3"].map((w) => (
          <span key={w} className={`mt-3 block h-3 ${w} ${bone} first-of-type:mt-5`} />
        ))}
      </div>
      <div aria-hidden className="mt-4 grid grid-cols-[2fr_3fr] gap-2.5">
        <span className={`h-11 ${bone}`} />
        <span className={`h-11 ${bone}`} />
      </div>
    </div>
  );
}

// Everything Rayume picked up from the listing, shown before anything is saved: hidden text on the page can't
// ride along unseen (docs/security/README.md, prompt injection).
function JobScreen({ job, saving, onSave, onTailor, error }: { job: Job; saving: boolean; onSave?: () => void; onTailor?: () => void; error?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // undefined while it's scored, null when there's none (signed out, a limit, the model failed)
  const [score, setScore] = useState<number | null>();
  useEffect(() => {
    let live = true;
    setScore(undefined);
    send<number | null>({ type: "score", job }).then((s) => live && setScore(s ?? null), () => live && setScore(null));
    return () => void (live = false);
  }, [job]);

  return (
    <>
      <article className="flex min-h-0 flex-col rounded-[20px] bg-surface p-5 shadow-card">
        <div className="flex items-start gap-3">
          <Logo job={job} />
          <div className="min-w-0">
            <h1 className="font-serif text-[1.3rem] leading-[1.12] tracking-[-0.02em]">{job.title}</h1>
            <p className="mt-1 text-sm text-ink/60">{[job.company, job.place].filter(Boolean).join(", ")}</p>
            {score === undefined ? (
              <span aria-hidden className="mt-2 block h-4 w-36 rounded-full bg-ink/[0.07] animate-pulse motion-reduce:animate-none" />
            ) : (
              score !== null && <p className="mt-1.5 text-[13px] font-medium tabular-nums text-accent-text motion-safe:animate-[rise_.3s_ease-out_both]">{t.fitLine(score)}</p>
            )}
          </div>
        </div>
        <div className={`relative mt-4 min-h-0 ${open ? `${panel ? "max-h-[45vh]" : "max-h-56"} overflow-y-auto [scrollbar-width:thin]` : `${panel ? "max-h-40" : "max-h-28"} overflow-hidden`}`}>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink/75">{job.description}</p>
          {!open && <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-white" />}
        </div>
        <div className="mt-3 flex items-center justify-between text-[13px] font-medium">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded-full text-accent-text hover:underline">
            {open ? t.showLess : t.showMore}
          </button>
          <a href={job.url} target="_blank" rel="noreferrer" className="rounded-full text-ink/60 hover:text-ink">
            {t.openListing}
          </a>
        </div>
      </article>
      <Problem error={error} />
      <div className={`mt-4 grid shrink-0 gap-2.5 ${onTailor && onSave ? "grid-cols-[auto_1fr]" : ""}`}>
        {onSave && (
          <button type="button" onClick={onSave} disabled={saving} className={onTailor ? secondary : primary}>
            {saving ? t.saving : t.saveForLater}
          </button>
        )}
        {onTailor && (
          <button type="button" onClick={onTailor} disabled={saving} className={primary}>
            {t.tailor}
          </button>
        )}
      </div>
    </>
  );
}

function NoJob() {
  const t = useT();
  return (
    <div className="pb-1">
      <h1 className={heading}>{t.noJobTitle}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{t.noJobBody}</p>
      <a href="https://www.linkedin.com/jobs/" target="_blank" rel="noreferrer" className={`${primary} mt-5 w-full`}>
        {t.findJobs}
      </a>
    </div>
  );
}

function SignedOut({ job }: { job: Job }) {
  const t = useT();
  return (
    <div>
      <JobRow job={job} />
      <h1 className={`${heading} mt-5`}>{t.signedOutTitle}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{t.signedOutBody}</p>
      <div className="mt-5 grid gap-2.5">
        <button type="button" onClick={() => tab(`${SITE}/login`)} className={primary}>
          {t.signIn}
        </button>
        <button type="button" onClick={() => tab(`${SITE}/signup`)} className={secondary}>
          {t.createAccount}
        </button>
      </div>
    </div>
  );
}

// The resume under frosted glass while a band of light runs down it, and the worker's real step shimmering below.
// Reduced motion: no band, the step text holds still.
function Working({ job, step }: { job: Job; step?: string }) {
  const t = useT();
  return (
    <div className="flex flex-col">
      <JobRow job={job} />
      <div className={`${sheet} relative mt-4 ${panel ? "aspect-[8.5/11] max-h-[52vh]" : "h-[300px]"}`}>
        <img src={resumePng} alt="" className="w-full scale-[1.02] opacity-50 blur-[5px]" />
        <span aria-hidden className="absolute inset-x-0 top-0 h-1/3 animate-scan bg-linear-to-b from-transparent via-accent/20 to-transparent motion-reduce:hidden" />
      </div>
      <p role="status" className="mt-4 flex items-center gap-2 text-[15px] font-medium">
        <Mark className="h-4 w-auto shrink-0 text-accent-deep" />
        <span key={step} className="shimmer text-ink/45 transition-opacity duration-300 starting:opacity-0">
          {step ?? t.starting}
        </span>
      </p>
      <p className="mt-1.5 text-[13px] text-ink/55">{panel ? t.canBrowse : t.canClose}</p>
    </div>
  );
}

function Saved({ job, onTailor, error }: { job: Job; onTailor?: () => void; error?: string }) {
  const t = useT();
  return (
    <div>
      <JobRow job={job} />
      <div className="mt-6 flex items-center gap-2.5">
        <CheckCircle aria-hidden weight="fill" className="size-8 shrink-0 text-success" />
        <h1 className={heading}>{t.savedTitle}</h1>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{t.savedBody}</p>
      <Problem error={error} />
      <div className={`mt-5 grid gap-2.5 ${onTailor ? "grid-cols-[auto_1fr]" : ""}`}>
        <button type="button" onClick={() => tab(`${SITE}/jobs`)} className={secondary}>
          {t.openMyJobs}
        </button>
        {onTailor && (
          <button type="button" onClick={onTailor} className={primary}>
            {t.tailorNow}
          </button>
        )}
      </div>
    </div>
  );
}

// The tailored resume: page 1 of the real PDF, Preview (a new tab: a popup can't grow past ~800x600, a tab gets the
// browser's PDF viewer), the download, and a chat that asks the API for changes.
function Result({ job, entry, jobKey, busy, error }: { job: Job; entry: Entry; jobKey: string; busy: boolean; error?: string }) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLDivElement>(null);
  // a signed URL lasts 5 minutes: ask for one per version, and a fresh one for each click
  const fresh = () => send<string | null>({ type: "pdf", key: jobKey });

  useEffect(() => {
    if (!busy) fresh().then(setUrl);
  }, [entry.version, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only the chat scrolls (scrollIntoView would move the whole popup too): to the newest message's top, so a long list
  // of changes is read from its first line, or to the end while Rayume is working.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const top = busy || !last.current ? el.scrollHeight : last.current.offsetTop - 8; // the box is relative, so this is the message's place in it
    el.scrollTo({ top, behavior: reduced() ? "auto" : "smooth" });
  }, [entry.messages.length, busy]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const message = draft.trim();
    if (!message || busy) return;
    send({ type: "change", key: jobKey, message });
    setDraft("");
  };
  const preview = async () => {
    const u = await fresh();
    if (u) tab(u);
  };
  const download = async () => {
    const u = await fresh();
    if (!u) return;
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await (await fetch(u)).blob()), download: t.resumeFile(job.company) });
    a.click();
    URL.revokeObjectURL(a.href);
    send({ type: "downloaded", key: jobKey });
  };

  return (
    <div className={`flex flex-col ${panel ? "min-h-0 flex-1" : "h-[424px]"}`}>
      <div className="flex shrink-0 gap-4">
        <button type="button" onClick={preview} aria-label={t.openPdf} className={`${sheet} group relative h-[150px] w-[116px] shrink-0 cursor-zoom-in`}>
          <Thumb url={url} busy={busy} />
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-ink/80 py-1 text-xs font-medium text-on-ink opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            {t.preview}
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <JobRow job={job} />
          <div className="mt-auto flex flex-wrap gap-2">
            <button type="button" onClick={download} disabled={busy} className={`${primary} flex-1`}>
              {t.download}
            </button>
            <button type="button" onClick={() => tab(`${SITE}/resumes/${entry.resumeId}`)} disabled={busy} className={secondary}>
              {t.openEditor}
            </button>
          </div>
          <button type="button" onClick={() => send({ type: "regenerate", key: jobKey })} disabled={busy} className="mt-2 self-start rounded-full px-1 text-[13px] font-medium text-accent-text hover:underline disabled:opacity-60">
            {t.tailorAgain}
          </button>
        </div>
      </div>

      <div ref={box} className="relative mt-4 min-h-0 flex-1 overflow-y-auto border-t border-ink/10 pt-4 [scrollbar-width:thin]" aria-live="polite">
        <div className="grid gap-3">
          {entry.messages.map((m, i) => (
            <div key={i} ref={i === entry.messages.length - 1 ? last : undefined} className="scroll-mt-1">
              <Bubble from={m.from} changes={m.changes}>
                {m.text}
              </Bubble>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm font-medium">
              <Mark className="h-3.5 w-auto shrink-0 text-accent-deep" />
              <span className="shimmer text-ink/45">{entry.step ?? t.updating}</span>
            </p>
          )}
        </div>
      </div>
      <Problem error={error} />

      <form onSubmit={submit} className="mt-3 flex shrink-0 items-center gap-2 rounded-full bg-surface p-1.5 pl-4 shadow-card transition focus-within:shadow-[0_0_0_2px_var(--color-accent-text),0_0_0_6px_color-mix(in_oklab,var(--color-accent)_18%,transparent)]">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={500}
          placeholder={t.ask}
          aria-label={t.ask}
          className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-ink/40 focus:outline-none"
        />
        <button type="submit" disabled={!draft.trim() || busy} aria-label={t.send} className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-deep text-white transition hover:bg-accent-hover active:scale-[0.94] disabled:bg-ink/15">
          <ArrowUp aria-hidden weight="bold" className="size-4" />
        </button>
      </form>
    </div>
  );
}

function Bubble({ from, changes, children }: { from: "you" | "rayume"; changes?: Change[]; children: ReactNode }) {
  return from === "you" ? (
    <p className="ml-auto max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-sm text-on-ink">{children}</p>
  ) : (
    <div className="flex gap-2 text-sm leading-relaxed text-ink/80">
      <Mark className="mt-1 h-3.5 w-auto shrink-0 text-accent-deep" />
      <div className="min-w-0 flex-1">
        <p>{children}</p>
        {!!changes?.length && <Changes changes={changes} />}
      </div>
    </div>
  );
}

// What the rewrite changed, like a GitHub diff: per entry, each old bullet in red right before the one that replaced
// it in green. The − and + (and the screen reader's words) say it too, so colour is never the only cue.
function Changes({ changes }: { changes: Change[] }) {
  const t = useT();
  return (
    <div className="mt-2.5 overflow-hidden rounded-xl bg-surface text-[13px] leading-snug shadow-card">
      {changes.map((c, i) => (
        <section key={i} className={i ? "border-t border-ink/10" : ""}>
          <h3 className="bg-mist/60 px-3 py-1.5 text-xs font-medium text-ink/65">{c.title}</h3>
          <ul>
            {c.lines.map((l, j) => (
              <li key={j} className={`flex gap-2 px-3 py-1.5 ${l.kind === "removed" ? "bg-error/8 text-error-text" : "bg-success/8 text-success-text"}`}>
                <span aria-hidden className="w-2 shrink-0 font-medium">{l.kind === "removed" ? "−" : "+"}</span>
                <span className="sr-only">{l.kind === "removed" ? t.removed : t.added}</span>
                <span>{l.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const isWorking = (e: Entry) => ["saving", "tailoring", "changing"].includes(e.phase) && Date.now() - (e.startedAt ?? 0) < STALE;

// This browser session's jobs for this account (since the worker noted the session's start), newest first
function useSession(user?: string) {
  const [entries, setEntries] = useState<[string, Entry][]>([]);
  useEffect(() => {
    if (!panel || !user) return;
    const load = async () => {
      const [all, { since = 0 }] = await Promise.all([chrome.storage.local.get(null), chrome.storage.session.get("since") as Promise<{ since?: number }>]);
      const mine = Object.entries(all as Record<string, Entry>).filter(
        ([k, e]) => k.startsWith("job:") && e.user === user && (e.phase !== "idle" || e.error) && (e.startedAt ?? 0) >= since,
      );
      setEntries(mine.sort(([, a], [, b]) => (b.startedAt ?? 0) - (a.startedAt ?? 0)));
    };
    void load();
    chrome.storage.local.onChanged.addListener(load);
    return () => chrome.storage.local.onChanged.removeListener(load);
  }, [user]);
  return entries;
}

// the way back to This session, over any job; a pulse while something is still being written
function SessionBar({ working, count, onOpen }: { working: number; count: number; onOpen: () => void }) {
  const t = useT();
  return (
    <button type="button" onClick={onOpen} className="-ml-2 mb-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full px-2 text-[14px] font-medium text-ink/70 transition hover:text-ink active:scale-[0.97]">
      <ArrowLeft aria-hidden className="size-4" />
      {t.thisSession}
      {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink/10 px-1.5 text-[12px] tabular-nums text-ink/70">{count}</span>}
      {working > 0 && <span aria-hidden className="size-2 rounded-full bg-accent-deep motion-safe:animate-pulse" />}
    </button>
  );
}

function SessionList({ entries, current, onBack, onPick }: { entries: [string, Entry][]; current: string; onBack: () => void; onPick: (key: string) => void }) {
  const t = useT();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <button type="button" onClick={onBack} className="-ml-2 mb-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full px-2 text-[14px] font-medium text-ink/70 transition hover:text-ink active:scale-[0.97]">
        <ArrowLeft aria-hidden className="size-4" />
        {t.back}
      </button>
      <h1 className={heading}>{t.thisSession}</h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink/65">{t.sessionLead}</p>
      {entries.length === 0 && <p className="mt-6 rounded-2xl bg-ink/[0.04] px-4 py-3 text-[14px] leading-relaxed text-ink/65">{t.sessionEmpty}</p>}
      <ul className="-mx-2 mt-4 grid min-h-0 gap-1 overflow-y-auto [scrollbar-width:thin]">
        {entries.map(([k, e], i) => (
          <li key={k} style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }} className="motion-safe:animate-[rise_.3s_ease-out_both]">
            <button type="button" onClick={() => onPick(k)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-ink/[0.05] active:scale-[0.99]">
              <Logo job={e.job} size="size-10" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{e.job.title}</span>
                <span className="block truncate text-[13px] text-ink/60">
                  {e.job.company}
                  {k === current && ` · ${t.current}`}
                </span>
              </span>
              <Status entry={e} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// a job's state in words and a mark, never colour alone (docs/design/README.md)
function Status({ entry }: { entry: Entry }) {
  const t = useT();
  if (isWorking(entry)) return <span className="shimmer shrink-0 text-[13px] font-medium text-ink/45">{t.statusWorking}</span>;
  const [label, tone, Icon] =
    entry.phase === "ready" || entry.phase === "changing"
      ? [t.statusReady, "text-success-text", CheckCircle]
      : entry.error
        ? [t.statusFailed, "text-error-text", WarningCircle]
        : [t.statusSaved, "text-ink/65", Briefcase];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-[13px] font-medium ${tone}`}>
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}

// Something broken? A GitHub issue (.github/ISSUE_TEMPLATE/extension-bug.yml) with what we can tell filled in. The
// issue is public: the version, browser, mode, the page's site (never its address) and language, nothing about the person.
function Footer({ page, lang }: { page?: string; lang: string }) {
  const t = useT();
  const environment = [
    `Extension: ${chrome.runtime.getManifest().version}`,
    `Mode: ${panel ? "side panel" : "popup"}`,
    `Site: ${page ? new URL(page).host : "not on a job"}`,
    `Language: ${lang}`,
    `Browser: ${navigator.userAgent}`,
  ].join("\n");
  const url = `${REPO}/issues/new?${new URLSearchParams({ template: "extension-bug.yml", environment })}`;
  return (
    <footer className="mt-auto shrink-0 pt-3 text-center text-[12px] text-ink/65">
      {t.broken}{" "}
      <a href={url} target="_blank" rel="noreferrer" className="rounded-full font-medium text-accent-text underline-offset-2 hover:underline">
        {t.report}
      </a>
    </footer>
  );
}
