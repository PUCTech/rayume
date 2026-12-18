"use client";

import { currentUser, showIn } from "@/lib/auth";
import { setLocaleCookie, type Lang } from "@/lib/i18n";
import { updateMe } from "./resumes/store";

// The person picked a language (the footer, the banner): remember it, save it to the account when signed in
// (the account wins once signed in, lib/auth.ts), and show this page in it.
export async function switchLanguage(lang: Lang) {
  setLocaleCookie(lang);
  const user = await currentUser().catch(() => null);
  if (user && user.language !== lang) await updateMe({ language: lang }).catch(() => {});
  showIn(lang);
}
