import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // CI type-checks with tsc beside the build (.github/workflows/frontend.yml); every other build checks as usual
  typescript: { ignoreBuildErrors: process.env.CI_SEPARATE_TYPECHECK === "1" },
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
