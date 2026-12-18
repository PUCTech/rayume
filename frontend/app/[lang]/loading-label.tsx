"use client";

import { useLang } from "./lang";

// The "Loading" screen readers hear once per skeleton (skeletons.tsx), in the page's language
export function LoadingLabel() {
  return <span className="sr-only">{useLang() === "en" ? "Loading" : "Carregando"}</span>;
}
