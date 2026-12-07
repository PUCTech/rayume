"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Accordion } from "@base-ui/react/accordion";
import { AlertCircle, ArrowDown, ArrowUp, Check, ChevronDown, LoaderCircle, Plus, Sparkles, Trash2, X } from "lucide-react";
import { ApiError, currentUser } from "@/lib/auth";
import { caps, createExperience, deleteExperience, kinds, listExperiences, refineExperience, reorderExperiences, updateExperience, type Experience as Entry, type ExperienceData, type Kind } from "@/lib/experiences";
import { addRow, Dates, input, Labeled, quiet, Text } from "../../resumes/content";
import { master } from "../../resumes/data";
import { tidy } from "../../resumes/tex";

const serif = GeistSerifRegular.className;
const signIn = `/login?${new URLSearchParams({ redirect_to: "/settings/experience" })}`;

// What each type is called on the page, what its title and organization are called and whether it needs one
// (a project needn't belong to anyone, so only its organization is optional), an example title, and what to tell
// Rayume about it for Rewrite with Rayume
const sections: Record<Kind, { title: string; noun: string; name: string; org: string; orgRequired: boolean; example: string; prompt: string }> = {
  professional: { title: "Experience", noun: "job", name: "Job title", org: "Company", orgRequired: true, example: "Backend Engineer", prompt: "Where you worked and when, what you built, and what changed because of it" },
  education: { title: "Education", noun: "school", name: "Degree", org: "School", orgRequired: true, example: "B.S. in Computer Science", prompt: "What you studied, where, and the months you started and finished (or will)" },
  project: { title: "Projects", noun: "project", name: "Project name", org: "Organization", orgRequired: false, example: "pix-kit", prompt: "What you built, with what, and who used it" },
  certification: { title: "Certifications", noun: "certification", name: "Name", org: "Issuer", orgRequired: true, example: "AWS Certified Developer", prompt: "The certification, who issued it, and the month you got it" },
  volunteering: { title: "Volunteering", noun: "volunteer role", name: "Role", org: "Organization", orgRequired: true, example: "Coding mentor", prompt: "Where you helped, when, and what you did" },
};
// a new entry's form before anything is typed; skills stay text until it's sent
const empty = { title: "", organization: "", location: "", start: null as string | null, end: null as string | null, bullets: [""], hard: "", soft: "" };

// bullets keep <b>, <i> and <u> (docs/backend/endpoints/experiences.md); the form shows and writes plain text
const plain = (s: string) => s.replace(/<\/?[biu]>/g, "");
const skills = (s: string) => [...new Set(s.split(",").map(tidy).filter(Boolean))];

// what went wrong, in words, by the API's status (ApiError: 0 means it wasn't reached)
function say(e: unknown) {
  const status = e instanceof ApiError ? e.status : -1;
  if (status === 0) return "Couldn't reach Rayume. Check your connection and try again.";
  if (status === 401) return "You've been signed out. Sign in again to keep editing.";
  if (status === 429) return "That's a lot of rewrites for one minute. Try again in a moment.";
  // 502 is any failed AI call (unreachable, timed out, or an answer past the caps), never the text's fault
  if (status === 502) return "Rayume couldn't write that up just now. Nothing was saved; try again in a moment.";
  if (status === 422) return `Something is too long: titles take ${caps.title} characters, bullets ${caps.bullet} and skills ${caps.skill}.`;
  return "Couldn't save that change. Try again.";
}

