import { lang } from "next/root-params";
import { isLang, type Lang } from "@/lib/i18n";

// The page's language in a server component, from the [lang] segment the proxy rewrote to (proxy.ts).
// Anything else is a path with a dot that is no file, which next.config.ts sends to a 404.
export async function getLang(): Promise<Lang> {
  const l = await lang();
  return isLang(l) ? l : "en";
}
