import { langParam, type Lang } from "../../lib/i18n";
import type { Article } from "./resources/content";

// schema.org structured data (JSON-LD) for search engines: the landing, the guides and the posts.
// Built on the server from our own content only, never user or model text (docs/security/README.md).
export const origin = "https://rayume.com";

// the page's canonical, the ?lang= address proxy.ts names in its Link header
export const canonical = (path: string, lang: Lang) => `${origin}${path}?lang=${langParam[lang]}`;

export const organization = {
  "@type": "Organization",
  "@id": `${origin}/#organization`,
  name: "Rayume",
  url: origin,
  // the apple-icon route: a 180px PNG of the mark
  logo: `${origin}/apple-icon`,
  sameAs: ["https://github.com/PUCTech/rayume"],
};

// "<" escaped as <, so no string in the data can close the script tag (</script>)
export const ldJson = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}

// No ratings or reviews: we have none, so Google won't show a rich snippet for the app, only read it
export const landingLd = (lang: Lang, description: string) => ({
  "@context": "https://schema.org",
  "@graph": [
    organization,
    { "@type": "WebSite", "@id": `${origin}/#website`, name: "Rayume", url: origin, inLanguage: lang, publisher: { "@id": organization["@id"] } },
    {
      "@type": "SoftwareApplication",
      name: "Rayume",
      url: canonical("/", lang),
      description,
      inLanguage: lang,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": organization["@id"] },
    },
  ],
});

// The landing's FAQ (sections/faq.tsx): our own questions and answers, never the AI box's
export const faqLd = (items: [question: string, answer: string][]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
});

type Crumb = { href: string; label: string };

// A guide (Article) or a post (BlogPosting) at path, with its breadcrumb (the page's trail, then the page).
// The content carries one date, when it was last updated, so there's no datePublished.
export const articleLd = (a: Article, path: string, trail: Crumb[], lang: Lang) => {
  const url = canonical(path, lang);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": path.startsWith("/resources/blog/") ? "BlogPosting" : "Article",
        headline: a.title,
        description: a.description,
        dateModified: `${a.updated}T00:00:00Z`, // Google wants a full datetime with a time zone
        // the bylines name the team, so the author is the organization under that name
        author: { "@type": "Organization", name: a.author, url: origin },
        publisher: organization,
        inLanguage: lang,
        mainEntityOfPage: url,
        // the page's Open Graph image (share.ts's banner)
        image: `${origin}/opengraph-image`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [...trail, { href: path, label: a.title }].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: canonical(c.href, lang) })),
      },
    ],
  };
};