// Your experience, outside any resume (/settings/experience): the Master Resume entries the API keeps
// (docs/backend/endpoints/experiences.md), one section per type. A new entry's fields are filled in by hand and
// saved as they are (POST with data, no AI); after that every field saves itself (PATCH), entries move up and
// down within their section (PUT /experiences/order), and once you've described one in your own words Rayume can
// rewrite it from that (/refine), the page's only AI call.
// Signed out, it sends you to sign in and back.
// shortcut: the master resume's editor still keeps its own copy in localStorage, so the two differ until
// /resumes is wired to the API.
export function Experience() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    currentUser()
      .then((user) => (user ? listExperiences() : Promise.reject(new ApiError(401))))
      .then((list) => live && setEntries(list))
      .catch((e) => {
        if (!live) return;
        if (e instanceof ApiError && e.status === 401) router.replace(signIn);
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [router, attempt]);
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink antialiased">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/95">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <Link href="/resumes" aria-label="Back to your resumes" className="grid size-9 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5 7 10l5 5" />
            </svg>
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className={`${serif} truncate text-xl leading-tight tracking-[-0.01em]`}>Your experience</h1>
            <p className="hidden truncate text-xs text-ink/50 sm:block">Every job, school and project, kept for every resume you make</p>
          </div>
          <Link href={`/resumes/${master.id}`} className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-medium text-on-ink transition hover:bg-ink/85">
            <span className="sm:hidden">See the PDF</span>
            <span className="max-sm:hidden">Open master resume</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-1 pb-24 pt-4 sm:px-3">
        {entries ? (
          <Editor initial={entries} />
        ) : failed ? (
          <div role="alert" className="mx-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-error/15 px-4 py-3 text-sm text-error-text">
            <AlertCircle aria-hidden className="size-4 shrink-0 text-error" />
            <span className="flex-1">Couldn&apos;t load your experience.</span>
            <button
              type="button"
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
              className="rounded-full px-3 py-1.5 font-medium transition hover:bg-error/15 pointer-coarse:min-h-11"
            >
              Try again
            </button>
          </div>
        ) : (
          <p role="status" className="flex items-center gap-2 px-4 py-3 text-sm text-ink/55">
            <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
            Loading your experience
          </p>
        )}
      </main>
    </div>
  );
}

type Status = "idle" | "saving" | "saved" | { error: string };

