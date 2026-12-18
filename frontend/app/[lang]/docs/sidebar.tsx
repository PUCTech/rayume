"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown } from "@/components/icons";
import { CopyButton } from "./code";

export type Group = { title: string; items: { href: string; title: string }[] };

function List({ groups, path, onPick }: { groups: Group[]; path: string; onPick?: () => void }) {
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-[13px] text-ink/70">{g.title}</p>
          <ul className="mt-1.5 space-y-0.5">
            {g.items.map((i) => {
              const on = i.href === path;
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onPick}
                    aria-current={on ? "page" : undefined}
                    className={`flex min-h-9 items-center rounded-full px-3 text-[15px] transition duration-200 pointer-coarse:min-h-11 ${on ? "bg-surface font-medium text-ink shadow-card" : "text-ink/70 hover:bg-ink/[0.04] hover:text-ink"}`}
                  >
                    {i.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

// the one thing every reader comes for: the address, with Copy
function Address({ mcp, label }: { mcp: string; label: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="px-1 text-[13px] text-ink/70">{label}</p>
        <CopyButton value={mcp} />
      </div>
      <code className="mt-2 block break-all px-1 font-mono text-[12px] leading-relaxed">{mcp}</code>
    </div>
  );
}

// The docs' pages: a sticky column from lg, with the MCP address under them. On phones and tablets they fold under
// the page you're on (a <details>, so it works before the script loads), and close on a pick.
export function Sidebar({ groups, label, mcp, address }: { groups: Group[]; label: string; mcp: string; address: string }) {
  const path = usePathname().replace(/^\/(en|pt-BR)(?=\/|$)/, "") || "/";
  const current = groups.flatMap((g) => g.items).find((i) => i.href === path);
  const fold = useRef<HTMLDetailsElement>(null);
  return (
    <>
      <nav aria-label={label} className="max-lg:hidden">
        <div className="sticky top-28 flex max-h-[calc(100dvh-8rem)] flex-col gap-8 overflow-y-auto pb-10">
          <List groups={groups} path={path} />
          <Address mcp={mcp} label={address} />
        </div>
      </nav>
      <details ref={fold} className="group rounded-2xl bg-surface shadow-card lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-[15px] [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 truncate">
            <span className="text-ink/70">{label}</span>
            <span aria-hidden className="mx-2 text-ink/30">
              /
            </span>
            <span className="font-medium">{current?.title}</span>
          </span>
          <CaretDown aria-hidden className="size-4 shrink-0 transition duration-300 group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <nav aria-label={label} className="border-t border-ink/10 px-1.5 pb-3 pt-4 transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
          <List groups={groups} path={path} onPick={() => fold.current?.removeAttribute("open")} />
          <div className="mt-6 px-1.5">
            <Address mcp={mcp} label={address} />
          </div>
        </nav>
      </details>
    </>
  );
}
