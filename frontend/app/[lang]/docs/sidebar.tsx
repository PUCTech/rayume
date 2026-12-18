"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown } from "@/components/icons";

export type Group = { title: string; items: { href: string; title: string }[] };

function List({ groups, path, onPick }: { groups: Group[]; path: string; onPick?: () => void }) {
  return (
    <div className="space-y-7">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-[13px] text-ink/65">{g.title}</p>
          <ul className="mt-2 space-y-0.5">
            {g.items.map((i) => {
              const on = i.href === path;
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onPick}
                    aria-current={on ? "page" : undefined}
                    className={`block rounded-lg px-3 py-1.5 text-[15px] transition pointer-coarse:py-2.5 ${on ? "bg-ink/[0.07] font-medium text-ink" : "text-ink/70 hover:bg-ink/5 hover:text-ink"}`}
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

// The docs' pages: a sticky column from lg, and above the page on phones and tablets, folded under the page
// you're on (a <details>, so it works before the script loads and closes on a pick).
export function Sidebar({ groups, label }: { groups: Group[]; label: string }) {
  const path = usePathname().replace(/^\/(en|pt-BR)(?=\/|$)/, "") || "/";
  const current = groups.flatMap((g) => g.items).find((i) => i.href === path);
  return (
    <>
      <nav aria-label={label} className="max-lg:hidden">
        <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-10">
          <List groups={groups} path={path} />
        </div>
      </nav>
      <details className="group rounded-2xl bg-mist lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
          <span>
            <span className="text-ink/65">{label}: </span>
            {current?.title}
          </span>
          <CaretDown aria-hidden className="size-4 transition group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <nav aria-label={label} className="px-1 pb-4 pt-1">
          <List groups={groups} path={path} onPick={() => document.querySelector<HTMLDetailsElement>("details[open]")?.removeAttribute("open")} />
        </nav>
      </details>
    </>
  );
}
