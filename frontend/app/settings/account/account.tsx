"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, say, type Experience, type JobPosting, type Resume, type ResumeItem } from "@/lib/api";
import { changePassword, link, logout, type Provider, type User } from "@/lib/auth";
import { CheckCircle, DeviceMobile, DownloadSimple, EnvelopeSimple, Key, Laptop, PuzzlePiece, Trash } from "@/components/icons";
import { FieldError, GitHub, Google, LinkedIn, input } from "../../(auth)/form";
import { PageHeader } from "../../resumes/shared";
import { useMe } from "../../resumes/store";
import { PanelsSkeleton } from "../../skeletons";
import { darkMode } from "@/lib/flags";
import { toast } from "../../toast";

export function AccountPage() {
  const me = useMe();
  return (
    <div className="text-ink">
      <PageHeader title="Account and data" className="max-w-5xl" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
        {me ? (
          // two columns on a wide screen: how you sign in on the left, where you're signed in and your data on the right
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-x-8">
            <div className="grid gap-12">
              <Password hasPassword={me.has_password} />
              <SignIn me={me} />
            </div>
            <div className="grid gap-12">
              <Devices />
              {darkMode && <Appearance />}
              <Account username={me.username} />
            </div>
          </div>
        ) : (
          <PanelsSkeleton />
        )}
      </main>
    </div>
  );
}

const heading = "text-sm font-medium text-ink/60";
const row = "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-ink/10";
const secondary = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11";

