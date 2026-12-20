import type { Metadata } from "next";
import { copy, type Lang } from "@/lib/i18n";
import { getLang } from "./server-lang";

// A public page's metadata with its link preview: the same title and description for the tab, Open Graph
// (Slack, WhatsApp, LinkedIn, iMessage) and X. Metadata merges shallowly, so a page that set only its title
// would share as "Rayume"; this sets all three together.
export const site = "Rayume";

// the site's own title and description: the layout's metadata, and the landing's structured data (json-ld.tsx)
export const siteText = copy({
  en: { description: "Turn class projects, hackathons and internships into LaTeX resumes tailored to every job.", title: "Rayume: your day to day tool to jobhunt" },
  "pt-BR": { description: "Transforme projetos da faculdade, hackathons e estágios em currículos LaTeX feitos para cada vaga.", title: "Rayume: sua ferramenta do dia a dia para buscar emprego" },
});

// The image goes along too: openGraph set here replaces the layout's, image included, and wins over an
// opengraph-image file in the page's own segment. image is a page's own (a template's), the site's banner
// otherwise: the opengraph-image route and its twitter-image twin.
type Image = { og: string; x: string; alt: string };
const banner: Image = { og: "/opengraph-image", x: "/twitter-image", alt: "Rayume: your day to day tool to jobhunt" };
export const share = (title: string, description: string, image = banner, lang: Lang = "en"): Metadata => ({
  title,
  description,
  openGraph: { type: "website", siteName: site, locale: lang === "en" ? "en_US" : "pt_BR", title, description, images: [{ url: image.og, width: 1200, height: 630, alt: image.alt }] },
  twitter: { card: "summary_large_image", title, description, images: [{ url: image.x, width: 1200, height: 630, alt: image.alt }] },
});

// A page's generateMetadata in both languages: export const generateMetadata = shareIn({ en: [title, description], "pt-BR": [...] })
export const shareIn = (c: Record<Lang, [title: string, description: string]>, image?: Image) => async (): Promise<Metadata> => {
  const lang = await getLang();
  return share(...c[lang], image, lang);
};

// A signed-in page's tab title, in the page's language; never indexed
export const privateTitle = (c: Record<Lang, string>) => async (): Promise<Metadata> => ({ title: `${c[await getLang()]} · Rayume`, robots: { index: false } });
