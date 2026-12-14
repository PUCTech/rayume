import { API, diffResume, type Change, type Command, type Entry, type Job, type Me } from "./state";

// The service worker: signs in with the site's refresh cookie, calls the API and writes each job's progress to
// chrome.storage.local, where the popup reads it. It outlives the popup, so a tailoring keeps going after a click away.

class SignedOut extends Error {}
class ApiError extends Error {
  constructor(readonly status: number, readonly detail: string) {
    super(detail);
  }
}

// ---- auth (docs/extension/README.md#signing-in) ----
// The access token lives in chrome.storage.session: in memory, shared by the worker's restarts, gone with the browser.
type Token = { access: string; exp: number };

async function refresh(): Promise<string> {
  // One refresh at a time from the extension. A site tab refreshing at the same moment is covered by the API's
  // grace window (auth.md, POST /auth/refresh).
  return navigator.locks.request("rayume:refresh", async () => {
    const { token } = (await chrome.storage.session.get("token")) as { token?: Token };
    if (token && token.exp - Date.now() > 30_000) return token.access; // another call refreshed while we waited
    const res = await fetch(`${API}/auth/refresh`, { method: "POST", credentials: "include" });
    if (!res.ok) {
      await chrome.storage.session.remove("token");
      throw new SignedOut();
    }
    const body = (await res.json()) as { access_token: string; expires_in: number };
    await chrome.storage.session.set({ token: { access: body.access_token, exp: Date.now() + body.expires_in * 1000 } });
    return body.access_token;
  });
}

async function accessToken(): Promise<string> {
  const { token } = (await chrome.storage.session.get("token")) as { token?: Token };
  return token && token.exp - Date.now() > 30_000 ? token.access : refresh();
}

