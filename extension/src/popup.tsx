import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Mark } from "../../frontend/app/[lang]/logo";
import { FitBones, FitScore, FitSkills, SkillBones, type Skill } from "../../frontend/app/[lang]/fit";
import resumePng from "../../frontend/public/resumes/classic.png";
import sky from "./sky.jpg";
import { capture } from "./capture";
import { guessLang, text } from "./i18n";
import { keyFor, REPO, send, SITE, STALE, lit, type Edit, type Entry, type Fit, type Job, type Me, type Next, type Session } from "./state";
import { ArrowLeft, ArrowUp, Briefcase, CaretDown, Check, CheckCircle, Gear, Minus, WarningCircle } from "./icons";
import { Thumb } from "./thumb";

// The popup shows the open LinkedIn job and whatever the service worker (background.ts) is doing with it, from
// chrome.storage.local. It never calls the API itself: closing it mid-tailoring loses nothing.

// the site's class strings (frontend/components/site/layout.tsx, docs/design/SYSTEM.md), so the popup reads as Rayume
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent-deep px-5 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(22_27_34/0.18)] transition duration-200 hover:-translate-y-px hover:bg-accent-hover active:scale-[0.98] disabled:opacity-60";
const secondary =
  "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-surface px-5 text-[15px] font-medium text-ink shadow-card transition duration-200 hover:-translate-y-px active:scale-[0.98] disabled:opacity-60";
const quiet = "inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-surface px-3.5 text-[13px] font-medium text-ink shadow-card transition duration-200 hover:-translate-y-px active:scale-[0.98] disabled:opacity-60";
const heading = "font-heading text-[26px] leading-[1.1]";
const enter = "motion-safe:animate-[rise_.3s_cubic-bezier(.22,1,.36,1)_both]";
const sheet = "overflow-hidden rounded-lg bg-surface shadow-card";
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
  const [synced, setSynced] = useState("");
  const out = useRef(false);
  const lastTab = useRef("");
  const lastText = useRef(""); // the last job's description, to tell a LinkedIn pane that hasn't switched yet

  useEffect(() => void (document.documentElement.lang = me?.language ?? guessLang()), [me?.language]);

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
    const who = () =>
      send<Session>({ type: "session" }).then((s) => {
        out.current = !s.signedIn;
        setSignedIn(s.signedIn);
        setNoExperience(s.hasExperience === false);
        setMe(s.me);
      });
    const back = () => out.current && void who();
    const onActivated = () => (setJob(undefined), back(), void read());
    if (panel) {
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.onActivated.addListener(onActivated);
    }
    window.addEventListener("focus", back);
    // the worker found another account signed in (or none): who's here has changed
    const onSession = (changes: Record<string, chrome.storage.StorageChange>) => void (changes.session && !changes.session.newValue && who());
    chrome.storage.session.onChanged.addListener(onSession);
    void chrome.storage.session.get("session").then((all) => {
      const last = all.session as Session | undefined;
      if (!last || out.current) return;
      setSignedIn((now) => now ?? last.signedIn);
      setMe((now) => now ?? last.me);
      setNoExperience(last.hasExperience === false);
    });
    void who();
    return () => {
      run++;
      window.removeEventListener("focus", back);
      chrome.storage.session.onChanged.removeListener(onSession);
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
    if (!shown || !signedIn || !me) return;
    let live = true;
    void send({ type: "sync", key, job: shown }).finally(() => live && setSynced(key));
    return () => void (live = false);
  }, [key, signedIn, me?.public_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (entry?.error === "signed_out") (setSignedIn(false), (out.current = true));
  }, [entry?.error]);

  const reading = !pinned && (job === undefined || (job && (signedIn === undefined || (signedIn && !entry && synced !== key))));

  return (
    <Words.Provider value={text[me?.language ?? guessLang()]}>
    <div className={`relative isolate flex flex-col overflow-hidden bg-paper ${panel ? "h-screen w-full" : "h-[600px] w-[400px]"}`}>
      <img src={sky} alt="" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 w-full object-cover [mask-image:linear-gradient(black_35%,transparent)]" />
      <Banner signedIn={signedIn} me={signedIn ? me : undefined} onSignOut={() => send({ type: "logout" }).then(() => (setSignedIn(false), (out.current = true), setMe(undefined)))} />
      <main className="flex min-h-0 flex-1 flex-col px-5 pb-3 pt-3">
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
        ) : reading ? (
          <JobSkeleton label={text[me?.language ?? guessLang()].reading} />
        ) : !shown ? (
          !pinned && <NoJob me={signedIn ? me : undefined} known={signedIn !== undefined} /> // a picked job's entry is still loading: nothing, not No job

        ) : !signedIn ? (
          <SignedOut job={shown} />
        ) : (
          <Flow key={`${me?.public_id} ${key}`} job={shown} entry={entry} jobKey={key} noExperience={noExperience} me={me} />
        )}
        <Footer page={shown?.url} lang={me?.language ?? guessLang()} />
      </main>
    </div>
    </Words.Provider>
  );
}

