import type { Metadata } from "next";
import { copy, type Lang } from "@/lib/i18n";
import { getLang } from "./server-lang";

// A public page's metadata with its link preview: the same title and description for the tab, Open Graph
// (Slack, WhatsApp, LinkedIn, iMessage) and X. Metadata merges shallowly, so a page that set only its title
// would share as "Rayume"; this sets all three together.
export const site = "Rayume";

// the site's own title and description: the layout's metadata, and the landing's structured data (json-ld.tsx)
export const siteText = copy({
  en: { description: "Paste a job posting and Rayume tailors your resume to it, sets it in LaTeX and remembers which one you sent. For students and junior developers.", title: "Rayume: AI resumes tailored to each job" },
  "pt-BR": { description: "Cole a vaga e o Rayume adapta o seu currículo a ela, monta em LaTeX e lembra qual você mandou. Para estudantes e devs em começo de carreira.", title: "Rayume: currículo com IA adaptado a cada vaga" },
});

// The image goes along too: openGraph set here replaces the layout's, image included, and wins over an
// opengraph-image file in the page's own segment. image is a page's own (a template's), the site's banner
// otherwise: the opengraph-image route and its twitter-image twin.
type Image = { og: string; x: string; alt: string };
const banner: Image = { og: "/opengraph-image", x: "/twitter-image", alt: "Rayume: your resume, rewritten for every job" };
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
