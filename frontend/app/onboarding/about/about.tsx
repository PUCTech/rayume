"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authed, type User } from "@/lib/auth";
import { FieldError, input } from "../../(auth)/form";
import { serif } from "../../resumes/shared";
import { Actions, heading, next as button } from "../shell";
import { readOnboarding } from "../store";

// PATCH /me's limits (docs/backend/endpoints/users.md)
const fields = [
  { k: "profession", label: "What you do", max: 100, autoComplete: "organization-title", placeholder: "CS student, Backend Developer" },
  { k: "phone", label: "Phone", max: 30, autoComplete: "tel", type: "tel", placeholder: "+55 11 99999-0000" },
  { k: "address", label: "City", max: 200, autoComplete: "address-level2", placeholder: "São Paulo, Brazil" },
] as const;
type Values = Record<(typeof fields)[number]["k"], string>;

// The details that go at the top of every resume, saved to the account. All optional: Skip leaves them as they are.
// After the CV step they're already filled from it (the import fills empty profile fields), so this is a check.
export function About() {
  const router = useRouter();
  // null until loaded: saving before then would send empty fields and clear what the CV filled in
  const [v, setV] = useState<Values | null>(null);
  const [fromCv, setFromCv] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // GET /me, not the cached session: the CV step's import just changed the profile
  useEffect(() => {
    const show = (u: User) => {
      setV({ profession: u.profession ?? "", phone: u.phone ?? "", address: u.address ?? "" });
      setFromCv(!!readOnboarding().imported && !!(u.profession || u.phone || u.address));
    };
    // failing, the form stays locked rather than save blanks over the profile; Skip still moves on
    authed<User>("GET", "/me").then(show, () => setError("We couldn't load your details. Reload, or skip this for now."));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!v) return;
    setBusy(true);
    setError("");
    try {
      // empty means none: the API takes null for each of these
      await authed("PATCH", "/me", Object.fromEntries(Object.entries(v).map(([k, s]) => [k, s.trim() || null])));
      router.push("/onboarding/template");
    } catch (err) {
      setBusy(false);
      setError(err instanceof ApiError && err.status === 422 ? "Check your details and try again." : "We couldn't save that. Try again in a moment.");
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>The top of your resume</h1>
      <p className="mt-3 text-ink/65">
        {fromCv ? "Filled in from your CV. Check it: recruiters look here first." : "Recruiters look here first."} You can change it later in Personal information.
      </p>
      <div className="mt-7 grid gap-4">
        {fields.map((f) => (
          <label key={f.k} className="block text-sm font-medium">
            {f.label}
            <input
              name={f.k}
              type={"type" in f ? f.type : "text"}
              value={v?.[f.k] ?? ""}
              disabled={!v}
              maxLength={f.max}
              autoComplete={f.autoComplete}
              placeholder={f.placeholder}
              onChange={(e) => v && setV({ ...v, [f.k]: e.target.value })}
              className={`${input} font-normal`}
            />
          </label>
        ))}
      </div>
      {error && <FieldError id="about-error">{error}</FieldError>}
      <Actions back="/onboarding/cv" skip="/onboarding/template">
        <button type="submit" disabled={busy || !v} className={`${button} disabled:opacity-70`}>
          {busy ? "Saving…" : "Continue"}
        </button>
      </Actions>
    </form>
  );
}