// Change the password (the current one first), or set one on an account that signs in with GitHub, Google or
// LinkedIn only. The API signs out every other device when it changes.
function Password({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<{ field: "current" | "next" | "again"; text: string } | null>(null);
  // the API's only rule is 8 to 128 characters (schemas.py); the input caps 128
  const checks = [
    { ok: next.length >= 8, text: "At least 8 characters" },
    { ok: !!again && again === next, text: "Both passwords match" },
  ];
  const [busy, setBusy] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (hasPassword && !current) return setError({ field: "current", text: "Type your current password." });
    if (next.length < 8) return setError({ field: "next", text: "At least 8 characters." });
    if (again !== next) return setError({ field: "again", text: "The passwords don't match." });
    setBusy(true);
    changePassword(hasPassword ? current : null, next)
      .then(() => {
        toast(hasPassword ? "Password changed. Other devices are signed out." : "Password set");
        setOpen(false);
        setCurrent("");
        setNext("");
        setAgain("");
      })
      .catch((e) => setError(e?.detail === "wrong_password" ? { field: "current", text: "That isn't your current password." } : { field: "next", text: say(e) }))
      .finally(() => setBusy(false));
  };
  return (
    <section aria-labelledby="password-h" className="grid gap-3">
      <h2 id="password-h" className={heading}>
        Password
      </h2>
      <div className="rounded-2xl bg-surface ring-1 ring-ink/10">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Key aria-hidden className="size-5 shrink-0 text-ink/50" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">{hasPassword ? "Your password" : "No password yet"}</p>
              <p className="text-[13px] text-ink/60">{hasPassword ? "Changing it signs out your other devices." : "Set one to also sign in with your email."}</p>
            </div>
          </div>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} className={secondary}>
              {hasPassword ? "Change password" : "Set a password"}
            </button>
          )}
        </div>
        {open && (
          <form noValidate onSubmit={submit} className="grid gap-4 border-t border-ink/10 px-4 py-4 transition duration-200 ease-out motion-reduce:transition-none starting:opacity-0">
            {hasPassword && (
              <label className="block text-sm font-medium">
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  onChange={(e) => (setCurrent(e.target.value), setError(null))}
                  aria-invalid={error?.field === "current"}
                  aria-describedby={error?.field === "current" ? "pw-current-error" : undefined}
                  className={`${input} font-normal`}
                />
                {error?.field === "current" && <FieldError id="pw-current-error">{error.text}</FieldError>}
              </label>
            )}
            <label className="block text-sm font-medium">
              New password
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={next}
                onChange={(e) => (setNext(e.target.value), setError(null))}
                aria-invalid={error?.field === "next"}
                aria-describedby={error?.field === "next" ? "pw-next-error pw-checks" : "pw-checks"}
                className={`${input} font-normal`}
              />
              {error?.field === "next" && <FieldError id="pw-next-error">{error.text}</FieldError>}
            </label>
            <label className="block text-sm font-medium">
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={again}
                onChange={(e) => (setAgain(e.target.value), setError(null))}
                aria-invalid={error?.field === "again"}
                aria-describedby={error?.field === "again" ? "pw-again-error pw-checks" : "pw-checks"}
                className={`${input} font-normal`}
              />
              {error?.field === "again" && <FieldError id="pw-again-error">{error.text}</FieldError>}
            </label>
            <ul id="pw-checks" className="grid gap-1.5 text-[13px]">
              {checks.map((c) => (
                <li key={c.text} className={`flex items-center gap-2 transition-colors duration-200 ${c.ok ? "text-success-text" : "text-ink/55"}`}>
                  <CheckCircle aria-hidden weight={c.ok ? "fill" : "regular"} className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${c.ok ? "scale-110" : "text-ink/30"}`} />
                  {c.text}
                  <span className="sr-only">{c.ok ? ": done" : ": not yet"}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="inline-flex items-center rounded-full bg-accent-deep px-4 py-2 text-sm font-medium text-white transition active:scale-[0.97] disabled:opacity-60 pointer-coarse:py-3">
                {busy ? "Saving…" : "Save password"}
              </button>
              <button type="button" onClick={() => (setOpen(false), setError(null), setNext(""), setAgain(""))} className={secondary}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

const providers: { id: Provider; name: string; Logo: () => React.JSX.Element; on: (u: User) => boolean }[] = [
  { id: "github", name: "GitHub", Logo: GitHub, on: (u) => u.github_connected },
  { id: "google", name: "Google", Logo: Google, on: (u) => u.google_connected },
  { id: "linkedin", name: "LinkedIn", Logo: LinkedIn, on: (u) => u.linkedin_connected },
];

// The ways in: each provider connected, or a button to connect it (POST /auth/{provider}/link, then back here)
function SignIn({ me }: { me: User }) {
  const [busy, setBusy] = useState<Provider | "">("");
  const connect = (p: Provider) => {
    setBusy(p);
    link(p, "/settings/account").catch((e) => (toast(say(e), { tone: "error" }), setBusy("")));
  };
  return (
    <section aria-labelledby="signin-h" className="grid gap-3">
      <h2 id="signin-h" className={heading}>
        Sign-in methods
      </h2>
      <ul className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
        <li className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <EnvelopeSimple aria-hidden className="size-5 shrink-0 text-ink/60" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">Email and password</p>
              <p className="truncate text-[13px] text-ink/60">{me.email}</p>
            </div>
          </div>
          <span className={`text-[13px] ${me.has_password ? "text-success-text" : "text-ink/50"}`}>{me.has_password ? "On" : "No password set"}</span>
        </li>
        {providers.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <p className="flex items-center gap-3 text-[15px] font-medium">
              <p.Logo />
              {p.name}
            </p>
            {p.on(me) ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-success-text">
                <CheckCircle aria-hidden weight="fill" className="size-4 text-success" />
                Connected
              </span>
            ) : (
              <button type="button" disabled={!!busy} onClick={() => connect(p.id)} className={secondary}>
                {busy === p.id ? "Opening…" : `Connect ${p.name}`}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Device = { current: boolean; os: string | null; browser: string | null; mobile: boolean; country: string | null; extension: boolean; last_used_at: string };

const regions = new Intl.DisplayNames(["en"], { type: "region" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// A session refreshes about every 15 minutes while it's open, so that's as fine as "last used" gets
function lastUsed(iso: string) {
  const minutes = (Date.now() - Date.parse(iso)) / 60_000;
  if (minutes < 20) return "Active now";
  if (minutes < 60) return `Active ${relative.format(-Math.round(minutes), "minute")}`;
  if (minutes < 60 * 24) return `Active ${relative.format(-Math.round(minutes / 60), "hour")}`;
  return `Active ${relative.format(-Math.round(minutes / (60 * 24)), "day")}`;
}

// Every device signed in to this account (this one first): what it is, where, when it was last used, and whether the
// browser extension rides on it. Signing the others out keeps this one.
function Devices() {
  const [devices, setDevices] = useState<Device[] | null | "failed">(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ sessions: Device[] }>("/auth/sessions").then((r) => setDevices(r.sessions), () => setDevices("failed"));
  }, []);
  const others = Array.isArray(devices) ? devices.filter((d) => !d.current).length : 0;
  const signOut = () => {
    setBusy(true);
    api("/auth/sessions/others", { method: "DELETE" })
      .then(() => (setDevices((ds) => (Array.isArray(ds) ? ds.filter((d) => d.current) : ds)), toast("Signed out of your other devices")), (e) => toast(say(e), { tone: "error" }))
      .finally(() => setBusy(false));
  };
  return (
    <section aria-labelledby="devices-h" className="grid gap-3">
      <h2 id="devices-h" className={heading}>
        Devices
      </h2>
      {devices === "failed" ? (
        <div className={row}>
          <p className="text-[15px] text-ink/70">Couldn&apos;t load your devices. Reload to try again.</p>
        </div>
      ) : (
        <ul aria-busy={devices === null} className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
          {devices === null
            ? [0, 1].map((i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3.5">
                  <span className="size-10 shrink-0 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  <span className="grid gap-2">
                    <span className="h-3.5 w-36 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                    <span className="h-3 w-48 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  </span>
                </li>
              ))
            : devices.map((d, i) => <DeviceRow key={i} device={d} index={i} />)}
          {others > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="text-[13px] text-ink/60">Signing the others out keeps you signed in here.</p>
              <button type="button" disabled={busy} onClick={signOut} className={secondary}>
                {busy ? "Signing out…" : "Sign out everywhere else"}
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

function DeviceRow({ device: d, index }: { device: Device; index: number }) {
  const Icon = d.mobile ? DeviceMobile : Laptop;
  const name = d.browser && d.os ? `${d.browser} on ${d.os}` : (d.browser ?? d.os ?? "Unknown device");
  const where = d.country ? regions.of(d.country) : null;
  return (
    <li
      style={{ transitionDelay: `${index * 40}ms` }}
      className="flex items-center gap-3 px-4 py-3.5 transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0"
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-mist text-ink/70">
        <Icon aria-hidden className="size-5" />
        {d.extension && (
          // the extension signs in with this browser's session, so it shows as a badge on it, not a device of its own
          <span title="Rayume extension" className="absolute -bottom-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-accent-deep text-white ring-2 ring-surface">
            <PuzzlePiece aria-hidden weight="fill" className="size-2.5" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[15px] font-medium">
          {name}
          {d.current && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent-text">This device</span>}
        </p>
        <p className="text-[13px] text-ink/60">
          {[where, d.current ? "Active now" : lastUsed(d.last_used_at), d.extension && "With the extension"].filter(Boolean).join(" · ")}
        </p>
      </div>
    </li>
  );
}

// Your data and the account itself: a copy of everything (the right the privacy page promises), and closing the
// account (DELETE /me: disabled, signed out everywhere; erasing the data is still a request by email).
function Account({ username }: { username: string }) {
  const [busy, setBusy] = useState<"" | "data" | "delete">("");
  const [failed, setFailed] = useState("");
  const download = async () => {
    setBusy("data");
    setFailed("");
    try {
      const [me, experiences, jobs, items] = await Promise.all([api("/me"), api<Experience[]>("/experiences"), api<JobPosting[]>("/job-postings"), api<ResumeItem[]>("/resumes")]);
      const resumes = await Promise.all(items.map((r) => api<Resume>(`/resumes/${r.public_id}`)));
      const full = await Promise.all(jobs.map((j) => api<JobPosting>(`/job-postings/${j.public_id}`)));
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), me, experiences, jobs: full, resumes }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `rayume-${username}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Your data is downloading");
    } catch (e) {
      setFailed(say(e));
    } finally {
      setBusy("");
    }
  };
  const remove = async () => {
    if (prompt(`This closes your account and signs you out everywhere. Type your username (${username}) to confirm.`) !== username) return;
    setBusy("delete");
    try {
      await api("/me", { method: "DELETE" });
      await logout();
      window.location.replace("/");
    } catch (e) {
      setFailed(say(e));
      setBusy("");
    }
  };
  return (
    <section aria-labelledby="data-h" className="grid gap-3">
      <h2 id="data-h" className={heading}>
        Your data
      </h2>
      <div className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/10">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
          <div className="min-w-56 flex-1">
            <p className="text-[15px] font-medium">Download your data</p>
            <p className="text-[13px] text-ink/60">Your profile, experience, jobs and every resume, as one JSON file.</p>
          </div>
          <button type="button" onClick={download} disabled={!!busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
            <DownloadSimple aria-hidden className="size-4" />
            {busy === "data" ? "Preparing…" : "Download"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
          <div className="min-w-56 flex-1">
            <p className="text-[15px] font-medium">Delete account</p>
            <p className="text-[13px] text-ink/60">You can&apos;t sign in to it again. To have your data erased too, write to us (Help, Contact us).</p>
          </div>
          <button type="button" onClick={remove} disabled={!!busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-error-text ring-1 ring-error/30 transition hover:bg-error/10 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
            <Trash aria-hidden className="size-4" />
            {busy === "delete" ? "Closing…" : "Delete account"}
          </button>
        </div>
      </div>
      {failed && (
        <p role="alert" className="text-sm text-error-text">
          {failed}
        </p>
      )}
    </section>
  );
}

const themes = { system: "Match my device", light: "Light", dark: "Dark" } as const;
type Theme = keyof typeof themes;

// Light, dark, or the device's: kept on this device (the root layout's script reads it before the first paint).
// Shown only while dark mode is behind its flag (lib/flags.ts).
function Appearance() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const v = localStorage.getItem("rayume:theme");
      return v === "light" || v === "dark" ? v : "system";
    } catch {
      return "system";
    }
  });
  const choose = (t: Theme) => {
    setTheme(t);
    try {
      if (t === "system") localStorage.removeItem("rayume:theme");
      else localStorage.setItem("rayume:theme", t);
    } catch {}
    window.dispatchEvent(new Event("rayume:theme"));
  };
  return (
    <section aria-labelledby="appearance-h" className="grid gap-3">
      <h2 id="appearance-h" className={heading}>
        Appearance
      </h2>
      <div role="radiogroup" aria-labelledby="appearance-h" className="flex w-fit flex-wrap rounded-full bg-ink/5 p-1">
        {(Object.keys(themes) as Theme[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={() => choose(t)}
            className={`rounded-full px-3.5 py-1.5 text-sm transition duration-200 pointer-coarse:py-2.5 ${theme === t ? "bg-surface font-medium text-ink shadow-sm" : "text-ink/60 hover:text-ink"}`}
          >
            {themes[t]}
          </button>
        ))}
      </div>
    </section>
  );
}
