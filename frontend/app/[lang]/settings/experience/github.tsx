"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowSquareOut, CircleNotch, X } from "@/components/icons";
import { say } from "@/lib/api";
import { ApiError } from "@/lib/auth";
import { createExperience, readGitHub, type GitHubRead } from "@/lib/experiences";
import { copy } from "@/lib/i18n";
import { Notice, input } from "../../(auth)/form";
import { useLang } from "../../lang";
import { primary, secondary } from "../../resumes/shared";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "../../toast";

const text = copy({
  en: {
    title: "Import from GitHub",
    lead: "Rayume reads your public repositories and writes the ones worth showing. You see each line before anything is saved.",
    username: "GitHub username or profile link",
    read: "Read my repositories",
    reading: "Reading your repositories. This takes up to a minute.",
    pick: "Uncheck what you don't want. You can edit each one after adding it.",
    open: (name: string) => `Open ${name} on GitHub`,
    add: (n: number) => (n === 1 ? "Add 1 project" : `Add ${n} projects`),
    adding: "Adding",
    added: (n: number) => (n === 1 ? "1 project added" : `${n} projects added`),
    none: "Nothing new to add",
    known: "Already in your experience",
    skipped: "Left out as exercises, notes or templates",
    bare: "Too little written to say anything true. A README with what it does and who it's for fixes that",
    unread: "Not read yet. Add these first, then import again",
    noUser: "GitHub has no user with that name.",
    noAnswer: "GitHub didn't answer. Try again in a few minutes.",
    another: "Another username",
    close: "Close",
  },
  "pt-BR": {
    title: "Importar do GitHub",
    lead: "O Rayume lê seus repositórios públicos e escreve os que valem a pena mostrar. Você vê cada linha antes de salvar qualquer coisa.",
    username: "Usuário do GitHub ou link do perfil",
    read: "Ler meus repositórios",
    reading: "Lendo seus repositórios. Isso leva até um minuto.",
    pick: "Desmarque o que você não quer. Dá para editar cada um depois de adicionar.",
    open: (name: string) => `Abrir ${name} no GitHub`,
    add: (n: number) => (n === 1 ? "Adicionar 1 projeto" : `Adicionar ${n} projetos`),
    adding: "Adicionando",
    added: (n: number) => (n === 1 ? "1 projeto adicionado" : `${n} projetos adicionados`),
    none: "Nada novo para adicionar",
    known: "Já estão na sua experiência",
    skipped: "Ficaram de fora por serem exercícios, anotações ou modelos",
    bare: "Têm pouco escrito para dizer algo verdadeiro. Um README com o que o projeto faz e para quem resolve isso",
    unread: "Ainda não foram lidos. Adicione estes primeiro e importe de novo",
    noUser: "O GitHub não tem um usuário com esse nome.",
    noAnswer: "O GitHub não respondeu. Tente de novo em alguns minutos.",
    another: "Outro usuário",
    close: "Fechar",
  },
});

const years = (start: string | null, end: string | null) => [...new Set([start?.slice(0, 4), end?.slice(0, 4)])].filter(Boolean).join("–");

