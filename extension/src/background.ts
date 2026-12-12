import { API, type Command, type Entry, type Job, type Me } from "./state";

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
async function read(key: string): Promise<Entry | undefined> {
  return (await chrome.storage.local.get(key))[key] as Entry | undefined;
}
async function write(key: string, change: Partial<Entry>) {
  const current = await read(key);
  await chrome.storage.local.set({ [key]: { messages: [], phase: "idle", ...current, ...change } });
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
  return "Something went wrong on our side. Try again.";
}

// ---- the work ----
async function savePosting(key: string, job: Job): Promise<string> {
  const entry = await read(key);
  if (entry?.postingId) return entry.postingId;
  await write(key, { step: "Saving the job" });
  const posting = await api<{ public_id: string }>("/job-postings", {
    method: "POST",
    body: JSON.stringify({ title: job.title, company: job.company || "Unknown company", url: job.url, description: job.description }),
  });
  await write(key, { postingId: posting.public_id });
  return posting.public_id;
}

type Render = { status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

// the PDF of a version: queue it (or find it), then poll until it compiles; returns a signed URL good for 5 minutes
async function pdfUrl(resumeId: string, version: number): Promise<string> {
  const path = `/resumes/${resumeId}/renders/pdf?version=${version}`;
  let render = await api<Render>(path, { method: "POST" });
  for (let i = 0; render.status !== "ok"; i++) {
    if (render.status === "failed" || i > 60) throw new ApiError(500, render.error ?? "render_failed");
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

async function tailor(key: string, job: Job) {
  await write(key, { job, phase: "tailoring", startedAt: Date.now(), error: undefined });
  try {
    const postingId = await savePosting(key, job);
    await write(key, { step: "Writing your resume" });
    const resume = await api<{ public_id: string; version: number }>("/resumes", {
      method: "POST",
      body: JSON.stringify({ title: `${job.company}, ${job.title}`.slice(0, 200), template: "classic", job_posting_id: postingId }),
    });
    await write(key, { resumeId: resume.public_id, version: resume.version, step: "Compiling the PDF" });
    await pdfUrl(resume.public_id, resume.version);
    await write(key, {
      phase: "ready",
      step: undefined,
      messages: [{ from: "rayume", text: `Your resume for ${job.company || "this job"} is ready. Ask me for any change, like "make the summary shorter".` }],
    });
  } catch (e) {
    const entry = await read(key);
    await write(key, { phase: entry?.postingId ? "saved" : "idle", step: undefined, error: explain(e) });
  }
}

async function change(key: string, message: string) {
  const entry = await read(key);
  if (!entry?.resumeId) return;
  const messages = [...entry.messages, { from: "you" as const, text: message }];
  await write(key, { phase: "changing", startedAt: Date.now(), error: undefined, messages, step: "Updating your resume" });
  try {
    const resume = await api<{ version: number; reply: string }>(`/resumes/${entry.resumeId}/changes`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
    await write(key, { step: "Compiling the PDF", version: resume.version });
    await pdfUrl(entry.resumeId, resume.version);
    await write(key, { phase: "ready", step: undefined, messages: [...messages, { from: "rayume", text: resume.reply }] });
  } catch (e) {
    await write(key, { phase: "ready", step: undefined, error: explain(e) });
  }
}

chrome.runtime.onMessage.addListener((command: Command, _sender, reply) => {
  const run = async () => {
    switch (command.type) {
      case "session":
        // with no experience to write from, the popup hides Tailor instead of letting it fail
        return accessToken().then(
          () => Promise.all([api<Me>("/me"), api<unknown[]>("/experiences")]).then(
            ([me, list]) => ({ signedIn: true, hasExperience: list.length > 0, me }),
            (e) => ({ signedIn: !(e instanceof SignedOut) }), // unknown: keep Tailor, its own call explains a failure
          ),
          () => ({ signedIn: false }),
        );
      case "logout":
        // the site's session too: the extension has none of its own (it signs in with the site's refresh cookie)
        await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" }).catch(() => undefined);
        await chrome.storage.session.remove("token");
        return null;
      case "save":
        return void busy(() => save(command.key, command.job));
      case "tailor":
        return void busy(() => tailor(command.key, command.job));
      case "change":
        return void busy(() => change(command.key, command.message));
      case "pdf": {
        const entry = await read(command.key);
        return entry?.resumeId && entry.version ? pdfUrl(entry.resumeId, entry.version).catch(() => null) : null;
      }
    }
  };
  run().then(reply);
  return true; // reply comes asynchronously
});
