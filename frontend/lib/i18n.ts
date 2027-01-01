// The site's two languages, shared by proxy.ts, the server and the browser. "pt-BR" is also what the API stores
// in user.language. One address per page: the proxy picks the language (?lang=, the locale cookie, which follows the
// account, then the browser; docs/PROJECT.md, Languages).
export const langs = ["en", "pt-BR"] as const;
export type Lang = (typeof langs)[number];
export const isLang = (s: unknown): s is Lang => langs.includes(s as Lang);

// Both languages of a piece of copy, side by side. pt-BR must have exactly the shape of en, so a missing or extra
// string fails the type check: copy({ en: { save: "Save" }, "pt-BR": { save: "Salvar" } })[lang].save
export const copy = <T,>(c: { en: T; "pt-BR": NoInfer<T> }) => c;

// what the person chose (the footer, the banner, their account); the proxy reads it
export const LOCALE_COOKIE = "locale";
// set by the proxy when an English page's visitor seems to read Portuguese (Brazil, or the browser asks for pt)
export const HINT_COOKIE = "locale_hint";

// the pages that are indexed and shared, so the proxy lists each language's address for search engines
export const isPublic = (path: string) =>
  /^\/(?:templates|resources|docs|legal|about|pricing|resume-mcp|contact|login|signup|forgot-password|reset-password|verify-email|unsubscribe)?(?:[/?#]|$)/.test(path);

// ?lang= in an address: /templates?lang=pt-br is the Portuguese page, whatever the cookie or the browser says
export const langParam = { en: "en", "pt-BR": "pt-br" } as const satisfies Record<Lang, string>;
// The address search engines should index for a page in a language (canonical, hreflang, sitemap, JSON-LD). English is
// the bare one: it's what every link points to and what a crawler, which sends no language, gets there.
export const indexed = (page: string, lang: Lang) => (lang === "en" ? page : `${page}?lang=${langParam[lang]}`);
// The Markdown copy of a page that has one (app/md): pricing, the templates, the docs, the guides and the posts, not the indexes of the last two
export const markdownOf = (page: string, lang: Lang) =>
  /^(?:https?:\/\/[^/]+)?\/(?:pricing|templates(?:\/[^/]+)?|docs(?:\/[^/]+)?|resources\/(?!blog$)[^/]+|resources\/blog\/[^/]+)$/.test(page) ? indexed(`${page}.md`, lang) : null;
export const toLang = (s: string | null): Lang | null => {
  const l = s?.toLowerCase();
  return l === "en" ? "en" : l === "pt-br" || l === "pt" ? "pt-BR" : null;
};

// The language the browser asks for first, of the two we have, from an Accept-Language header
export function fromAcceptLanguage(header: string | null): Lang | null {
  const asked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.trim().slice(2) ?? 1);
      return { tag, q: Number.isNaN(q) ? 0 : q };
    })
    .filter((a) => a.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of asked) {
    if (tag === "pt" || tag.startsWith("pt-")) return "pt-BR";
    if (tag === "en" || tag.startsWith("en-")) return "en";
  }
  return null;
}

// a year, readable by the proxy (so not HttpOnly); it only says which language to show
export function setLocaleCookie(lang: Lang) {
  document.cookie = `${LOCALE_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}

export function readCookie(name: string) {
  return document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.slice(name.length + 1) ?? null;
}

// The page's language, in browser code that has no hook to ask (the app's formatters, error messages): <html lang>,
// which the root layout sets from the route. English on the server.
export const pageLang = (): Lang => (typeof document !== "undefined" && isLang(document.documentElement.lang) ? document.documentElement.lang : "en");

// a language's name in its own words, for any tag a resume can be in: "English", "Português", "Español"
export const tongue = (tag: string) => {
  const name = new Intl.DisplayNames([tag], { type: "language" }).of(tag.split("-")[0]) ?? tag;
  return name.charAt(0).toUpperCase() + name.slice(1);
};

// Intl's tag for each language (dates, numbers)
export const intl = { en: "en-US", "pt-BR": "pt-BR" } as const satisfies Record<Lang, string>;
