"use client";

import "./globals.css";
import ErrorPage from "./[lang]/error";
import { fontClass, headScript } from "./[lang]/head";
import { LangProvider } from "./[lang]/lang";
import { RunLate } from "./[lang]/run-late";
import { LOCALE_COOKIE, isLang, readCookie } from "@/lib/i18n";

export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  const chosen = typeof document === "undefined" ? null : readCookie(LOCALE_COOKIE);
  const lang = chosen && isLang(chosen) ? chosen : "en";
  return (
    <html lang={lang} className={fontClass} suppressHydrationWarning>
      <head>
        <title>Rayume</title>
      </head>
      <body className="min-h-full">
        <RunLate code={headScript} />
        <LangProvider lang={lang}>
          <ErrorPage {...props} />
        </LangProvider>
      </body>
    </html>
  );
}
