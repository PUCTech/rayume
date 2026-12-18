"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, renderPdf, say, type Resume } from "@/lib/api";
import { askChange, chatLog, getResume, loadMaster, regenerate, saveMaster, saveVersion, syncedOf, useResumes, type ChatLog, type Master } from "../store";
import { Editor } from "../editor";
import { EditorSkeleton } from "../../skeletons";
import { master as masterCard } from "../data";
import type { Folded } from "../model";
import { useLang } from "../../lang";

const notHere = { en: "This resume isn't here.", "pt-BR": "Este currículo não está aqui." };

// what a page says while it can't show the resume: not found, or a load that failed
export function Missing({ text }: { text?: string }) {
  const lang = useLang();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="font-medium">{text ?? notHere[lang]}</p>
        <Link href="/resumes" className="mt-3 inline-block text-sm font-medium text-accent-text">
          {lang === "en" ? "Back to your resumes" : "Voltar para seus currículos"}
        </Link>
      </div>
    </div>
  );
}

// The resume in the URL, loaded from the API, in the editor: a resume's current version (each save a new
// version), or the Master Resume (your profile and experiences, each save written back to them).
export function Open({ tex }: { tex: Record<string, string> }) {
  const { id } = useParams<{ id: string }>();
  const list = useResumes();
  const lang = useLang();
  const [loaded, setLoaded] = useState<{ resume?: Resume; master?: Master; error?: string; asked?: boolean }>();
  // the resume's chat (GET /chat), kept here so it outlives the editor reopening on a version the chat asked for
  const [log, setLog] = useState<ChatLog>();
  useEffect(() => {
    let gone = false;
    const done = (v: typeof loaded) => !gone && setLoaded(v);
    if (id !== masterCard.id) chatLog(id).then((l) => !gone && setLog(l), () => !gone && setLog([]));
    (id === masterCard.id ? loadMaster().then((master) => done({ master })) : getResume(id).then((resume) => done({ resume }))).catch((e) =>
      done({ error: e instanceof ApiError && e.status === 404 ? notHere[lang] : say(e) }),
    );
    return () => {
      gone = true;
    };
  }, [id, lang]);
  if (!loaded) return <EditorSkeleton />;
  if (loaded.error) return <Missing text={loaded.error} />;
  if (loaded.master) return <MasterEditor m={loaded.master} tex={tex} />;
  const r = loaded.resume!;
  // the card from the list, so a rename shows; until the list loads, the resume's own
  const card = list?.find((x) => x.id === r.public_id) ?? { id: r.public_id, title: r.title, template: r.template, job: r.job_posting_id ?? undefined, updated: r.updated_at, version: r.version };
  // a change from the chat: its message and reply join the log, and the editor opens on its version, chat open
  const changed = (resume: Resume & { reply: string }, message: string) => {
    setLog((l) => [...(l ?? []), { role: "user", text: message }, { role: "assistant", text: resume.reply }]);
    setLoaded({ resume, asked: true });
  };
  return (
    <ResumeEditor key={r.version} r={r} card={card} tex={tex} log={log} chatOpen={loaded.asked} onReplaced={(resume) => setLoaded({ resume })} onChanged={changed} />
  );
}

function ResumeEditor({
  r,
  card,
  tex,
  log,
  chatOpen,
  onReplaced,
  onChanged,
}: {
  r: Resume;
  card: Parameters<typeof Editor>[0]["r"];
  tex: Record<string, string>;
  log?: ChatLog;
  chatOpen?: boolean;
  onReplaced: (r: Resume) => void;
  onChanged: (r: Resume & { reply: string }, message: string) => void;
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
      template={tex[r.template]}
      save={save}
      pdf={(version) => renderPdf(r.public_id, version)}
      regenerate={() => regenerate(r.public_id).then(onReplaced)}
      ask={(message) => askChange(r.public_id, message).then((resume) => onChanged(resume, message))}
      log={log}
      chatOpen={chatOpen}
    />
  );
}

function MasterEditor({ m, tex }: { m: Master; tex: Record<string, string> }) {
  const [synced] = useState(() => syncedOf(m));
  return <Editor r={masterCard} base={m.content} template={tex[masterCard.template]} save={(f) => saveMaster(synced, f)} />;
}
