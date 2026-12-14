"use client";

import { useState } from "react";
import { api, say, type Experience, type JobPosting, type Resume, type ResumeItem } from "@/lib/api";
import { logout } from "@/lib/auth";
import { DownloadSimple, Trash } from "@/components/icons";
import { PageHeader } from "../../resumes/shared";
import { useMe } from "../../resumes/store";
import { FormSkeleton } from "../../skeletons";
import { toast } from "../../toast";

export function AccountPage() {
  const me = useMe();
  return (
    <div className="text-ink">
      <PageHeader title="Account and data" className="max-w-2xl" />
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-8 sm:px-6">{me ? <Account username={me.username} /> : <FormSkeleton fields={2} />}</main>
    </div>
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
  const row = "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-ink/10";
  return (
    <section aria-label="Your data and account" className="grid gap-3">
      <div className={row}>
        <div className="min-w-0">
          <p className="text-[15px] font-medium">Download your data</p>
          <p className="text-[13px] text-ink/60">Your profile, experience, jobs and every resume, as one JSON file.</p>
        </div>
        <button type="button" onClick={download} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink/80 ring-1 ring-ink/15 transition hover:bg-ink/5 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
          <DownloadSimple aria-hidden className="size-4" />
          {busy === "data" ? "Preparing…" : "Download"}
        </button>
      </div>
      <div className={row}>
        <div className="min-w-0">
          <p className="text-[15px] font-medium">Delete account</p>
          <p className="text-[13px] text-ink/60">You can&apos;t sign in to it again. To have your data erased too, write to us (Help, Contact us).</p>
        </div>
        <button type="button" onClick={remove} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-error-text ring-1 ring-error/30 transition hover:bg-error/10 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
          <Trash aria-hidden className="size-4" />
          {busy === "delete" ? "Closing…" : "Delete account"}
        </button>
      </div>
      {failed && (
        <p role="alert" className="text-sm text-error-text">
          {failed}
        </p>
      )}
    </section>
  );
}