// The projects on someone's GitHub, written as entries and shown as additions, like a tailoring's changes. Nothing is
// saved until "Add", which sends the checked ones as they are.
export function GitHubImport({ open, username, onClose, onAdded }: { open: boolean; username: string; onClose: () => void; onAdded: () => void }) {
  const t = text[useLang()];
  const id = useId();
  const [stage, setStage] = useState<"ask" | "reading" | "pick" | "adding">("ask");
  const [found, setFound] = useState<GitHubRead>();
  const [off, setOff] = useState<string[]>([]);
  const [error, setError] = useState("");
  const saved = useRef(0);
  const run = useRef(0);
  const reset = () => {
    run.current++; // an answer still on its way is for nobody
    if (saved.current) onAdded();
    saved.current = 0;
    setStage("ask");
    setFound(undefined);
    setOff([]);
    setError("");
  };
  const read = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("username")).trim();
    if (!name) return;
    const mine = ++run.current;
    setError("");
    setStage("reading");
    try {
      const got = await readGitHub(name);
      if (mine !== run.current) return;
      setFound(got);
      setStage("pick");
    } catch (err) {
      if (mine !== run.current) return;
      const why = err instanceof ApiError ? err.detail : "";
      setError(why === "github_user_not_found" || (err instanceof ApiError && err.status === 422) ? t.noUser : why === "github_failed" ? t.noAnswer : say(err));
      setStage("ask");
    }
  };
  const chosen = found?.proposals.filter((p) => !off.includes(p.url)) ?? [];
  const add = async () => {
    setError("");
    setStage("adding");
    try {
      for (const p of chosen) {
        await createExperience("project", { data: p.data, raw_text: p.raw_text });
        saved.current++;
        // one that is in leaves the list, so trying again after a failure never adds it twice
        setFound((f) => f && { ...f, proposals: f.proposals.filter((x) => x !== p) });
      }
      toast(t.added(saved.current));
      onClose();
    } catch (err) {
      setError(say(err));
      setStage("pick");
    }
  };
  const rest = found ? ([["known", t.known], ["bare", t.bare], ["skipped", t.skipped], ["unread", t.unread]] as const).filter(([key]) => found[key].length) : [];
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && stage !== "adding" && onClose()} onOpenChangeComplete={(o) => !o && reset()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-surface text-ink shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-7">
            <Dialog.Title className="font-heading text-[26px] leading-tight tracking-[-0.015em]">{t.title}</Dialog.Title>
            <Dialog.Close aria-label={t.close} className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-7 sm:pb-7">
            {stage === "ask" && (
              <form onSubmit={read}>
                <Dialog.Description className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink/75">{t.lead}</Dialog.Description>
                <label htmlFor={id} className="mt-5 block text-sm font-medium">
                  {t.username}
                </label>
                <input id={id} name="username" defaultValue={found?.username ?? username} required maxLength={120} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={input} />
                {error && <Notice className="mt-3">{error}</Notice>}
                <button type="submit" className={`${primary} mt-5 w-full sm:w-auto`}>
                  {t.read}
                </button>
              </form>
            )}
            {stage === "reading" && (
              <div className="mt-2">
                <p role="status" className="flex items-center gap-2 text-[15px] text-ink/75">
                  <CircleNotch aria-hidden className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
                  {t.reading}
                </p>
                <div aria-hidden className="mt-5 space-y-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="rounded-xl p-4 shadow-card">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="mt-4 h-3.5 w-full" />
                      <Skeleton className="mt-2.5 h-3.5 w-4/5" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {found && (stage === "pick" || stage === "adding") && (
              <div className="animate-in fade-in duration-300 motion-reduce:animate-none">
                <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{found.proposals.length ? t.pick : t.none}</p>
                {found.proposals.length > 0 && (
                  <ul className="mt-4 space-y-3">
                    {found.proposals.map((p) => {
                      const on = !off.includes(p.url);
                      return (
                        <li key={p.url} className={`overflow-hidden rounded-xl shadow-card transition-opacity duration-200 motion-reduce:transition-none ${on ? "" : "opacity-60"}`}>
                          <div className="flex items-center gap-1 pr-2">
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-4 py-3">
                              <input type="checkbox" checked={on} disabled={stage === "adding"} onChange={() => setOff((o) => (on ? [...o, p.url] : o.filter((u) => u !== p.url)))} className="size-4 shrink-0 accent-accent-deep" />
                              <span className="min-w-0 flex-1 text-[15px] font-medium [overflow-wrap:anywhere]">{p.data.title}</span>
                              <span className="shrink-0 text-[13px] text-ink/65">{years(p.data.start, p.data.end)}</span>
                            </label>
                            <a href={p.url} target="_blank" rel="noreferrer noopener" aria-label={t.open(p.repository)} title={t.open(p.repository)} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
                              <ArrowSquareOut aria-hidden className="size-4" />
                            </a>
                          </div>
                          {p.data.bullets.map((b) => (
                            <p key={b} className="grid grid-cols-[1.25rem_minmax(0,1fr)] bg-success/[0.08] px-4 py-2 text-[14px] leading-6 [overflow-wrap:anywhere]">
                              <span aria-hidden className="select-none text-success-text">
                                +
                              </span>
                              {b}
                            </p>
                          ))}
                          {p.data.hard_skills.length > 0 && <p className="px-4 py-2.5 text-[13px] leading-5 text-ink/70">{p.data.hard_skills.join(", ")}</p>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {rest.length > 0 && (
                  <dl className="mt-5 space-y-3 text-[13px] leading-5">
                    {rest.map(([key, label]) => (
                      <div key={key}>
                        <dt className="font-medium">{label}</dt>
                        <dd className="text-ink/70 [overflow-wrap:anywhere]">{found[key].join(", ")}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}
          </div>
          {found && (stage === "pick" || stage === "adding") && (
            <div className="border-t border-ink/10 px-5 py-4 sm:px-7">
              {error && <Notice className="mb-3">{error}</Notice>}
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button type="button" disabled={stage === "adding"} onClick={() => (setError(""), setStage("ask"))} className={secondary}>
                  {t.another}
                </button>
                {found.proposals.length > 0 && (
                  <button type="button" disabled={!chosen.length || stage === "adding"} onClick={add} className={primary}>
                    {stage === "adding" && <CircleNotch aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
                    {stage === "adding" ? t.adding : t.add(chosen.length)}
                  </button>
                )}
              </div>
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
