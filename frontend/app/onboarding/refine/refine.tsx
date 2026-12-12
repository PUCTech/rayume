"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { ApiError } from "@/lib/auth";
import { importCv } from "@/lib/experiences";
import { createResume, pdfUrl } from "@/lib/resumes";
import { FieldError } from "../../(auth)/form";
import { serif } from "../../resumes/shared";
import { Pdf } from "../../templates/pdf";
import { templates } from "../../templates/data";
import { Actions, heading, next as button } from "../shell";
import { readOnboarding, saveOnboarding } from "../store";

const secondary = "inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-ink/75 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25 pointer-coarse:py-3";

// what to tell the user when a call fails; "empty" means there's nothing to write a resume from (the CV step uses it too)
export function explain(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 0) return "We couldn't reach Rayume. Check your connection and try again.";
    if (e.status === 429) return "That's a lot of tries in a minute. Wait a moment and try again.";
    if (e.status === 400 && e.detail === "no_experiences") return "empty";
    if (e.status === 401) return "Your session ended. Sign in again to carry on.";
    return "Rayume stumbled on that one. Try again; it usually works the second time.";
  }
  return e instanceof Error ? e.message : "Something broke. Try again.";
}

// The real thing: the CV becomes entries in your experience (POST /experiences/import), Gemini writes a resume from
// them (POST /resumes), and the PDF is typeset (renders). Each step is remembered in this tab, so Try again, Back or a
// reload picks up where it stopped instead of importing the CV twice.
export function Refine() {
  const [{ cv, template, imported }] = useState(readOnboarding);
  const t = templates.find((x) => x.file === template)!;
  const reading = !!cv && imported !== cv;
  const steps = [...(reading ? ["Reading your CV and pulling out your skills"] : []), "Writing your resume", `Typesetting it in ${t.name}`];
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [pdf, setPdf] = useState<{ url: string; id: string; version: number } | null>(null);
  const [saving, setSaving] = useState(false);
  // Gemini's free tier sometimes answers "busy" and the API retries with backoff: say so instead of spinning silently
  const [slowAt, setSlowAt] = useState(-1);
  const slow = slowAt === step && !pdf && !error;
  useEffect(() => {
    if (pdf || error) return;
    const id = setTimeout(() => setSlowAt(step), 25_000);
    return () => clearTimeout(id);
  }, [step, pdf, error]);

  const run = useCallback(async () => {
    setError("");
    let at = 0;
    try {
      const kept = readOnboarding();
      if (kept.cv && kept.imported !== kept.cv) {
        setStep(at);
        await importCv(kept.cv);
        saveOnboarding({ imported: kept.cv });
        at++;
      }
      setStep(at);
      let resume = kept.resume?.template === template ? kept.resume : null;
      if (!resume) {
        const made = await createResume("My resume", template);
        resume = { id: made.public_id, version: made.version, template };
        saveOnboarding({ resume });
      }
      setStep(++at);
      const url = await pdfUrl(resume.id, resume.version);
      setStep(++at);
      setPdf({ url, id: resume.id, version: resume.version });
    } catch (e) {
      setError(explain(e));
    }
  }, [template]);

  // once per visit: development's strict mode mounts twice, and a second import would duplicate the entries
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run();
  }, [run]);

  // a fresh signed link (they last minutes), fetched and saved under a real name
  const download = async () => {
    if (!pdf) return;
    setSaving(true);
    try {
      const blob = await (await fetch(await pdfUrl(pdf.id, pdf.version))).blob();
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "resume.pdf" });
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setError(explain(e));
    }
    setSaving(false);
  };

  const done = !!pdf;
  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>{done ? "Here's your resume" : error === "empty" ? "Nothing to write from yet" : error ? "Rayume hit a snag" : "Rayume is on it"}</h1>
      <p className="mt-3 text-ink/65">
        {done
          ? "Written from your experience. Read every line: if something's off, fix it in Experience and make a new one."
          : error === "empty"
            ? "Your experience is empty, so there's no resume to write."
            : error
              ? "Nothing was lost. What's done stays done."
            : slow
            ? "Taking longer than usual. The AI is busy right now, and Rayume keeps trying."
            : "This takes about half a minute."}
      </p>

      {!done && error !== "empty" && (
        <ol className="mt-7 grid gap-3.5">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 motion-reduce:transition-none ${i <= step ? "text-ink" : "text-ink/40"}`}>
              <span
                aria-hidden
                className={`grid size-6 shrink-0 place-items-center rounded-full transition duration-300 motion-reduce:transition-none ${i < step ? "bg-accent-deep text-white" : i === step ? (error ? "ring-2 ring-error ring-inset" : "animate-pulse ring-2 ring-accent-deep/60 ring-inset motion-reduce:animate-none") : "ring-1 ring-ink/15 ring-inset"}`}
              >
                {i < step && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              {s}
              {i < step && <span className="sr-only">, done</span>}
            </li>
          ))}
        </ol>
      )}
      <p role="status" className="sr-only">
        {done ? "Your resume is ready" : error ? "" : `${steps[step] ?? ""}…`}
      </p>

      {error === "empty" ? (
        <div className="mt-7 rounded-2xl bg-accent/10 px-4 py-3 text-sm text-accent-text">
          Rayume needs something to write from.{" "}
          <Link href="/onboarding/cv" className="font-medium underline underline-offset-2">
            Add your CV
          </Link>{" "}
          or{" "}
          <Link href="/settings/experience" className="font-medium underline underline-offset-2">
            fill in your experience
          </Link>
          .
        </div>
      ) : (
        error && (
          <div className="mt-6 grid justify-items-start gap-3">
            <FieldError id="refine-error">{error}</FieldError>
            <button type="button" onClick={run} className={secondary}>
              Try again
            </button>
          </div>
        )
      )}

      {done && (
        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10 transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
          <Pdf src={pdf.url} title="Your resume" />
        </div>
      )}

      <Actions back="/onboarding/template">
        {done ? (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link href="/settings/experience" className="px-2 py-3.5 text-[15px] font-medium text-ink/60 transition hover:text-ink">
              Edit experience
            </Link>
            <button type="button" onClick={download} disabled={saving} className={`${button} disabled:opacity-70`}>
              {saving ? "Downloading…" : "Download PDF"}
            </button>
          </div>
        ) : (
          <Link href="/resumes" className="px-2 py-3.5 text-[15px] font-medium text-ink/60 transition hover:text-ink">
            Finish later
          </Link>
        )}
      </Actions>
    </div>
  );
}
