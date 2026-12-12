import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // an imported template's sample PDF is Overleaf's; pdf.js can't read it cross-origin, so serve it same-origin
  async rewrites() {
    return [{ source: "/overleaf/:slug/:file(\\w+\\.pdf)", destination: "https://www.overleaf.com/latex/templates/:slug/:file" }];
  },
  cacheComponents: true,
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
