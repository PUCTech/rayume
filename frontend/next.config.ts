import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const api = process.env.NEXT_PUBLIC_API_URL ?? "";
// Where the site may load from and send to. Pages are prerendered, so no nonce: inline scripts are allowed, and this
// keeps out scripts from other hosts and stops an injected one from sending data anywhere but our API.
const csp = Object.entries({
  "default-src": "'self'",
  "script-src": `'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src": "'self' 'unsafe-inline'",
  // pictures from GitHub, Google and LinkedIn sign-ins, and ours from the API
  "img-src": `'self' data: blob: ${api} https://avatars.githubusercontent.com https://*.googleusercontent.com https://media.licdn.com`,
  "font-src": "'self' data: blob:",
  "connect-src": `'self' data: blob: ${api}${dev ? " ws: wss:" : ""}`,
  "media-src": "'self' blob:",
  "worker-src": "'self' blob:",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'none'",
}).map(([k, v]) => `${k} ${v}`).join("; ");

const nextConfig: NextConfig = {
  // dev only: let a phone open the dev server through a Cloudflare quick tunnel or the LAN without its scripts being refused
  // no floating dev badge: Safari tints its bottom bar from a fixed element near the edge
  devIndicators: false,
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.*.*", "10.*.*.*"],
  experimental: {
    agentFeedback: true,
    globalNotFound: true,
    // only the icons a page uses end up in its bundle
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  cacheComponents: true,
  async headers() {
    // public/ files are served with max-age=0 by default, so every visit asked again for each preview, PDF and
    // video. Their names aren't hashed, so a day fresh, then a week served stale while the browser rechecks.
    // files only, by extension: /resumes is also the signed-in app's route
    const assets = ["og", "previews", "resumes", "auth", "logos", "companies", "team"]
      .map((dir) => ({ source: `/${dir}/:file*.:ext(pdf|png|jpg|jpeg|svg|webp|mp4|webm)`, headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }));
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self), publickey-credentials-get=(self), publickey-credentials-create=(self)" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      ],
    }, ...assets];
  },
  redirects: async () => [
    ...["opengraph-image", "twitter-image"].map((old) => ({ source: `/${old}`, destination: "/og/en.jpg", permanent: true })),
    { source: "/ai", destination: "/resume-mcp", permanent: true },
  ],
  // The proxy leaves paths with a dot alone, for files. One that is no file (/wp-login.php) would match app/[lang] and
  // answer the home page with a 200, a duplicate to search engines: once files are checked, send it to a page that isn't there.
  async rewrites() {
    // a page's Markdown copy (app/md)
    const md = "/:path*/:file([^/]+)\\.md";
    const beforeFiles = [
      { source: md, has: [{ type: "query" as const, key: "lang", value: "pt-br" }], destination: "/md/pt-BR/:path*/:file" },
      { source: md, destination: "/md/en/:path*/:file" },
    ];
    return { beforeFiles, afterFiles: [{ source: "/:file([^/]*\\.[^/]*)/:rest*", destination: "/en/not-a-page" }], fallback: [] };
  },
  // the docs read their Markdown from disk (app/[lang]/docs/pages.ts): ship it with any function that renders them
  outputFileTracingIncludes: { "/**": ["./app/[[]lang]/docs/content/**/*.md"] },
  // optimized images keep a month in Vercel's cache (the default follows the source's max-age, a day above)
  images: { minimumCacheTTL: 2_678_400 },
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
