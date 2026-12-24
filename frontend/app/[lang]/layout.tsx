import type { Metadata, Viewport } from "next";
import { share, site, siteText } from "./share";
import { Geist, Geist_Mono } from "next/font/google";
import { GeistSerifRegular } from "geist/font/serif/regular";
import "../globals.css";
import "../prism.css";
import { Precache } from "./precache";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { darkMode } from "@/lib/flags";
import { signedInKey } from "@/lib/auth";
import { keptKey } from "@/lib/kept";
import { langs } from "@/lib/i18n";
import { LangProvider } from "./lang";
import { getLang } from "./server-lang";
import { Suggest } from "./suggest";
import { RunLate } from "./run-late";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The site's metadata and link preview, which every page starts from (public pages set their own title and
// description with share()). The preview image is app/opengraph-image.tsx; metadataBase makes its URL
// absolute, as previews need, on the production address even from a preview deployment. Its text is siteText (share.ts).
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const { description, title } = siteText[lang];
  return {
    metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "rayume.com"}`),
    applicationName: site,
    ...share("Rayume", description, undefined, lang),
    openGraph: { type: "website", siteName: site, locale: lang === "en" ? "en_US" : "pt_BR", url: "/", title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

// the two languages, both built ahead (the proxy picks one per request, and never lets another segment here)
export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

// the paper the pages are on, for the browser's bar on phones (the dark paper too, while dark mode is flagged on)
export const viewport: Viewport = {
  themeColor: darkMode
    ? [{ media: "(prefers-color-scheme: dark)", color: "#15161b" }, { media: "(prefers-color-scheme: light)", color: "#ffffff" }]
    : "#ffffff",
};

// Appearance (behind the dark mode flag): sets <html data-theme, data-contrast, data-links, data-motion, data-colors> before the first paint
// and follows the device. A fixed string, no user text in it. The person's choice (Settings → Appearance, in
// localStorage) wins over the device; the theme is light unless "dark" was chosen (the device's dark mode no longer
// switches it): theme "light" | "dark", contrast, links, motion and colors "on" | "off"; nothing follows it.
// Links and colour-blind colours have no device setting, so they're off until turned on. "rayume:theme" is fired when a choice changes.
const themeScript = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),c=matchMedia("(prefers-contrast: more)"),r=matchMedia("(prefers-reduced-motion: reduce)");function g(k){try{return localStorage.getItem("rayume:"+k)}catch(e){}}function a(){var p=g("theme"),q=g("contrast"),s=g("motion");d.dataset.theme=p==="dark"?"dark":"light";d.dataset.contrast=(q?q==="on":c.matches)?"more":"normal";d.dataset.links=g("links")==="on"?"underline":"auto";d.dataset.motion=(s?s==="on":r.matches)?"reduce":"full";d.dataset.colors=g("colors")==="on"?"colorblind":"default"}a();m.addEventListener("change",a);c.addEventListener("change",a);r.addEventListener("change",a);addEventListener("rayume:theme",a)})()`;

// headRan tells RunLate that the browser ran these
const signedInScript = `window.headRan=1;try{if(localStorage.getItem("${signedInKey}"))document.documentElement.dataset.signedIn="";if(localStorage.getItem("${keptKey}"))document.documentElement.dataset.kept=""}catch(e){}`;

const headScript = darkMode ? `${signedInScript};${themeScript}` : signedInScript;

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${GeistSerifRegular.variable} h-full antialiased`}
      // the script in <head> sets data-signed-in, data-kept and data-theme before React hydrates
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <RunLate code={headScript} />
        <LangProvider lang={lang}>
          <Suggest />
          {children}
        </LangProvider>
        <Precache />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
