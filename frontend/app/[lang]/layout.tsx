import type { Metadata, Viewport } from "next";
import { share, site } from "./share";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import "../prism.css";
import { Precache } from "./precache";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { darkMode } from "@/lib/flags";
import { copy, langs } from "@/lib/i18n";
import { LangProvider } from "./lang";
import { getLang } from "./server-lang";
import { Suggest } from "./suggest";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// the display face (headings, the wordmark, big numbers): variable, so .font-display sets its width and optical size
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The site's metadata and link preview, which every page starts from (public pages set their own title and
// description with share()). The preview image is app/opengraph-image.tsx; metadataBase makes its URL
// absolute, as previews need, on the production address even from a preview deployment.
const text = copy({
  en: { description: "Turn class projects, hackathons and internships into LaTeX resumes tailored to every job.", title: "Rayume: your day to day tool to jobhunt" },
  "pt-BR": { description: "Transforme projetos da faculdade, hackathons e estágios em currículos LaTeX feitos para cada vaga.", title: "Rayume: sua ferramenta do dia a dia para buscar emprego" },
});
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const { description, title } = text[lang];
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
    ? [{ media: "(prefers-color-scheme: dark)", color: "#171615" }, { media: "(prefers-color-scheme: light)", color: "#271bf4" }]
    : "#271bf4",
};

// Appearance (behind the dark mode flag): sets <html data-theme, data-contrast, data-links, data-motion, data-colors> before the first paint
// and follows the device. A fixed string, no user text in it. The person's choice (Settings → Appearance, in
// localStorage) wins over the device: theme "light" | "dark", contrast, links, motion and colors "on" | "off"; nothing follows it.
// Links and colour-blind colours have no device setting, so they're off until turned on. "rayume:theme" is fired when a choice changes.
const themeScript = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),c=matchMedia("(prefers-contrast: more)"),r=matchMedia("(prefers-reduced-motion: reduce)");function g(k){try{return localStorage.getItem("rayume:"+k)}catch(e){}}function a(){var p=g("theme"),q=g("contrast"),s=g("motion");d.dataset.theme=p==="light"||p==="dark"?p:m.matches?"dark":"light";d.dataset.contrast=(q?q==="on":c.matches)?"more":"normal";d.dataset.links=g("links")==="on"?"underline":"auto";d.dataset.motion=(s?s==="on":r.matches)?"reduce":"full";d.dataset.colors=g("colors")==="on"?"colorblind":"default"}a();m.addEventListener("change",a);c.addEventListener("change",a);r.addEventListener("change",a);addEventListener("rayume:theme",a)})()`;

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
      // the theme script sets data-theme before React hydrates
      suppressHydrationWarning={darkMode}
    >
      {darkMode && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
      )}
      <body className="min-h-full flex flex-col">
        <LangProvider lang={lang}>
          <Suggest />
          {children}
        </LangProvider>
        <Precache />
        <SpeedInsights />
      </body>
    </html>
  );
}
