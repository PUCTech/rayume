import { NextResponse, type NextRequest } from "next/server";
import { HINT_COOKIE, LOCALE_COOKIE, fromAcceptLanguage, indexed, isLang, isPublic, langParam, langs, markdownOf, toLang, type Lang } from "./lib/i18n";

// Which language a page renders in. Every page lives under app/[lang]; each address has one page, in the language
// of (first that says one): ?lang= (en, pt-br: links shared on purpose, and the Portuguese pages search engines index; it also
// becomes the visitor's choice), the locale cookie (the footer, the banner, the account), the browser, English.
// - /pt-br/x, the old Portuguese addresses, and /en/x, /pt-BR/x, the internal paths, redirect to /x?lang=
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const chosen = req.cookies.get(LOCALE_COOKIE)?.value;
  const cookie = isLang(chosen) ? chosen : null;
  const first = path.split("/")[1];

  if (isLang(first) || first === "pt-br") {
    // Next links a page's preview image under its internal path
    if (isLang(first) && /\/(?:opengraph|twitter)-image/.test(path)) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = path.slice(first.length + 1) || "/";
    url.searchParams.set("lang", langParam[first === "en" ? "en" : "pt-BR"]);
    return NextResponse.redirect(url, 308);
  }

  const asked = toLang(req.nextUrl.searchParams.get("lang"));
  const lang = asked ?? cookie ?? fromAcceptLanguage(req.headers.get("accept-language")) ?? "en";
  const url = req.nextUrl.clone();
  url.pathname = join(`/${lang}`, path);
  const res = NextResponse.rewrite(url);
  if (asked && asked !== cookie) res.cookies.set(LOCALE_COOKIE, asked, { path: "/", maxAge: 31536000, sameSite: "lax" });
  if (isPublic(path)) res.headers.set("Link", alternates(req.nextUrl.origin + path, lang));
  // the banner offers Portuguese once to a Brazilian on an English page who chose nothing (app/[lang]/suggest.tsx)
  if (lang === "en" && !cookie && !asked && req.headers.get("x-vercel-ip-country") === "BR") res.cookies.set(HINT_COOKIE, "pt-BR", { path: "/", sameSite: "lax" });
  return res;
}

const join = (a: string, b: string) => (b === "/" ? a : a + b);

// each language's address for search engines (hreflang, as a header so no page needs it); the bare one picks itself.
// A page with a Markdown copy names it too, for AI tools. The canonical is the indexed address of the language rendered, so it matches one of the hreflang set (no page sets one in HTML).
const alternates = (page: string, lang: Lang) =>
  [`<${indexed(page, lang)}>; rel="canonical"`, ...langs.map((l) => `<${indexed(page, l)}>; rel="alternate"; hreflang="${l}"`), `<${page}>; rel="alternate"; hreflang="x-default"`, ...(markdownOf(page, lang) ? [`<${markdownOf(page, lang)}>; rel="alternate"; type="text/markdown"`] : [])].join(", ");

export const config = {
  // everything but Next's files, the dev render route, files with an extension and the site's own images
  matcher: ["/((?!_next|_vercel|api/|opengraph-image|twitter-image|apple-icon|icon|.*\\.).*)"],
};
