"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, say } from "@/lib/api";
import { Mark } from "../logo";
import { primary, serif } from "../resumes/shared";

// what an app can do with the token (the MCP tools, in words)
const can = [
  "See your profile, experience, saved jobs and resumes",
  "Save jobs and mark them applied",
  "Write new resumes and change them with Rayume's AI",
  "Download your resumes as PDFs",
];

// The consent card. The API checked the app and its redirect before sending you here and checks them again on
// Allow; the redirect is shown so a lookalike app name can't hide where you'd be sent.
export function Connect() {
  const q = useSearchParams();
  const clientId = q.get("client_id") ?? "";
  const redirect = q.get("redirect_uri") ?? "";
  const challenge = q.get("code_challenge") ?? "";
  const state = q.get("state");
  const [app, setApp] = useState<{ client_name: string } | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ client_name: string }>(`/oauth/clients/${encodeURIComponent(clientId)}?${new URLSearchParams({ redirect_uri: redirect })}`).then(setApp, () =>
      setFailed("This link to connect an app isn't valid. Start again from the app."),
    );
  }, [clientId, redirect]);

  const allow = () => {
    setBusy(true);
    api<{ redirect_to: string }>("/oauth/approve", { method: "POST", body: { client_id: clientId, redirect_uri: redirect, code_challenge: challenge, ...(state ? { state } : {}) } }).then(
      (r) => window.location.assign(r.redirect_to),
      (e) => (setFailed(e?.detail === "client_not_found" ? "This link to connect an app isn't valid. Start again from the app." : say(e)), setBusy(false)),
    );
  };
  // only once the API knows this redirect belongs to the app
  const cancel = () => window.location.assign(`${redirect}${redirect.includes("?") ? "&" : "?"}${new URLSearchParams({ error: "access_denied", ...(state ? { state } : {}) })}`);

  if (failed && !app)
    return (
      <section role="alert" className="w-full max-w-md rounded-[28px] bg-surface p-7 ring-1 ring-ink/10">
        <Mark className="h-7 w-auto" />
        <p className="mt-5 text-[15px]">{failed}</p>
      </section>
    );
  if (!app) return <div className="h-80 w-full max-w-md animate-pulse rounded-[28px] bg-mist motion-reduce:animate-none" />;

  const host = (() => {
    try {
      const u = new URL(redirect);
      return u.host || u.protocol;
    } catch {
      return redirect;
    }
  })();
  return (
    <section aria-labelledby="connect-h" className="w-full max-w-md rounded-[28px] bg-surface p-7 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.35)] ring-1 ring-ink/10">
      <Mark className="h-7 w-auto" />
      <h1 id="connect-h" className={`${serif} mt-5 text-[1.9rem] leading-tight tracking-[-0.02em]`}>
        Connect {app.client_name} to Rayume
      </h1>
      <p className="mt-3 text-[15px] text-ink/70">It will be able to:</p>
      <ul className="mt-2 grid gap-1.5 text-[15px]">
        {can.map((c) => (
          <li key={c} className="flex gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-deep" />
            {c}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-ink/60">
        It can&apos;t delete anything. You&apos;ll go back to <span className="font-medium text-ink/80">{host}</span>. Disconnect it any time in Settings, Connected apps.
      </p>
      {failed && (
        <p role="alert" className="mt-4 text-sm text-error-text">
          {failed}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={allow} disabled={busy} className={`${primary} pointer-coarse:py-3 disabled:opacity-60`}>
          {busy ? "Connecting…" : "Allow"}
        </button>
        <button type="button" onClick={cancel} disabled={busy} className="rounded-full px-4 py-2 text-sm font-medium text-ink/70 ring-1 ring-ink/15 transition hover:bg-ink/5 pointer-coarse:min-h-11">
          Cancel
        </button>
      </div>
    </section>
  );
}