function Banner({ signedIn, me, onSignOut }: { signedIn?: boolean; me?: Me; onSignOut: () => void }) {
  const t = useT();
  const link = "inline-flex h-11 whitespace-nowrap items-center rounded-full px-3 text-[14px] font-medium text-ink/80 transition hover:bg-ink/5 hover:text-ink active:scale-[0.97]";
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between pl-5 pr-3 pt-2">
      <a href={SITE} target="_blank" rel="noreferrer" aria-label={t.home} className="inline-flex h-11 items-center gap-2 rounded-full text-ink">
        <Mark className="h-5 w-auto" />
        <span className="font-serif text-[20px] leading-none max-[350px]:hidden">Rayume</span>
      </a>
      <div className="flex items-center">
        <a href={`${SITE}/jobs`} target="_blank" rel="noreferrer" className={link}>
          {t.myJobs}
        </a>
        {signedIn !== false && (
          <a href={`${SITE}/settings/extension`} target="_blank" rel="noreferrer" aria-label={t.settings} title={t.settings} className={`${link} w-11 justify-center px-0`}>
            <Gear aria-hidden className="size-5" />
          </a>
        )}
        {me && <Account me={me} onSignOut={onSignOut} />}
        {signedIn !== false && !me && (
          <span aria-hidden className="grid size-11 place-items-center">
            <span className="size-8 animate-pulse rounded-full bg-ink/[0.07] motion-reduce:animate-none" />
          </span>
        )}
        {signedIn === false && (
          <button type="button" onClick={() => tab(`${SITE}/login`)} className={link}>
            {t.signIn}
          </button>
        )}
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
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t.account(me.name)} className="grid size-11 place-items-center rounded-full transition hover:bg-ink/5 active:scale-[0.97]">
        <Avatar me={me} className="size-8" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-60 origin-top-right rounded-2xl bg-surface p-1.5 text-ink shadow-float transition duration-150 motion-reduce:transition-none starting:scale-95 starting:opacity-0">
          <div className="flex items-center gap-3 px-2.5 pb-3 pt-2">
            <Avatar me={me} className="size-9 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{me.name}</p>
              <p className="truncate text-xs text-ink/65">{me.email}</p>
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
  return <JobScreen job={job} entry={entry} jobKey={jobKey} saved={phase === "saved"} saving={phase === "saving"} onSave={phase === "saved" ? undefined : save} onTailor={tailor} error={error} />;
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
          <button type="button" onClick={() => tab(`${SITE}/onboarding`)} className="rounded-full font-medium underline underline-offset-2">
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

