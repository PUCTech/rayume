import type { Metadata, Viewport } from "next";
import { share, site } from "./share";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./prism.css";
import { Precache } from "./precache";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { darkMode } from "@/lib/flags";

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
// absolute, as previews need, on the production address even from a preview deployment.
const description = "Turn class projects, hackathons and internships into LaTeX resumes tailored to every job.";
export const metadata: Metadata = {
  metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "rayume.com"}`),
  applicationName: site,
  ...share("Rayume", description),
  openGraph: { type: "website", siteName: site, locale: "en_US", url: "/", title: "Rayume: your day to day tool to jobhunt", description },
  twitter: { card: "summary_large_image", title: "Rayume: your day to day tool to jobhunt", description },
};
// the paper the pages are on, for the browser's bar on phones
export const viewport: Viewport = { themeColor: "#f4f0ea" };

// Dark mode (developer flag): sets <html data-theme> from the system before the first paint and follows it.
// A fixed string, no user text in it.
// The person's choice (Account and data, Appearance) wins over the system: "light", "dark", or nothing to follow it.
const themeScript = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var p;try{p=localStorage.getItem("rayume:theme")}catch(e){}d.dataset.theme=p==="light"||p==="dark"?p:m.matches?"dark":"light"}a();m.addEventListener("change",a);addEventListener("rayume:theme",a)})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // the theme script sets data-theme before React hydrates
      suppressHydrationWarning={darkMode}
    >
      {darkMode && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
      )}
      <body className="min-h-full flex flex-col">
        {children}
        <Precache />
        <SpeedInsights />
      </body>
    </html>
  );
}
