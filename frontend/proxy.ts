import { NextResponse, type NextRequest } from "next/server";
import { HINT_COOKIE, LOCALE_COOKIE, fromAcceptLanguage, isLang, isPublic, type Lang } from "./lib/i18n";

// Which language a page renders in. Every page lives under app/[lang]; this maps the addresses people use onto it:
// - /pt-br/x is the Portuguese public page (the URL wins), /x the English one, unless the locale cookie says
//   pt-BR, which sends /x to /pt-br/x (the cookie is a choice: the footer, the banner, or the account)
// - the signed-in app (/resumes, /jobs, ...) has no language in its address: the cookie, then the browser's
// - /en/x and /pt-BR/x are the internal paths, never addresses
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const chosen = req.cookies.get(LOCALE_COOKIE)?.value;
  const cookie = isLang(chosen) ? chosen : null;
  const first = path.split("/")[1];

  if (isLang(first)) {
    // Next links a page's preview image under its internal path
    if (/\/(?:opengraph|twitter)-image/.test(path)) return NextResponse.next();
    const rest = path.slice(first.length + 1) || "/";
    return go(req, first === "en" ? rest : join("/pt-br", rest), 308);
  }
  if (first === "pt-br") {
    const rest = path.slice("/pt-br".length) || "/";
    // the app has no language in its address
    if (!isPublic(rest)) return go(req, rest, 308);
    return page(req, "pt-BR", rest);
  }
  if (isPublic(path)) {
    if (cookie === "pt-BR") return go(req, join("/pt-br", path), 307);
    const res = page(req, "en", path);
    // the banner offers Portuguese once there's no choice yet (app/[lang]/suggest.tsx)
    if (!cookie && suggestsPortuguese(req)) res.cookies.set(HINT_COOKIE, "pt-BR", { path: "/", sameSite: "lax" });
    return res;
  }
  return rewrite(req, cookie ?? fromAcceptLanguage(req.headers.get("accept-language")) ?? "en", path);
}

const join = (a: string, b: string) => (b === "/" ? a : a + b);

function go(req: NextRequest, path: string, status: 307 | 308) {
  const url = req.nextUrl.clone();
  url.pathname = path;
  return NextResponse.redirect(url, status);
}

function rewrite(req: NextRequest, lang: Lang, path: string) {
  const url = req.nextUrl.clone();
  url.pathname = join(`/${lang}`, path);
  return NextResponse.rewrite(url);
}

// a public page, with the other language's address for search engines (hreflang, as a header so no page needs it)
function page(req: NextRequest, lang: Lang, path: string) {
  const res = rewrite(req, lang, path);
  const origin = req.nextUrl.origin;
  const en = origin + path;
  const pt = origin + join("/pt-br", path);
  res.headers.set("Link", `<${en}>; rel="alternate"; hreflang="en", <${pt}>; rel="alternate"; hreflang="pt-BR", <${en}>; rel="alternate"; hreflang="x-default"`);
  return res;
}

// Brazil by Vercel's IP country header (read here, never stored), or a browser that puts Portuguese first
const suggestsPortuguese = (req: NextRequest) =>
  req.headers.get("x-vercel-ip-country") === "BR" || fromAcceptLanguage(req.headers.get("accept-language")) === "pt-BR";

export const config = {
  // everything but Next's files, the dev render route, files with an extension and the site's own images
  matcher: ["/((?!_next|_vercel|api/|opengraph-image|twitter-image|apple-icon|icon|.*\\.).*)"],
};
