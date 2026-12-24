import type { ReactNode } from "react";

const LINK = /(?<![\w@./-])(?:https?:\/\/|www\.)[^\s<>"]+|(?<![\w@./-])(?:[a-z0-9-]+\.)+(?:com|br|dev|app|org|page|site|me|tech)(?:\/[^\s<>"]*)?(?![\w.-]*\w@|\w)/gi;
const PASTED = 1500;
const MOST = 3;

const tidy = (raw: string) => {
  let link = raw.replace(/[.,;:!?'"*]+$/, "");
  while (link.endsWith(")") && !link.includes("(")) link = link.slice(0, -1).replace(/[.,;:!?]+$/, "");
  return link;
};
const hrefOf = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);
export const shortName = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/[?#].*$/, "").replace(/\/$/, "").slice(0, 60);

export function split(said: string) {
  const parts: { text: string; href?: string }[] = [];
  let from = 0;
  for (const m of said.matchAll(LINK)) {
    const link = tidy(m[0]);
    if (m.index > from) parts.push({ text: said.slice(from, m.index) });
    parts.push({ text: link, href: hrefOf(link) });
    from = m.index + link.length;
  }
  if (from < said.length) parts.push({ text: said.slice(from) });
  return parts;
}

export function linksIn(said: string) {
  const parts = split(said);
  const words = parts.reduce((n, p) => n + (p.href ? 0 : p.text.trim().length), 0);
  return words > PASTED ? [] : [...new Set(parts.flatMap((p) => (p.href && p.href.length <= 500 ? [p.href] : [])))].slice(0, MOST);
}

export const isLinkedIn = (url: string) => /^https?:\/\/([\w-]+\.)*(linkedin\.com|lnkd\.in)(\/|$)/i.test(url);

const NOT_PEOPLE = new Set(["about", "apps", "collections", "enterprise", "events", "explore", "features", "login", "marketplace", "orgs", "pricing", "search", "settings", "signup", "sponsors", "topics", "trending"]);
export function gitHubOf(url: string) {
  const [, path] = /^https?:\/\/(?:www\.)?github\.com\/([^?#]*)/i.exec(url) ?? [];
  const [username, repository, what] = (path ?? "").split("/");
  if (!username || NOT_PEOPLE.has(username.toLowerCase()) || !/^[a-z\d][a-z\d-]{0,38}$/i.test(username) || (what && what !== "tree" && what !== "blob")) return undefined;
  return repository ? { username, repository: repository.replace(/\.git$/, "") } : { username };
}

export const linkStyle = "text-accent-text underline decoration-accent-text/35 underline-offset-[3px] transition-colors duration-200 hover:decoration-current [overflow-wrap:anywhere]";

export const Linked = ({ children }: { children: string }): ReactNode =>
  split(children).map((p, i) =>
    p.href ? (
      <a key={i} href={p.href} target="_blank" rel="noreferrer noopener" className={linkStyle}>
        {p.text}
      </a>
    ) : (
      p.text
    ),
  );
