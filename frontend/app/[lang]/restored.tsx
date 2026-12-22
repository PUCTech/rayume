"use client";

import { useEffect } from "react";
import { restoredKey } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";
import { toast } from "./toast";

const text = copy({
  en: "Your account is back. It won't be erased.",
  "pt-BR": "Sua conta voltou. Ela não vai mais ser apagada.",
});

// Signing in undoes a deleted account, so it's said: a password sign-in leaves a mark in this tab (lib/auth.ts), a
// provider's comes back with ?restored=1.
export function Restored() {
  const t = text[useLang()];
  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has("restored") && !sessionStorage.getItem(restoredKey)) return;
    sessionStorage.removeItem(restoredKey);
    url.searchParams.delete("restored");
    window.history.replaceState(window.history.state, "", url);
    toast(t, { ms: 7000 });
  }, [t]);
  return null;
}