function Logo({ job, size = "size-11" }: { job: { company: string; logo?: string | null }; size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-lg bg-surface shadow-card`}>
      {job.logo ? <img src={job.logo} alt="" className="size-full object-cover" /> : <span className="font-heading text-[17px] text-ink/65">{job.company.charAt(0)}</span>}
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
        <p className="truncate text-[13px] text-ink/65">{job.company}</p>
      </div>
    </div>
  );
}

function JobSkeleton({ label }: { label: string }) {
  const bone = "rounded-full bg-ink/[0.07] animate-pulse motion-reduce:animate-none";
  return (
    <div role="status" aria-busy="true" className="flex min-h-0 flex-1 flex-col">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="flex items-center gap-3">
        <span className="size-11 shrink-0 animate-pulse rounded-lg bg-ink/[0.07] motion-reduce:animate-none" />
        <div className="flex-1">
          <span className={`block h-4 w-3/4 ${bone}`} />
          <span className={`mt-2.5 block h-3 w-1/2 ${bone}`} />
        </div>
      </div>
      <div aria-hidden className="mt-5">
        <FitBones />
        <div className="mt-4">
          <SkillBones />
        </div>
      </div>
      <div aria-hidden className="mt-5 min-h-0 flex-1 overflow-hidden">
        {["w-1/3", "w-full", "w-11/12", "w-4/5"].map((w) => (
          <span key={w} className={`mb-3 block h-3 ${w} ${bone}`} />
        ))}
      </div>
      <span aria-hidden className={`h-11 shrink-0 ${bone}`} />
    </div>
  );
}

function FitCard({ fit, skills }: { fit: Fit; skills?: Skill[] | null }) {
  const t = useT();
  const checks = (["stack", "level", "education"] as const).filter((k) => typeof fit[k] === "boolean").map((k) => ({ text: t.fitChecks[k][fit[k] ? 0 : 1], ok: !!fit[k] }));
  return (
    <div className={enter}>
      <FitScore score={fit.score} name={t.fitName} label={<p className="whitespace-nowrap text-[13px] leading-tight max-[350px]:max-w-24 max-[350px]:whitespace-normal text-ink/70">{t.fit}</p>} checks={checks} icons={{ yes: <Check aria-hidden weight="bold" />, no: <Minus aria-hidden weight="bold" /> }} still={reduced}>
        {skills !== null && skills?.length !== 0 && (
          <div aria-busy={!skills} className="mt-4">
            {skills ? <FitSkills skills={skills} words={t.skills} few={4} /> : <SkillBones />}
          </div>
        )}
      </FitScore>
    </div>
  );
}

// Eases to its content's height whenever that changes, so the bones, the skills and "Show more" never jump
function Ease({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useEffect(() => {
    const watch = new ResizeObserver(() => setHeight(inner.current?.offsetHeight));
    watch.observe(inner.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div style={{ height }} className="-mx-1 overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none">
      <div ref={inner} className="px-1 pb-1">
        {children}
      </div>
    </div>
  );
}

function Applied({ entry, jobKey, busy }: { entry: Entry; jobKey: string; busy?: boolean }) {
  const t = useT();
  const [saving, setSaving] = useState(false);
  const mark = (on: boolean) => (setSaving(true), void send({ type: "applied", key: jobKey, on }).finally(() => setSaving(false)));
  if (!entry.applied) return null;
  return (
    <div role="status" className={`flex min-h-[52px] shrink-0 items-center gap-2 rounded-2xl bg-mint py-2 pl-4 pr-2 text-success-text ${enter}`}>
      <CheckCircle aria-hidden weight="fill" className="size-5 shrink-0" />
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        <p className="font-medium">{t.appliedOn(entry.applied)}</p>
        {entry.sent !== undefined && entry.sent !== entry.version && <p>{t.sentOlder}</p>}
      </div>
      {entry.stage === "applied" && (
        <button type="button" onClick={() => mark(false)} disabled={saving || busy} className="min-h-9 rounded-full px-3 text-[13px] font-medium hover:underline disabled:opacity-60">
          {t.undo}
        </button>
      )}
      {entry.stage === "interviewing" && (
        <button type="button" onClick={() => tab(`${SITE}/prep/${entry.postingId}`)} className={quiet}>
          {t.prepare}
        </button>
      )}
    </div>
  );
}

// Everything Rayume picked up from the listing, shown before anything is saved: hidden text on the page can't
// ride along unseen (docs/security/README.md, prompt injection).
function JobScreen({ job, entry, jobKey, saved, saving, onSave, onTailor, error }: { job: Job; entry?: Entry; jobKey: string; saved: boolean; saving: boolean; onSave?: () => void; onTailor?: () => void; error?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // undefined while it's scored, null when there's none (signed out, a limit, the model failed)
  const [fit, setFit] = useState<Fit | null>();
  const [skills, setSkills] = useState<Skill[] | null>(); // the same, and never waited for by the score
  useEffect(() => {
    let live = true;
    setFit(undefined);
    setSkills(undefined);
    send<Fit | null>({ type: "score", job }).then((s) => live && setFit(s ?? null), () => live && setFit(null));
    send<Skill[] | null>({ type: "skills", job }).then((s) => live && setSkills(s ?? null), () => live && setSkills(null));
    return () => void (live = false);
  }, [job.url]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${enter}`}>
      <div className="flex shrink-0 items-center gap-3">
        <Logo job={job} />
        <div className="min-w-0">
          <h1 className="line-clamp-2 font-heading text-[19px] leading-[1.2]">{job.title}</h1>
          <p className="mt-0.5 truncate text-[14px] text-ink/70">{[job.company, job.place].filter(Boolean).join(", ")}</p>
        </div>
      </div>
      <div className="-mx-5 mt-4 min-h-0 flex-1 overflow-y-auto px-5 pb-3 [scrollbar-width:thin]">
        {saved && entry?.applied && (
          <div className="mb-3">
            <Applied entry={entry} jobKey={jobKey} />
          </div>
        )}
        {saved && !entry?.applied && (
          <div role="status" className={`mb-3 flex min-h-11 items-center gap-2 rounded-2xl bg-mint pl-4 pr-2 text-[13px] font-medium text-success-text ${enter}`}>
            <CheckCircle aria-hidden weight="fill" className="size-5 shrink-0" />
            <span className="flex-1">{t.alreadySaved}</span>
            <button type="button" onClick={() => tab(entry?.postingId ? `${SITE}/jobs?job=${entry.postingId}` : `${SITE}/jobs`)} className="min-h-11 rounded-full px-2 hover:underline">
              {t.myJobs}
            </button>
          </div>
        )}
        <Ease>
          {fit ? (
            <FitCard fit={fit} skills={skills} />
          ) : fit === null ? null : (
            <>
              <FitBones />
              <div className="mt-4">
                <SkillBones />
              </div>
            </>
          )}
        </Ease>
        <h2 className="mt-4 text-[14px] font-medium">{t.about}</h2>
        <div className={`relative mt-1.5 ${open ? "" : "max-h-[92px] overflow-hidden"}`}>
          <p className="whitespace-pre-line break-words text-[14px] leading-relaxed text-ink/75">{job.description}</p>
          {!open && <span aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-paper" />}
        </div>
        <div className="mt-1 flex items-center justify-between text-[13px] font-medium">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-h-9 rounded-full text-accent-text hover:underline">
            {open ? t.showLess : t.showMore}
          </button>
          <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-full text-ink/70 hover:text-ink">
            {t.openListing}
          </a>
        </div>
      </div>
      <Problem error={error} />
      <div className={`grid shrink-0 gap-2 pt-3 ${onTailor && onSave ? "grid-cols-[auto_minmax(0,1fr)] max-[350px]:[&>button]:px-3.5" : ""}`}>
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
    </div>
  );
}

