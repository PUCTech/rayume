import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // dev only: let a phone open the dev server through a Cloudflare quick tunnel or the LAN without its scripts being refused
  // no floating dev badge: Safari tints its bottom bar from a fixed element near the edge
  devIndicators: false,
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.*.*", "10.*.*.*"],
  experimental: {
    agentFeedback: true,
    // only the icons a page uses end up in its bundle
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  cacheComponents: true,
  // nothing frames the site, so no other site may (clickjacking); a full CSP is in issue #218
  async headers() {
    // public/ files are served with max-age=0 by default, so every visit asked again for each preview, PDF and
    // video. Their names aren't hashed, so a day fresh, then a week served stale while the browser rechecks.
    // files only, by extension: /resumes is also the signed-in app's route
    const assets = ["previews", "resumes", "demos", "auth", "logos", "companies", "team"]
      .map((dir) => ({ source: `/${dir}/:file*.:ext(pdf|png|jpg|jpeg|svg|webp|mp4|webm)`, headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }));
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }, ...assets];
  },
  // the docs read their Markdown from disk (app/[lang]/docs/pages.ts): ship it with any function that renders them
  outputFileTracingIncludes: { "/**": ["./app/[[]lang]/docs/content/**/*.md"] },
  // optimized images keep a month in Vercel's cache (the default follows the source's max-age, a day above)
  // 90 for the resources covers, whose hairlines blur at the default 75
  images: { minimumCacheTTL: 2_678_400, qualities: [75, 90] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
