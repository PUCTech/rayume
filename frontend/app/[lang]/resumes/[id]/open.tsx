"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buttonClass } from "@/components/site";
import { useParams } from "next/navigation";
import { ApiError, renderPdf, say, type Resume } from "@/lib/api";
import { askChange, chatLog, listVersions, restoreVersion, getResume, loadedMe, loadMaster, regenerate, saveMaster, saveVersion, syncedOf, translateResume, useResumes, type ChatLog, type Master } from "../store";
import { Editor } from "../editor";
import { EditorSkeleton } from "./skeleton";
import { master as masterCard } from "../data";
import type { Folded } from "../model";
import { useLang } from "../../lang";
import { source } from "../../templates/mine";

const notHere = { en: "This resume isn't here.", "pt-BR": "Este currículo não está aqui." };

// what a page says while it can't show the resume: not found, or a load that failed
export function Missing({ text }: { text?: string }) {
  const lang = useLang();
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-5">
      <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both">
        <h1 className="font-heading max-w-[20ch] text-[30px] leading-tight tracking-[-0.01em]">{text ?? notHere[lang]}</h1>
        <Link href="/resumes" className={buttonClass({ variant: "secondary", className: "mt-6" })}>
          {lang === "en" ? "Back to your resumes" : "Voltar para seus currículos"}
        </Link>
      </div>
    </div>
  );
}

// a resume with its template's LaTeX: the page has the hand-set ones', an Overleaf import's comes from the API
async function sourceOf(slug: string, tex: Record<string, string>) {
  const template = tex[slug] ?? (await source(slug));
  if (!template) throw new ApiError(502, "preview_failed");
  return template;
}
const withSource = async (resume: Resume, tex: Record<string, string>) => ({ resume, template: await sourceOf(resume.template, tex) });

// The resume in the URL, loaded from the API, in the editor: a resume's current version (each save a new
// version), or the Master Resume (your profile and experiences, each save written back to them).
export function Open({ tex }: { tex: Record<string, string> }) {
  const { id } = useParams<{ id: string }>();
  const list = useResumes();
  const lang = useLang();
  const [loaded, setLoaded] = useState<{ resume?: Resume; master?: Master; error?: string; asked?: boolean; template?: string }>();
  // the resume's chat (GET /chat), kept here so it outlives the editor reopening on a version the chat asked for
  const [log, setLog] = useState<ChatLog>();
  useEffect(() => {
    let gone = false;
    const done = (v: typeof loaded) => !gone && setLoaded(v);
    if (id !== masterCard.id) chatLog(id).then((l) => !gone && setLog(l), () => !gone && setLog([]));
    (id === masterCard.id ? loadMaster().then(async (master) => done({ master, template: await sourceOf(loadedMe()!.preferences.template, tex) })) : getResume(id).then((r) => withSource(r, tex)).then(done)).catch((e) =>
      done({ error: e instanceof ApiError && e.status === 404 ? notHere[lang] : say(e) }),
    );
    return () => {
      gone = true;
    };
  }, [id, lang, tex]);
  if (!loaded) return <EditorSkeleton />;
  if (loaded.error) return <Missing text={loaded.error} />;
  if (loaded.master) return <MasterEditor m={loaded.master} template={loaded.template!} />;
  const r = loaded.resume!;
  // the card from the list, so a rename shows; until the list loads, the resume's own
  const card = list?.find((x) => x.id === r.public_id) ?? { id: r.public_id, title: r.title, template: r.template, job: r.job_posting_id ?? undefined, updated: r.updated_at, version: r.version };
  // a change from the chat: its message and reply join the log, and the editor opens on its version, chat open.
  // When it changed nothing, the API answers with the version on screen: the chat shows the reply where it is.
  const changed = (resume: Resume & { reply: string }, message: string) => {
    setLog((l) => [...(l ?? []), { role: "user", text: message }, { role: "assistant", text: resume.reply }]);
    if (resume.version === r.version) return resume.reply;
    withSource(resume, tex).then((r) => setLoaded({ ...r, asked: true }));
  };
  return (
    <ResumeEditor key={r.version} r={r} card={card} template={loaded.template!} log={log} chatOpen={loaded.asked} onReplaced={(resume) => withSource(resume, tex).then(setLoaded)} onChanged={changed} />
  );
}

function ResumeEditor({
  r,
  card,
  template,
  log,
  chatOpen,
  onReplaced,
  onChanged,
}: {
  r: Resume;
  card: Parameters<typeof Editor>[0]["r"];
  template: string;
  log?: ChatLog;
  chatOpen?: boolean;
  onReplaced: (r: Resume) => void;
  onChanged: (r: Resume & { reply: string }, message: string) => string | undefined;
}) {
  // the version the next save builds on, and what it saved, so a save that changes nothing isn't a version
  const last = useRef({ version: r.version, content: JSON.stringify(r.content) });
  const save = async (f: Folded) => {
    const content = JSON.stringify(f.content);
    if (content === last.current.content) return last.current.version;
    const saved = await saveVersion(r.public_id, last.current.version, { content: f.content });
    last.current = { version: saved.version, content };
    return saved.version;
  };
  return (
    <Editor
      r={card}
      base={r.content}
      template={template}
      save={save}
      pdf={(version) => renderPdf(r.public_id, version)}
      regenerate={() => regenerate(r.public_id).then(onReplaced)}
      translate={(to) => translateResume(r.public_id, to).then(onReplaced)}
      ask={(message) => askChange(r.public_id, message).then((resume) => onChanged(resume, message))}
      log={log}
      chatOpen={chatOpen}
      flash={chatOpen}
      versions={{ current: card.version ?? r.version, list: () => listVersions(r.public_id), restore: (n) => restoreVersion(r.public_id, n).then(onReplaced) }}
    />
  );
}

function MasterEditor({ m, template }: { m: Master; template: string }) {
  const [synced] = useState(() => syncedOf(m));
  return <Editor r={{ ...masterCard, template: loadedMe()?.preferences.template ?? masterCard.template }} base={m.content} template={template} save={(f) => saveMaster(synced, f)} />;
}
