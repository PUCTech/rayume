import type { Metadata } from "next";
import "./globals.css";
import { HINT_COOKIE, LOCALE_COOKIE, langs } from "@/lib/i18n";
import { fontClass, headScript } from "./[lang]/head";
import { LangProvider } from "./[lang]/lang";
import { Missing } from "./[lang]/missing";

export const metadata: Metadata = { title: "Page not found · Rayume", robots: { index: false } };

const pickLang = `(function(){var q=new URLSearchParams(location.search).get("lang"),c=(document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=([^;]*)/)||[])[1],h=/(?:^|; )${HINT_COOKIE}=pt-BR/.test(document.cookie),pt=/^pt/i.test(q||decodeURIComponent(c||"")||(h?"":navigator.language));if(!pt)return;document.documentElement.lang="pt-BR";function t(){document.title="Página não encontrada · Rayume"}t();addEventListener("DOMContentLoaded",t)})()`;

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`group/page ${fontClass}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${headScript};${pickLang}` }} />
      </head>
      <body className="min-h-full">
        {langs.map((lang) => (
          <div key={lang} className={lang === "en" ? "group-[[lang=pt-BR]]/page:hidden" : "hidden group-[[lang=pt-BR]]/page:block"}>
            <LangProvider lang={lang}>
              <Missing lang={lang} />
            </LangProvider>
          </div>
        ))}
      </body>
    </html>
  );
}
