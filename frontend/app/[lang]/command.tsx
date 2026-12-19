"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Briefcase, FileText, MagnifyingGlass, Plugs, Plus, Stack, User, UserGear, type Icon } from "@/components/icons";
import { useJobs, useResumes } from "./resumes/store";
import { Logo } from "./resumes/company";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({
  en: { actions: "Actions", go: "Go to", resumes: "Resumes", jobs: "Jobs", newResume: "New resume", fromMaster: "From your master resume", saveJob: "Save a job", experience: "Experience", profile: "Personal information", apps: "Connected apps", account: "Account and data", title: "Search Rayume", search: "Search resumes, jobs and pages", none: "Nothing matches that.", move: "to move", open: "to open" },
  "pt-BR": { actions: "Ações", go: "Ir para", resumes: "Currículos", jobs: "Vagas", newResume: "Novo currículo", fromMaster: "A partir do seu currículo mestre", saveJob: "Salvar uma vaga", experience: "Experiência", profile: "Dados pessoais", apps: "Apps conectados", account: "Conta e dados", title: "Buscar no Rayume", search: "Busque currículos, vagas e páginas", none: "Nada encontrado.", move: "para mover", open: "para abrir" },
});

// The command menu (⌘K / Ctrl+K, or the sidebar's search): go to any page, start the main actions, or open a resume
// or a job by typing part of its name. Keyboard first: ↑ ↓ move, Enter opens, Esc closes.

const OPEN = "rayume:command";
export const openCommand = () => window.dispatchEvent(new Event(OPEN));

type Item = { id: string; group: string; label: string; hint?: string; icon: ReactNode; go: string };
const icon = (I: Icon) => <I aria-hidden className="size-4 text-ink/70" />;

export function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const resumes = useResumes() ?? [];
  const jobs = useJobs() ?? [];
  const t = text[useLang()];

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const show = () => setOpen(true);
    window.addEventListener("keydown", key);
    window.addEventListener(OPEN, show);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener(OPEN, show);
    };
  }, []);

  const items = useMemo<Item[]>(() => {
    const all: Item[] = [
      { id: "new-resume", group: t.actions, label: t.newResume, hint: t.fromMaster, icon: icon(Plus), go: "/resumes/new" },
      { id: "save-job", group: t.actions, label: t.saveJob, icon: icon(Plus), go: "/jobs?save=1" },
      { id: "p-resumes", group: t.go, label: t.resumes, icon: icon(FileText), go: "/resumes" },
      { id: "p-jobs", group: t.go, label: t.jobs, icon: icon(Briefcase), go: "/jobs" },
      { id: "p-exp", group: t.go, label: t.experience, icon: icon(Stack), go: "/settings/experience" },
      { id: "p-profile", group: t.go, label: t.profile, icon: icon(User), go: "/settings/profile" },
      { id: "p-apps", group: t.go, label: t.apps, icon: icon(Plugs), go: "/settings/apps" },
      { id: "p-account", group: t.go, label: t.account, icon: icon(UserGear), go: "/settings/account" },
      ...resumes.map((r) => ({ id: `r-${r.id}`, group: t.resumes, label: r.title, icon: icon(FileText), go: `/resumes/${r.id}` })),
      ...jobs.map((j) => ({ id: `j-${j.id}`, group: t.jobs, label: `${j.company}, ${j.title}`, icon: <Logo p={j} className="size-4" />, go: `/jobs?job=${j.id}` })),
    ];
    const typed = q.trim().toLowerCase();
    // with nothing typed: the actions and pages; typing searches everything
    return typed ? all.filter((i) => i.label.toLowerCase().includes(typed)).slice(0, 12) : all.filter((i) => i.group !== t.resumes && i.group !== t.jobs);
  }, [q, resumes, jobs, t]);

  const run = (i: Item | undefined) => {
    if (!i) return;
    setOpen(false);
    router.push(i.go);
  };
  const choose = (n: number) => {
    setAt(n);
    listRef.current?.querySelector(`[data-i="${n}"]`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) (setQ(""), setAt(0));
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-ink/20 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-[12vh] z-[70] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 origin-top overflow-hidden rounded-[20px] bg-surface shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <Dialog.Title className="sr-only">{t.title}</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-ink/10 px-4">
            <MagnifyingGlass aria-hidden className="size-5 shrink-0 text-ink/65" />
            <input
              autoFocus
              value={q}
              onChange={(e) => (setQ(e.target.value), setAt(0))}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") (e.preventDefault(), choose(Math.min(at + 1, items.length - 1)));
                else if (e.key === "ArrowUp") (e.preventDefault(), choose(Math.max(at - 1, 0)));
                else if (e.key === "Enter") (e.preventDefault(), run(items[at]));
              }}
              role="combobox"
              aria-expanded
              aria-controls="command-list"
              aria-activedescendant={items[at] ? `cmd-${items[at].id}` : undefined}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none placeholder:text-ink/50 sm:text-[15px]"
            />
            <kbd className="hidden rounded-md bg-ink/[0.05] px-1.5 py-0.5 font-sans text-[12px] text-ink/70 sm:block">esc</kbd>
          </div>
          <ul ref={listRef} id="command-list" role="listbox" className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
            {items.length === 0 && <li className="px-3 py-10 text-center text-[14px] text-ink/70">{t.none}</li>}
            {items.map((i, n) => (
              <li key={i.id} className="contents">
                {(n === 0 || items[n - 1].group !== i.group) && <p className="px-3 pb-1.5 pt-3 text-[12px] text-ink/70 first:pt-1.5">{i.group}</p>}
                <div
                  id={`cmd-${i.id}`}
                  data-i={n}
                  role="option"
                  aria-selected={n === at}
                  onMouseMove={() => at !== n && setAt(n)}
                  onClick={() => run(i)}
                  className={`flex cursor-default items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition-colors duration-100 ${n === at ? "bg-ink/[0.05] text-ink" : "text-ink/80"}`}
                >
                  {i.icon}
                  <span className="min-w-0 flex-1 truncate">{i.label}</span>
                  {i.hint && <span className="shrink-0 text-[12px] text-ink/70 max-sm:hidden">{i.hint}</span>}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-4 border-t border-ink/10 px-4 py-2.5 text-[12px] text-ink/70 max-sm:hidden">
            <span>
              <kbd className="rounded bg-ink/[0.05] px-1 font-sans">↑↓</kbd> {t.move}
            </span>
            <span>
              <kbd className="rounded bg-ink/[0.05] px-1 font-sans">↵</kbd> {t.open}
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
