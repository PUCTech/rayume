import type { Link } from "@/lib/auth";


// "github.com/you" is a link too: the API takes http(s) only, so a bare address gets https://
export const withScheme = (url: string) => (/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`);
export const isWebUrl = (url: string) => {
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
  } catch {
    return false;
  }
};

// the sites a tech resume links to, by host: their name is the link's first label (the user can rename it)
export const sites = {
  "github.com": "GitHub",
  "linkedin.com": "LinkedIn",
  "gitlab.com": "GitLab",
  "behance.net": "Behance",
  "dribbble.com": "Dribbble",
  "medium.com": "Medium",
  "x.com": "X",
  "twitter.com": "X",
  "youtube.com": "YouTube",
  "kaggle.com": "Kaggle",
  "leetcode.com": "LeetCode",
  "stackoverflow.com": "Stack Overflow",
  "dev.to": "DEV",
} as const;
export type Site = (typeof sites)[keyof typeof sites];
const host = (url: string) => new URL(url).hostname.replace(/^(www|m)\./, "");
// a known site's name, or null for anything else (a portfolio, a blog)
export const siteOf = (url: string): Site | null => {
  try {
    const h = host(url);
    const hit = Object.entries(sites).find(([d]) => h === d || h.endsWith(`.${d}`));
    return hit ? hit[1] : null;
  } catch {
    return null;
  }
};
// how a link reads in the list: no scheme, no www, no trailing slash
export const shown = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
// the same address however it was typed, so a link isn't added twice
export const sameLink = (a: string, b: string) => shown(a).toLowerCase() === shown(b).toLowerCase();

const PROFILE = /^https?:\/\/((www\.)?github\.com\/[\w-]+\/?$|([a-z]+\.)?linkedin\.com\/in\/)/i;
// a site of their own is "Portfolio" in both languages: the CV may not be in the page's
export const PORTFOLIO = "Portfolio";
export const labelled = (url: string): Link => ({ label: siteOf(url) ?? PORTFOLIO, url });

// Where a CV's header points: a PDF that says "LinkedIn" keeps the address in a link over the word, which its text doesn't have.
// Only the lines that hold an email, a phone or a profile: a link further down is a project's or an employer's.
export function headerLinks(marks: { url: string; y: number }[]): string[] {
  const own = marks.filter((m) => /^(mailto|tel):/i.test(m.url) || PROFILE.test(m.url));
  return [...new Set(marks.filter((m) => isWebUrl(m.url) && own.some((o) => Math.abs(o.y - m.y) <= 20)).map((m) => m.url))];
}

// the person's own links in a CV's text: written out at its top, or listed under it by pdfText (onboarding/cv.ts)
export function linksIn(cv: string): Link[] {
  const lines = cv.split("\n").map((l) => l.trim()).filter(Boolean);
  const listed = (l: string) => {
    const url = l.slice(l.indexOf(": ") + 2);
    return isWebUrl(url) && l === `${labelled(url).label}: ${url}`;
  };
  const found = [...lines.slice(0, 12), ...lines.slice(12).filter(listed)].join("\n").match(/(?:https?:\/\/|www\.|(?:[a-z]+\.)?linkedin\.com\/in\/|github\.com\/)[^\s|,;()<>•·]+/giu) ?? [];
  return found
    .map((u) => withScheme(u.replace(/[.:]+$/, "")))
    .filter((u, i, all) => isWebUrl(u) && (PROFILE.test(u) || !["GitHub", "LinkedIn"].includes(siteOf(u) ?? "")) && all.findIndex((x) => sameLink(x, u)) === i)
    .map(labelled);
}
