"use client";

import { Fragment, useState, type ReactNode } from "react";
import type { DataMessagePartProps } from "@assistant-ui/react";
import { Check, CircleNotch, FileText, Globe, MagnifyingGlass, Picture, X } from "@/components/icons";
import { ToolGroupContent, ToolGroupRoot, ToolGroupTrigger } from "@/components/assistant-ui/elements/tool-group.aui";
import { ApiError } from "@/lib/auth";
import { api } from "@/lib/api";
import { plain, readGitHub, type GitHubRead } from "@/lib/experiences";
import { GitHub } from "../(auth)/form";
import { useLang } from "../lang";
import { gitHubOf, isLinkedIn, linkStyle, shortName } from "./links";
import { text } from "./text";

export type FoundPage = { title: string; url: string };
export type Source = { kind: "page" | "github" | "pdf" | "image" | "search"; name: string; url?: string; title?: string; text?: string; found?: FoundPage[]; state?: "reading" | "failed" };
export type Proposals = GitHubRead["proposals"];
export type Read = { source: Source; proposals?: Proposals };

export const sourceOf = (url: string): Source => ({ kind: gitHubOf(url) ? "github" : "page", name: shortName(url), url, state: "reading" });

const listed = (label: string, names: string[]) => (names.length ? `${label}: ${names.join(", ")}` : "");
const summary = (g: GitHubRead) =>
  [
    g.proposals.map((p) => `${p.data.title} (${p.data.hard_skills.join(", ")}): ${plain(p.data.bullets.join(" "))}`).join("\n"),
    listed("Already on their resume", g.known),
    listed("Left out as exercises, notes or templates", g.skipped),
    listed("Too little written in the README and commits to say anything", g.bare),
    listed("Not read yet", g.unread),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 12000);

export async function readLink(source: Source): Promise<Read> {
  const url = source.url!;
  const failed: Read = { source: { ...source, state: "failed" } };
  if (isLinkedIn(url)) return failed;
  const who = gitHubOf(url);
  try {
    if (who) {
      const found = await readGitHub(who.username, who.repository);
      return { source: { ...source, state: undefined, text: summary(found) || "No public repositories" }, proposals: found.proposals };
    }
    const page = await api<{ title: string; text: string }>("/chat/pages", { method: "POST", body: { url } });
    return { source: { ...source, state: undefined, title: page.title || undefined, text: page.text } };
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 429)) throw e;
    return failed;
  }
}

export async function searchWeb(source: Source): Promise<Source> {
  try {
    const { text, found } = await api<{ text: string; found: FoundPage[] }>("/chat/search", { method: "POST", body: { query: source.name } });
    return { ...source, state: undefined, text, found };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw e;
    return { ...source, state: "failed" };
  }
}

const icons: Record<Source["kind"], ReactNode> = {
  page: <Globe aria-hidden className="size-4" />,
  github: <GitHub />,
  pdf: <FileText aria-hidden className="size-4" />,
  image: <Picture aria-hidden className="size-4" />,
  search: <MagnifyingGlass aria-hidden className="size-4" />,
};

function labelOf(steps: Source[], t: (typeof text)["en"]) {
  const now = steps.find((s) => s.state === "reading");
  const searches = steps.filter((s) => s.kind === "search");
  const [first] = steps;
  if (now?.kind === "search") return t.searching(now.name);
  const good = steps.filter((s) => s.state !== "failed").length;
  if (steps.length === 1) return first.kind === "search" ? (good ? t.searched : t.notFound)(first.name) : (now ? t.reading : good ? t.read : t.notRead)(first.name);
  if (now) return t.readingAll(steps.length);
  if (!searches.length) return t.readAll(good, steps.length);
  return searches.length === steps.length ? t.searchedAll(steps.length) : t.checkedAll(good);
}

export function Steps({ data }: DataMessagePartProps<{ steps: Source[] }>) {
  const steps: Source[] = data.steps;
  const t = text[useLang()];
  const [open, setOpen] = useState<boolean>();
  const running = steps.some((s) => s.state === "reading");
  return (
    <div role="status" className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <ToolGroupRoot variant="ghost" open={open ?? (running && steps.length > 1)} onOpenChange={setOpen} className="mb-2 data-open:mb-4">
        <ToolGroupTrigger label={labelOf(steps, t)} active={running} className="min-h-7 max-w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent-text pointer-coarse:min-h-11 [&_[data-slot=tool-group-trigger-label]]:truncate [&_[data-slot=tool-group-trigger-label]]:py-1 [&_[data-slot=tool-group-trigger-label]]:text-[14px]" />
        <ToolGroupContent className="border-l border-ink/10 pl-3">
          {steps.map((s, i) => (
            <Fragment key={i}>
            <p className="flex min-w-0 items-center gap-2 py-0.5 text-[13.5px] text-ink/70">
              <span className="grid size-4 shrink-0 place-items-center text-ink/65 [&_svg]:size-4">{icons[s.kind]}</span>
              <span className="min-w-0 truncate">
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noreferrer noopener" className={linkStyle}>
                    {s.name}
                  </a>
                ) : (
                  s.name
                )}
                {s.title && <span className="ml-2">{s.title}</span>}
                {s.state === "failed" && <span className="ml-2">{s.kind === "search" ? t.nothingFound : t.closed}</span>}
              </span>
              <span key={s.state ?? "done"} className="ml-auto shrink-0 animate-in fade-in zoom-in-75 duration-300 motion-reduce:animate-none">
                {s.state === "reading" ? <CircleNotch aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : s.state ? <X aria-hidden className="size-3.5" /> : <Check aria-hidden className="size-3.5 text-success" />}
              </span>
            </p>
            {s.found && (
              <ul className="mb-1.5 ml-6">
                {s.found.map((f) => (
                  <li key={f.url} className="flex min-w-0 items-baseline gap-2 text-[13px] leading-6 pointer-coarse:leading-9">
                    <a href={f.url} target="_blank" rel="noreferrer noopener" className={`truncate ${linkStyle}`}>
                      {f.title}
                    </a>
                    <span className="ml-auto max-w-[40%] shrink-0 truncate text-ink/60">{hostOf(f.url)}</span>
                  </li>
                ))}
              </ul>
            )}
            </Fragment>
          ))}
        </ToolGroupContent>
      </ToolGroupRoot>
    </div>
  );
}

const hostOf = (url: string) => shortName(url).split("/")[0];

export function Found({ data }: DataMessagePartProps<{ found: FoundPage[] }>) {
  const t = text[useLang()];
  const sites = [...new Map((data.found as FoundPage[]).map((f) => [hostOf(f.url), f])).entries()].slice(0, 6);
  return (
    <ul aria-label={t.sources} className="mt-3 flex animate-in flex-wrap gap-1.5 fade-in fill-mode-both duration-500 [animation-delay:400ms] motion-reduce:animate-none">
      {sites.map(([host, f]) => (
        <li key={host} className="min-w-0 max-w-full">
          <a href={f.url} title={f.title} target="_blank" rel="noreferrer noopener" className="flex h-7 max-w-[16rem] items-center gap-1.5 rounded-full bg-ink/[0.04] px-2.5 text-[12.5px] text-ink/75 transition-colors duration-150 hover:bg-tint hover:text-accent-text pointer-coarse:h-9 pointer-coarse:px-3">
            <Globe aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{host}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Thinking() {
  const t = text[useLang()];
  return (
    <p role="status" className="flex h-7 animate-in items-center text-[14px] text-ink/65 fade-in duration-300 motion-reduce:animate-none">
      <span className="shimmer motion-reduce:animate-none">{t.thinking}</span>
    </p>
  );
}
