import type { MetadataRoute } from "next";

// The signed-in app and the one-time auth pages stay out of search; everything else, assets included, is open.
// /app is only that page (not /apple-icon). /resumes/ also holds the gallery's sample PDFs and images (public/resumes), which stay crawlable.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/resumes/*."],
      disallow: ["/home", "/resumes", "/jobs", "/calendar", "/prep", "/settings", "/onboarding", "/app$", "/app/", "/connect", "/forgot-password", "/reset-password", "/verify-email", "/unsubscribe", "/passkey", "/api/"],
    },
    sitemap: "https://rayume.com/sitemap.xml",
  };
}
