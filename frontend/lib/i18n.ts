// The site's two languages, shared by proxy.ts, the server and the browser. "pt-BR" is also what the API stores
// in user.language. The public pages carry the language in the URL (/pt-br/templates); the signed-in app doesn't,
// it reads the locale cookie, which follows the account (docs/PROJECT.md, Languages).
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

// the pages that are indexed and shared, so each language has its own address; everything else is the app
export const isPublic = (path: string) =>
  /^\/(?:templates|resources|legal|about|contact|login|signup|forgot-password|reset-password|verify-email)?(?:[/?#]|$)/.test(path);

// a link on the site, in a language: /templates → /pt-br/templates; the app's paths stay as they are
export const localize = (lang: Lang, path: string) =>
  lang === "en" || !isPublic(path) ? path : path === "/" ? "/pt-br" : path.startsWith("/#") || path.startsWith("/?") ? "/pt-br" + path.slice(1) : "/pt-br" + path;

// the English address of a path that may carry /pt-br
export const unprefix = (path: string) => (path === "/pt-br" ? "/" : path.startsWith("/pt-br/") ? path.slice(6) : path);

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

// Intl's tag for each language (dates, numbers)
export const intl = { en: "en-US", "pt-BR": "pt-BR" } as const satisfies Record<Lang, string>;