function Editor({ initial }: { initial: Entry[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  // the list as the last change left it, for changes made before React renders again (two quick saves)
  const current = useRef(initial);
  const set = (next: Entry[]) => {
    current.current = next;
    setEntries(next);
  };
  const [status, setStatus] = useState<Status>("idle");
  // One request at a time, in the order they were made: a PATCH sends the entry's whole data, so a later edit
  // has to land after an earlier one, and a reorder has to see an entry just added.
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);
  // A change already shown on the page; on failure the page says why and reloads what the API has, so it never
  // shows something that wasn't saved. failed instead handles it (a new entry's form says it itself).
  const run = <T,>(work: () => Promise<T>, failed?: (e: unknown) => void) => {
    pending.current += 1;
    setStatus("saving");
    const result = queue.current.then(work);
    queue.current = result
      .then(
        () => {},
        (e) => {
          if (e instanceof ApiError && e.status === 401) return router.replace(signIn);
          if (failed) return failed(e);
          setStatus({ error: say(e) });
          return listExperiences().then(set, () => {});
        },
      )
      .finally(() => {
        pending.current -= 1;
        if (!pending.current) setStatus((s) => (typeof s === "object" ? s : "saved"));
      });
    return result;
  };

  // an entry's data with a change, saved whole (PATCH replaces data); nothing is sent when nothing changed
  const edit = (id: string, change: (d: ExperienceData) => ExperienceData) => {
    const was = current.current.find((e) => e.public_id === id);
    if (!was) return;
    const data = change(was.data);
    if (JSON.stringify(data) === JSON.stringify(was.data)) return;
    set(current.current.map((e) => (e.public_id === id ? { ...e, data } : e)));
    run(() => updateExperience(id, { data }));
  };
  const editRaw = (id: string, raw_text: string) => {
    const text = raw_text.trim();
    if (!text || current.current.find((e) => e.public_id === id)?.raw_text === text) return;
    set(current.current.map((e) => (e.public_id === id ? { ...e, raw_text: text } : e)));
    run(() => updateExperience(id, { raw_text: text }));
  };
  const replace = (fresh: Entry) => set(current.current.map((e) => (e.public_id === fresh.public_id ? fresh : e)));
  // up or down past the next entry of its own type; positions are the list's, across types
  const move = (id: string, up: boolean) => {
    const list = current.current;
    const me = list.find((e) => e.public_id === id)!;
    const same = list.filter((e) => e.type === me.type);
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
  // filled in by hand, so no AI: shown once the API has it, and the form waits for that
  const add = (type: Kind, data: ExperienceData) =>
    run(
      () => createExperience(type, { data }),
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

  const panel = "h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none";
  return (
    <div className="flex flex-col">
      <div className="flex min-h-9 items-center gap-1.5 border-b border-ink/10 px-4 py-2 text-xs text-ink/55">
        <span role="status" className="flex items-center gap-1.5">
          {status === "saving" && (
            <>
              <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
              Saving
            </>
          )}
          {status === "saved" && (
            <>
              <Check aria-hidden className="size-3.5 text-accent-text" />
              Saved
            </>
          )}
          {status === "idle" && (entries.length ? "Changes save as you type" : "Add your jobs, schools and projects; every resume you make starts from them")}
          {typeof status === "object" && (
            <span className="flex items-center gap-1.5 text-error-text">
              <AlertCircle aria-hidden className="size-3.5 text-error" />
              {status.error}
            </span>
          )}
        </span>
      </div>
      <Accordion.Root multiple defaultValue={[...kinds]}>
        {kinds.map((kind) => {
          const s = sections[kind];
          const mine = entries.filter((e) => e.type === kind);
          return (
            <Accordion.Item key={kind} value={kind} className="border-b border-ink/10">
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-semibold tracking-wide text-ink/80 transition hover:text-ink">
                  {s.title}
                  <span className="flex items-center gap-2 font-normal text-ink/40">
                    {mine.length > 0 && <span className="text-xs tabular-nums">{mine.length}</span>}
                    <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-data-panel-open:rotate-180" />
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel className={panel}>
                <Accordion.Root className="space-y-1.5 px-3 pb-4">
                  {mine.map((e, i) => (
                    <Card
                      key={e.public_id}
                      entry={e}
                      first={i === 0}
                      last={i === mine.length - 1}
                      busy={rewriting === e.public_id}
                      edit={(change) => edit(e.public_id, change)}
                      editRaw={(t) => editRaw(e.public_id, t)}
                      move={(up) => move(e.public_id, up)}
                      remove={() => remove(e.public_id)}
                      rewrite={() => rewrite(e.public_id)}
                    />
                  ))}
                  <New kind={kind} add={add} />
                </Accordion.Root>
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </div>
  );
}

// One entry, folded to its title and its organization and dates; open, every field saves itself
function Card({
  entry,
  first,
  last,
  busy,
  edit,
  editRaw,
  move,
  remove,
  rewrite,
}: {
  entry: Entry;
  first: boolean;
  last: boolean;
  busy: boolean;
  edit: (change: (d: ExperienceData) => ExperienceData) => void;
  editRaw: (text: string) => void;
  move: (up: boolean) => void;
  remove: () => void;
  rewrite: () => void;
}) {
  const s = sections[entry.type];
  const d = entry.data;
  // what a first press on Remove or Rewrite asked about: a second one does it (there's no undo here)
  const [asking, setAsking] = useState<"remove" | "rewrite" | null>(null);
  const [adding, setAdding] = useState(false);
  const range = d.start ? `${d.start.slice(0, 4)}${d.end ? `–${d.end.slice(0, 4)}` : "–now"}` : "";
  const sub = [d.organization, range].filter(Boolean).join(", ");
  const second = (what: "remove" | "rewrite", act: () => void) => () => {
    if (asking !== what) return setAsking(what);
    setAsking(null);
    act();
  };
  return (
    <Accordion.Item value={entry.public_id} className="rounded-xl bg-mist/60">
      <Accordion.Header>
        <Accordion.Trigger className="group/e flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-ink/5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{d.title}</span>
            {sub && <span className="block truncate text-xs text-ink/50">{sub}</span>}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-ink/40 transition-transform duration-200 group-data-panel-open/e:rotate-180" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        {/* while Rayume rewrites it, nothing here can change: its answer replaces the whole entry */}
        <fieldset disabled={busy} aria-busy={busy} className="space-y-1.5 p-2 disabled:opacity-60">
          <Labeled label={s.name}>
            <Text value={d.title} label={s.name} maxLength={caps.title} onSave={(t) => edit((x) => ({ ...x, title: tidy(t) }))} className="font-medium" />
          </Labeled>
          <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2">
            <Labeled label={s.org}>
              <Text value={d.organization ?? ""} label={s.org} maxLength={caps.organization} empty onSave={(t) => edit((x) => ({ ...x, organization: tidy(t) || null }))} />
            </Labeled>
            <Labeled label="Location (optional)">
              <Text value={d.location ?? ""} label="Location" placeholder="City, or Remote" maxLength={caps.location} empty onSave={(t) => edit((x) => ({ ...x, location: tidy(t) || null }))} />
            </Labeled>
          </div>
          <div>
            <span className="mb-1 block text-xs font-medium text-ink/55">Dates</span>
            <Dates start={d.start} end={d.end} onChange={(start, end) => edit((x) => ({ ...x, start, end }))} />
          </div>
          {(d.bullets.length > 0 || adding) && <span className="block pt-1 text-xs font-medium text-ink/55">Bullets</span>}
          {d.bullets.map((b, n) => (
            <div key={n} className="relative">
              <Text
                value={plain(b)}
                label={`Bullet ${n + 1}`}
                multiline
                maxLength={caps.bullet}
                // an untouched bullet keeps its bold and italic; the × deletes one (an emptied field isn't saved)
                onSave={(t) => edit((x) => ({ ...x, bullets: x.bullets.map((was, j) => (j !== n || tidy(t) === tidy(plain(was)) ? was : tidy(t))) }))}
                className="pr-8"
              />
              <button
                type="button"
                aria-label={`Delete bullet ${n + 1}`}
                title="Delete this bullet"
                onClick={() => edit((x) => ({ ...x, bullets: x.bullets.filter((_, j) => j !== n) }))}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full text-ink/35 transition hover:bg-error/25 hover:text-error-text pointer-coarse:size-8"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </div>
          ))}
          {adding && (
            <Text
              value=""
              label="New bullet"
              placeholder="What you built, and what changed because of it"
              multiline
              late
              empty
              autoFocus
              maxLength={caps.bullet}
              onSave={(t) => {
                if (tidy(t)) edit((x) => ({ ...x, bullets: [...x.bullets, tidy(t)] }));
                setAdding(false);
              }}
            />
          )}
          <Labeled label="Hard skills, comma separated">
            <Text value={d.hard_skills.join(", ")} label="Hard skills" placeholder="Python, PostgreSQL" empty onSave={(t) => edit((x) => ({ ...x, hard_skills: skills(t) }))} />
          </Labeled>
          <Labeled label="Soft skills, comma separated">
            <Text value={d.soft_skills.join(", ")} label="Soft skills" placeholder="Mentoring, Code review" empty onSave={(t) => edit((x) => ({ ...x, soft_skills: skills(t) }))} />
          </Labeled>
          {/* an entry filled in by hand has none until you write one; Rewrite with Rayume turns it into the fields above */}
          <Labeled label="In your own words, for Rewrite with Rayume (optional)">
            <Text value={entry.raw_text} label="In your own words" placeholder={s.prompt} multiline maxLength={caps.raw} onSave={editRaw} className="text-ink/75" />
          </Labeled>
          <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
            <div className="flex items-center gap-0.5">
              {!adding && d.bullets.length < caps.bullets && (
                <button type="button" onClick={() => setAdding(true)} className={`${quiet} pointer-coarse:min-h-11`}>
                  <Plus aria-hidden className="size-3.5" />
                  Add bullet
                </button>
              )}
              <button type="button" aria-label={`Move ${d.title} up`} title="Move up" disabled={first} onClick={() => move(true)} className={`${quiet} disabled:opacity-30 pointer-coarse:min-h-11`}>
                <ArrowUp aria-hidden className="size-3.5" />
              </button>
              <button type="button" aria-label={`Move ${d.title} down`} title="Move down" disabled={last} onClick={() => move(false)} className={`${quiet} disabled:opacity-30 pointer-coarse:min-h-11`}>
                <ArrowDown aria-hidden className="size-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-0.5">
              {/* the only AI call on this page, and only once there's something in your own words to rewrite */}
              {entry.raw_text.trim() && (
                <button type="button" onClick={second("rewrite", rewrite)} onBlur={() => setAsking(null)} className={`${quiet} pointer-coarse:min-h-11 ${asking === "rewrite" ? "bg-accent/10 text-accent-text" : ""}`}>
                  {busy ? <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Sparkles aria-hidden className="size-3.5" />}
                  {busy ? "Rewriting" : asking === "rewrite" ? "Press again: this replaces your edits" : "Rewrite with Rayume"}
                </button>
              )}
              <button
                type="button"
                onClick={second("remove", remove)}
                onBlur={() => setAsking(null)}
                className={`${quiet} hover:bg-error/25 hover:text-error-text pointer-coarse:min-h-11 ${asking === "remove" ? "bg-error/25 text-error-text" : ""}`}
              >
                <Trash2 aria-hidden className="size-3.5" />
                {asking === "remove" ? "Press again to remove" : `Remove ${s.noun}`}
              </button>
            </div>
          </div>
        </fieldset>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

// The dashed row that opens a new entry's form: its fields, filled in by hand and saved as they are (POST with
// data), so adding an entry spends no AI call. The form stays open, says why, and keeps what you typed if it fails.
function New({ kind, add }: { kind: Kind; add: (kind: Kind, data: ExperienceData) => Promise<Entry> }) {
  const s = sections[kind];
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(empty);
  const set = (patch: Partial<typeof empty>) => setF((was) => ({ ...was, ...patch }));
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!tidy(f.title) && (!s.orgRequired || !!tidy(f.organization));
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={addRow}>
        <Plus aria-hidden className="size-4" />
        Add {s.noun}
      </button>
    );
  const close = () => {
    setF(empty);
    setError(null);
    setOpen(false);
  };
  return (
    <form
      aria-label={`New ${s.noun}`}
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
        })
          .then(close)
          .catch((err) => setError(say(err)))
          .finally(() => setWorking(false));
      }}
      className="rounded-xl bg-surface p-3 ring-1 ring-accent-text/30"
    >
      {/* disabled while it's sent, so nothing typed now is lost when it closes */}
      <fieldset disabled={working} className="space-y-2">
        <p className="text-[13px] font-medium">New {s.noun}</p>
        <Labeled label={s.name}>
          <input autoFocus value={f.title} maxLength={caps.title} onChange={(e) => set({ title: e.target.value })} placeholder={s.example} className={input} />
        </Labeled>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          <Labeled label={s.orgRequired ? s.org : `${s.org} (optional)`}>
            <input value={f.organization} maxLength={caps.organization} onChange={(e) => set({ organization: e.target.value })} className={input} />
          </Labeled>
          <Labeled label="Location (optional)">
            <input value={f.location} maxLength={caps.location} onChange={(e) => set({ location: e.target.value })} placeholder="City, or Remote" className={input} />
          </Labeled>
        </div>
        <div>
          <span className="mb-1 block text-xs font-medium text-ink/55">Dates (optional)</span>
          <Dates start={f.start} end={f.end} onChange={(start, end) => set({ start, end })} />
        </div>
        <span className="block pt-1 text-xs font-medium text-ink/55">Bullets (optional)</span>
        {f.bullets.map((b, n) => (
          <div key={n} className="relative">
            <textarea
              rows={1}
              value={b}
              maxLength={caps.bullet}
              aria-label={`Bullet ${n + 1}`}
              onChange={(e) => set({ bullets: f.bullets.map((x, j) => (j === n ? e.target.value.replace(/\n/g, " ") : x)) })}
              placeholder="What you built, and what changed because of it"
              className={`${input} resize-none pr-8 leading-snug [field-sizing:content]`}
            />
            {f.bullets.length > 1 && (
              <button
                type="button"
                aria-label={`Delete bullet ${n + 1}`}
                title="Delete this bullet"
                onClick={() => set({ bullets: f.bullets.filter((_, j) => j !== n) })}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full text-ink/35 transition hover:bg-error/25 hover:text-error-text pointer-coarse:size-8"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>
        ))}
        {f.bullets.length < caps.bullets && (
          <button type="button" onClick={() => set({ bullets: [...f.bullets, ""] })} className={`${quiet} pointer-coarse:min-h-11`}>
            <Plus aria-hidden className="size-3.5" />
            Add bullet
          </button>
        )}
        <Labeled label="Hard skills, comma separated (optional)">
          <input value={f.hard} onChange={(e) => set({ hard: e.target.value })} placeholder="Python, PostgreSQL" className={input} />
        </Labeled>
        <Labeled label="Soft skills, comma separated (optional)">
          <input value={f.soft} onChange={(e) => set({ soft: e.target.value })} placeholder="Mentoring, Code review" className={input} />
        </Labeled>
        {error && (
          <p role="alert" className="flex items-start gap-1.5 rounded-xl bg-error/15 px-3 py-2 text-[13px] text-error-text">
            <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0 text-error" />
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-1.5 pt-1">
          <button type="button" onClick={close} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink/65 transition hover:bg-ink/5 hover:text-ink disabled:opacity-40 pointer-coarse:py-2.5">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready}
            className="flex items-center gap-1.5 rounded-full bg-accent-deep px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 pointer-coarse:py-2.5"
          >
            {working && <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />}
            {working ? "Adding" : `Add ${s.noun}`}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
