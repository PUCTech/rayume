import { lang } from "next/root-params";
import { isLang, type Lang } from "@/lib/i18n";

// The page's language in a server component, from the [lang] segment the proxy rewrote to (proxy.ts).
// The layout's generateStaticParams lists the only two, so anything else never renders.
export async function getLang(): Promise<Lang> {
  const l = await lang();
  return isLang(l) ? l : "en";
}
