import type { Metadata, Viewport } from "next";
import { share, site, siteText } from "./share";
import "../globals.css";
import "../prism.css";
import { Precache } from "./precache";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { indexed, langs } from "@/lib/i18n";
import { fontClass, headScript } from "./head";
import { LangProvider } from "./lang";
import { getLang } from "./server-lang";
import { Suggest } from "./suggest";
import { RunLate } from "./run-late";

// The site's metadata and link preview, which every page starts from (public pages set their own title and
// description with share()). The preview image is public/og's; metadataBase makes its URL
// absolute, as previews need, on the production address even from a preview deployment. Its text is siteText (share.ts).
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const { description, title } = siteText[lang];
  const { openGraph, ...rest } = share(title, description, undefined, lang);
  return {
    metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "rayume.com"}`),
    applicationName: site,
    ...rest,
    openGraph: { ...openGraph, url: indexed("/", lang) },
  };
}

// the two languages, both built ahead (the proxy picks one per request, and never lets another segment here)
export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

// the paper the pages are on, for the browser's bar on phones; the theme script swaps it when dark was chosen
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html
      lang={lang}
      className={fontClass}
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
