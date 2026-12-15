"use client";

import { Avatar } from "@base-ui/react/avatar";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

// The account's picture (an OAuth signup's provider avatar), else its initials: while it loads, when there's
// none, or when the provider's URL has expired. Hidden from screen readers: whatever holds it names the
// account. no-referrer, as Google's avatar host can refuse a referred request.
export function UserPhoto({ name, src, className = "" }: { name: string; src?: string | null; className?: string }) {
  return (
    <Avatar.Root aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-xs font-medium text-on-ink ${className}`}>
      {src && <Avatar.Image src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />}
      <Avatar.Fallback>{initials(name)}</Avatar.Fallback>
    </Avatar.Root>
  );
}
