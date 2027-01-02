import type { MetadataRoute } from "next";

// The signed-in app stays out of search by its own noindex (privateTitle, share.ts), which a crawler must be let in
// to read: a page blocked here is still indexed, by its address alone, when something links to it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/reset-password", "/verify-email", "/unsubscribe", "/api/"],
    },
    sitemap: "https://rayume.com/sitemap.xml",
  };
}