async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await accessToken()}` },
  });
  if (res.status === 401 && retry) {
    await chrome.storage.session.remove("token");
    return api(path, init, false);
  }
  if (res.status === 401) throw new SignedOut();
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, typeof body?.detail === "string" ? body.detail : "error");
  return body as T;
}

// ---- state ----
// Who's signed in, cached beside the token. A job's entry belongs to one account: read() ignores another's, and write()
// starts it over, so switching accounts on one browser never shows or reuses someone else's jobs and resumes.
async function whoami(): Promise<string> {
  const { user } = (await chrome.storage.session.get("user")) as { user?: string };
  if (user) return user;
  const me = await api<Me>("/me");
  await chrome.storage.session.set({ user: me.public_id });
  return me.public_id;
}
async function read(key: string): Promise<Entry | undefined> {
  const entry = (await chrome.storage.local.get(key))[key] as Entry | undefined;
  return entry?.user === (await whoami()) ? entry : undefined;
}
async function write(key: string, change: Partial<Entry>) {
  const current = await read(key);
  await chrome.storage.local.set({ [key]: { messages: [], phase: "idle", ...current, ...change, user: await whoami() } });
}
async function forgetJobs() {
  const all = await chrome.storage.local.get(null);
  await chrome.storage.local.remove(Object.keys(all).filter((k) => k.startsWith("job:")));
}

// A finished job while the popup is closed: a tick (or ! when it failed) on the toolbar icon. The popup clears it.
function badge(ok: boolean) {
  void chrome.action.setBadgeBackgroundColor({ color: ok ? "#1E7B52" : "#C2362B" }); // success / error tokens
  void chrome.action.setBadgeText({ text: ok ? "✓" : "!" });
}

// Chrome stops an idle worker after 30 s; a Gemini call takes longer. Any extension API call resets that timer.
async function busy<T>(work: () => Promise<T>): Promise<T> {
  const ping = setInterval(() => chrome.runtime.getPlatformInfo(), 20_000);
  try {
    return await work();
  } finally {
    clearInterval(ping);
  }
}

// what the user reads when a step fails; the API's codes are in docs/backend/endpoints/
function explain(error: unknown): string {
  if (error instanceof SignedOut) return "signed_out";
  if (!(error instanceof ApiError)) return "Rayume didn't answer. Check your connection and try again.";
  if (error.status === 429) return "That's a lot of requests in a minute. Wait a moment and try again.";
  if (error.detail === "no_experiences") return "no_experiences";
  if (error.status === 502) return "The AI didn't come through this time. Try again.";
  if (error.status === 404) return "That's no longer on your Rayume. It may have been deleted on the site.";
  if (error.status === 413 || error.status === 422) return "Rayume couldn't read this job. Reload it on LinkedIn and try again.";
  if (error.detail === "render_failed") return "The PDF didn't compile. Try again.";
  // nothing picked the render up in 90 s: the resume is written, Try again only waits for its PDF again
  if (error.detail === "render_timeout") return "Your resume is written, but its PDF is taking longer than usual. Try again in a minute.";
  return "Something went wrong on our side. Try again.";
}

// ---- the work ----
async function savePosting(key: string, job: Job): Promise<string> {
  const entry = await read(key);
  if (entry?.postingId) return entry.postingId;
  await write(key, { step: "Saving the job" });
  // already saved (on the site, in another browser, before a reinstall): use it instead of saving a second copy
  const id = linkedinId(job.url);
  const saved = (await api<{ public_id: string; url: string | null }[]>("/job-postings")).find((p) => p.url && linkedinId(p.url) === id);
  const posting =
    saved ??
    (await api<{ public_id: string }>("/job-postings", {
      method: "POST",
      // the API's caps; a page can hold a longer title. The logo's URL is LinkedIn's: the API keeps its own copy
      body: JSON.stringify({ title: job.title.slice(0, 200), company: (job.company || "Unknown company").slice(0, 200), url: job.url, description: job.description, logo_source: job.logo || null }),
    }));
  await write(key, { postingId: posting.public_id });
  return posting.public_id;
}
const linkedinId = (url: string) => url.match(/linkedin\.com\/jobs\/view\/(\d+)/)?.[1] ?? url;

type Render = { status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

// the PDF of a version: queue it (or find it), then poll until it compiles; returns a signed URL good for 5 minutes.
// One poll per version, shared: a retry or the popup asking while one is running joins it instead of adding another.
const polls = new Map<string, Promise<string>>();
function pdfUrl(resumeId: string, version: number): Promise<string> {
  const path = `/resumes/${resumeId}/renders/pdf?version=${version}`;
  let poll = polls.get(path);
  if (!poll) {
    poll = pollRender(path).finally(() => polls.delete(path));
    polls.set(path, poll);
  }
  return poll;
}
async function pollRender(path: string): Promise<string> {
  let render = await api<Render>(path, { method: "POST" });
  for (let i = 0; render.status !== "ok"; i++) {
    if (render.status === "failed") throw new ApiError(500, "render_failed");
    if (i > 60) throw new ApiError(500, "render_timeout");
    await new Promise((r) => setTimeout(r, 1500));
    render = await api<Render>(path);
  }
  return render.url!;
}

async function save(key: string, job: Job) {
  await write(key, { job, phase: "saving", startedAt: Date.now(), error: undefined });
  try {
    await savePosting(key, job);
    await write(key, { phase: "saved", step: undefined });
  } catch (e) {
    await write(key, { phase: "idle", step: undefined, error: explain(e) });
  }
}

// What the rewrite changed, for the chat: a tailoring against the Master Resume (your experiences and summary), a
// change or a Tailor again against the version before. Only a nicety: if reading fails, the chat just has no diff.
type Content = { profile: { summary: string | null }; entries: { title: string; organization: string | null; start: string | null; bullets: string[] }[] };
const asSide = (c: Content) => ({ summary: c.profile.summary, entries: c.entries });
async function changesFrom(resumeId: string, version: number): Promise<Change[] | undefined> {
  const side = (n: number) => api<{ content: Content }>(`/resumes/${resumeId}/versions/${n}`).then((r) => asSide(r.content));
  if (version > 1) {
    const [before, now] = await Promise.all([side(version - 1), side(version)]);
    return diffResume(before, now);
  }
  const [me, experiences, now] = await Promise.all([api<{ summary: string | null }>("/me"), api<{ data: Content["entries"][number] }[]>("/experiences"), side(version)]);
  return diffResume({ summary: me.summary, entries: experiences.map((e) => e.data) }, now);
}

async function tailor(key: string, job: Job) {
  await write(key, { job, phase: "tailoring", startedAt: Date.now(), error: undefined });
  try {
    // a retry after the PDF failed: the resume is written, so only compile it again (no second AI call)
    let resume = await read(key).then((e) => (e?.resumeId && e.version ? { public_id: e.resumeId, version: e.version } : null));
    if (!resume) {
      const create = async () => {
        const postingId = await savePosting(key, job);
        await write(key, { step: "Writing your resume" });
        return api<{ public_id: string; version: number }>("/resumes", {
          method: "POST",
          body: JSON.stringify({ title: `${job.company}, ${job.title}`.slice(0, 200), template: "classic", job_posting_id: postingId }),
        });
      };
      resume = await create().catch(async (e) => {
        // the job was deleted on the site since it was saved here: save it again, once
        if (!(e instanceof ApiError && e.detail === "job_posting_not_found")) throw e;
        await write(key, { postingId: undefined });
        return create();
      });
      await write(key, { resumeId: resume.public_id, version: resume.version });
    }
    await write(key, { step: "Compiling the PDF" });
    const [, changes] = await Promise.all([pdfUrl(resume.public_id, resume.version), changesFrom(resume.public_id, resume.version).catch(() => undefined)]);
    await write(key, {
      phase: "ready",
      step: undefined,
      messages: [{ from: "rayume", text: `Your resume for ${job.company || "this job"} is ready. Ask me for any change, like "make the summary shorter".`, changes }],
    });
    badge(true);
  } catch (e) {
    const entry = await read(key).catch(() => undefined);
    await write(key, { phase: entry?.postingId ? "saved" : "idle", step: undefined, error: explain(e) });
    badge(false);
  }
}

// A change asked for in the chat, or (no message) the whole resume tailored again from the current Master Resume.
async function change(key: string, message?: string) {
  const entry = await read(key);
  if (!entry?.resumeId) return;
  const messages = message ? [...entry.messages, { from: "you" as const, text: message }] : entry.messages;
  await write(key, { phase: "changing", startedAt: Date.now(), error: undefined, messages, step: message ? "Updating your resume" : "Rewriting from your Master Resume" });
  try {
    const resume = message
      ? await api<{ version: number; reply: string }>(`/resumes/${entry.resumeId}/changes`, { method: "POST", body: JSON.stringify({ message }) })
      : { ...(await api<{ version: number }>(`/resumes/${entry.resumeId}/regenerate`, { method: "POST", body: "{}" })), reply: "Tailored it again from your Master Resume, as it is now." };
    await write(key, { step: "Compiling the PDF", version: resume.version });
    const [, changes] = await Promise.all([pdfUrl(entry.resumeId, resume.version), changesFrom(entry.resumeId, resume.version).catch(() => undefined)]);
    await write(key, { phase: "ready", step: undefined, messages: [...messages, { from: "rayume", text: resume.reply, changes }] });
    badge(true);
  } catch (e) {
    // the resume was deleted on the site: back to the saved job, so Tailor can write a new one
    const gone = e instanceof ApiError && e.status === 404;
    await write(key, gone ? { phase: "saved", step: undefined, resumeId: undefined, version: undefined, messages: [], error: explain(e) } : { phase: "ready", step: undefined, error: explain(e) });
    badge(false);
  }
}

chrome.runtime.onMessage.addListener((command: Command, _sender, reply) => {
  const run = async () => {
    switch (command.type) {
      case "session":
        // with no experience to write from, the popup hides Tailor instead of letting it fail
        return accessToken().then(
          () => Promise.all([api<Me>("/me"), api<unknown[]>("/experiences")]).then(
            async ([me, list]) => {
              await chrome.storage.session.set({ user: me.public_id }); // the site may have switched accounts since
              return { signedIn: true, hasExperience: list.length > 0, me };
            },
            (e) => ({ signedIn: !(e instanceof SignedOut) }), // unknown: keep Tailor, its own call explains a failure
          ),
          () => ({ signedIn: false }),
        );
      case "logout":
        // the site's session too: the extension has none of its own (it signs in with the site's refresh cookie)
        await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" }).catch(() => undefined);
        await chrome.storage.session.remove(["token", "user"]);
        await forgetJobs();
        return null;
      case "save":
        return void busy(() => save(command.key, command.job));
      case "tailor":
        return void busy(() => tailor(command.key, command.job));
      case "change":
        return void busy(() => change(command.key, command.message));
      case "regenerate":
        return void busy(() => change(command.key));
      case "pdf": {
        const entry = await read(command.key);
        return entry?.resumeId && entry.version ? pdfUrl(entry.resumeId, entry.version).catch(() => null) : null;
      }
    }
  };
  run().then(reply);
  return true; // reply comes asynchronously
});
