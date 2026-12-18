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