const sayWhen = (n: Next, lang: string) =>
  n.at
    ? new Intl.DateTimeFormat(lang, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(n.at))
    : new Intl.DateTimeFormat(lang, { weekday: "short", month: "short", day: "numeric" }).format(new Date(`${n.day}T12:00`));

function NoJob({ me, known }: { me?: Me; known: boolean }) {
  const t = useT();
  const [list, setList] = useState<Next[]>();
  const id = me?.public_id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    void send<Next[]>({ type: "next" }).then((l) => live && setList(l ?? []), () => live && setList([]));
    return () => void (live = false);
  }, [id]);
  const find = (
    <a href="https://www.linkedin.com/jobs/" target="_blank" rel="noreferrer" className={`${primary} w-full shrink-0`}>
      {t.findJobs}
    </a>
  );
  if (!known || (id && !list))
    return (
      <div role="status" aria-busy="true" className="flex-1">
        <span className="sr-only">{t.starting}</span>
        {["w-3/4", "w-full", "w-5/6", "w-full", "w-2/3"].map((w, i) => (
          <span key={i} aria-hidden className={`mt-4 block ${i ? "h-4" : "h-7"} ${w} animate-pulse rounded-full bg-ink/[0.07] motion-reduce:animate-none`} />
        ))}
      </div>
    );
  const detail = { interview: (n: Next) => t.nextInterview(sayWhen(n, me?.language ?? guessLang())), send: () => t.nextSend, follow: () => t.nextFollow, tailor: () => t.nextTailor };
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${enter}`}>
      <h1 className={heading}>{list?.length ? t.nextTitle : t.noJobTitle}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{list?.length ? t.nextLead : t.noJobBody}</p>
      <ul className="-mx-2 my-3 min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        {list?.map((n) => (
          <li key={`${n.kind}${n.id}`}>
            <button type="button" onClick={() => tab(n.url)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-ink/[0.05] active:scale-[0.99]">
              <Logo job={n} size="size-9" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">
                  {n.company}, {n.title}
                </span>
                <span className="block truncate text-[13px] text-ink/70">{detail[n.kind](n)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {find}
    </div>
  );
}

function SignedOut({ job }: { job: Job }) {
  const t = useT();
  return (
    <div className={`flex flex-1 flex-col ${enter}`}>
      <JobRow job={job} />
      <h1 className={`${heading} mt-8`}>{t.signedOutTitle}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{t.signedOutBody}</p>
      <div className="mt-6 grid gap-2.5">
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
  const at = step === t.stepCompile ? 2 : step === t.stepWrite ? 1 : 0;
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${enter}`}>
      <JobRow job={job} />
      <div className="mt-4 min-h-0 flex-1 overflow-hidden rounded-2xl bg-wash px-10 pt-8">
        <div className="relative overflow-hidden rounded-t-lg bg-white shadow-float">
          <img src={resumePng} alt="" className="w-full scale-[1.02] opacity-50 blur-[4px]" />
          <span aria-hidden className="absolute inset-x-0 top-0 h-1/3 animate-scan bg-linear-to-b from-transparent via-accent/20 to-transparent motion-reduce:hidden" />
        </div>
      </div>
      <div aria-hidden className="mt-4 grid shrink-0 grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1 overflow-hidden rounded-full bg-ink/[0.08]">
            <span className={`block h-full origin-left rounded-full bg-accent-deep transition-transform duration-700 ease-out motion-reduce:transition-none ${i < at ? "" : i === at ? "scale-x-50" : "scale-x-0"}`} />
          </span>
        ))}
      </div>
      <p role="status" className="mt-3 flex shrink-0 items-center gap-2 text-[15px] font-medium">
        <Mark className="h-4 w-auto shrink-0 text-accent-deep" />
        <span key={step} className="shimmer text-ink/65 transition-opacity duration-300 starting:opacity-0">
          {step ?? t.starting}
        </span>
      </p>
      <p className="mt-1 shrink-0 text-[13px] leading-snug text-ink/70">{panel ? t.canBrowse : t.canClose}</p>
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
    <div className={`flex min-h-0 flex-1 flex-col ${enter}`}>
      <JobRow job={job} />
      <div className="mt-3.5 flex shrink-0 gap-3.5">
        <button type="button" onClick={preview} aria-label={t.openPdf} title={t.preview} className={`${sheet} relative h-[92px] w-[71px] shrink-0 cursor-zoom-in transition duration-200 hover:-translate-y-px`}>
          <Thumb url={url} busy={busy} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <button type="button" onClick={download} disabled={busy} className={primary}>
            {t.download}
          </button>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => tab(`${SITE}/resumes/${entry.resumeId}`)} disabled={busy} className={`${quiet} flex-1`}>
              {t.openEditor}
            </button>
            {!entry.applied && (
              <button type="button" onClick={() => send({ type: "applied", key: jobKey, on: true })} disabled={busy} className={`${quiet} flex-1`}>
                {t.applied}
              </button>
            )}
          </div>
        </div>
      </div>
      {entry.applied && (
        <div className="mt-3 shrink-0">
          <Applied entry={entry} jobKey={jobKey} busy={busy} />
        </div>
      )}

      <div ref={box} className="relative -mx-1 mt-3 min-h-0 flex-1 overflow-y-auto px-1 pb-1 pt-1 [scrollbar-width:thin]" aria-live="polite">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {entry.messages.map((m, i) => (
            <div key={i} ref={i === entry.messages.length - 1 ? last : undefined} className="scroll-mt-1">
              <Bubble from={m.from} quiet={!i && !!m.edits?.length} edits={!!m.edits?.length && <Edits edits={m.edits} busy={busy} onUndo={(edit, on) => send({ type: "undo", key: jobKey, message: i, edit, on })} />}>
                {m.text}
              </Bubble>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm font-medium">
              <Mark className="h-3.5 w-auto shrink-0 text-accent-deep" />
              <span className="shimmer text-ink/65">{entry.step ?? t.updating}</span>
            </p>
          )}
          {!busy && (
            <button type="button" onClick={() => send({ type: "regenerate", key: jobKey })} className="min-h-9 justify-self-start rounded-full px-1 text-left text-[13px] font-medium leading-tight text-accent-text hover:underline">
              {t.tailorAgain}
            </button>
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
          className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-ink/50 focus:outline-none"
        />
        <button type="submit" disabled={!draft.trim() || busy} aria-label={t.send} className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-deep text-white transition hover:bg-accent-hover active:scale-[0.94] disabled:bg-ink/15">
          <ArrowUp aria-hidden weight="bold" className="size-4" />
        </button>
      </form>
    </div>
  );
}

function Bubble({ from, children, edits, quiet }: { from: "you" | "rayume"; children: ReactNode; edits?: ReactNode; quiet?: boolean }) {
  return from === "you" ? (
    <p className="ml-auto max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-sm text-on-ink">{children}</p>
  ) : (
    <div className="text-sm leading-relaxed text-ink/80">
      <p className={quiet ? "sr-only" : "mb-2.5 flex gap-2"}>
        <Mark className="mt-1 h-3.5 w-auto shrink-0 text-accent-deep" />
        <span className="min-w-0">{children}</span>
      </p>
      {edits}
    </div>
  );
}

function Edits({ edits, busy, onUndo }: { edits: Edit[]; busy: boolean; onUndo: (edit: number, on: boolean) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const all = edits.map((edit, i) => ({ edit, i }));
  const changed = all.filter(({ edit }) => edit.now.length > 0);
  const left = all.filter(({ edit }) => !edit.now.length);
  const row = ({ edit, i }: (typeof all)[number], titled: boolean) => <Line key={i} edit={edit} titled={titled} busy={busy} onUndo={(on) => onUndo(i, on)} />;
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
      <ul className="divide-y divide-ink/[0.07]">{changed.map((e, k) => row(e, e.edit.title !== changed[k - 1]?.edit.title))}</ul>
      {left.length > 0 && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex min-h-11 w-full items-center gap-2 px-3.5 text-left text-[13px] font-medium text-ink/70 transition hover:bg-ink/[0.03] ${changed.length ? "border-t border-ink/[0.07]" : ""}`}>
            <span className="flex-1">{t.leftOut(left.length)}</span>
            <CaretDown aria-hidden className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
          </button>
          {open && <ul className={`divide-y divide-ink/[0.07] border-t border-ink/[0.07] ${enter}`}>{left.map((e, k) => row(e, e.edit.title !== left[k - 1]?.edit.title))}</ul>}
        </>
      )}
    </div>
  );
}

function Line({ edit, titled, busy, onUndo }: { edit: Edit; titled: boolean; busy: boolean; onUndo: (on: boolean) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const out = !edit.now.length;
  const undone = !!edit.undone;
  const line = edit.whole ? edit.title : undone || out ? edit.was.join(" ") : edit.now.join(" ");
  const [label, name] = out ? (undone ? [t.takeOut, t.takeOutLine] : [t.putBack, t.putBackLine]) : undone ? [t.redo, t.redoLine] : [t.undo, t.undoLine];
  const original = !out && !undone && edit.was.length > 0;
  return (
    <li className="px-3.5 py-2.5">
      {titled && !edit.whole && <p className="mb-1 truncate text-xs text-ink/60">{edit.title}</p>}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 text-[13px] leading-snug">
          <button type="button" disabled={!original} aria-expanded={original ? open : undefined} title={original ? t.before : undefined} onClick={() => setOpen(!open)} className={`block w-full rounded text-left transition-colors duration-200 ${(out && !undone) || (undone && !out) ? "text-ink/60" : "text-ink"} ${edit.whole ? "font-medium" : ""}`}>
            {out || undone ? line : edit.now.map((l, n) => (
              <span key={n} className={n ? "mt-1.5 block" : "block"}>
                {lit(l, edit.was).map((r, i) => (
                  <span key={i}>
                    {i > 0 && " "}
                    {r.hit ? <mark className="rounded-[3px] bg-success/20 box-decoration-clone px-0.5 text-ink">{r.text}</mark> : r.text}
                  </span>
                ))}
              </span>
            ))}
          </button>
          {original && open && (
            <p className={`mt-1.5 text-ink/60 ${enter}`}>
              <span className="font-medium">{t.yours}</span> {edit.was.join(" ")}
            </p>
          )}
          {edit.why && !undone && (
            <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-accent-text">
              <Check aria-hidden weight="bold" className="mt-px size-3 shrink-0" />
              <span className="line-clamp-2">
                {t.asks}: {edit.why}
              </span>
            </p>
          )}
          {!!edit.implied?.length && !undone && <p className="mt-1 text-xs text-ink/70">{t.implied(edit.implied.join(", "))}</p>}
        </div>
        <button type="button" disabled={busy} aria-label={name(line)} onClick={() => onUndo(!undone)} className="-mr-2 -mt-1.5 min-h-8 shrink-0 rounded-full px-2.5 text-[13px] font-medium text-accent-text transition hover:bg-accent/10 active:scale-95 disabled:opacity-50">
          {label}
        </button>
      </div>
    </li>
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
                <span className="block truncate text-[13px] text-ink/65">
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

// a job's state in words and a mark, never colour alone (docs/design/SYSTEM.md)
function Status({ entry }: { entry: Entry }) {
  const t = useT();
  if (isWorking(entry)) return <span className="shimmer shrink-0 text-[13px] font-medium text-ink/65">{t.statusWorking}</span>;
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
    <footer className="mt-auto shrink-0 pt-2.5 text-center text-[12px] text-ink/65">
      {t.broken}{" "}
      <a href={url} target="_blank" rel="noreferrer" className="rounded-full font-medium text-accent-text underline-offset-2 hover:underline">
        {t.report}
      </a>
    </footer>
  );
}
