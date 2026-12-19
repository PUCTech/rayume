import { readFileSync, writeFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

// The API the build talks to: https://api.rayume.com, or VITE_API_URL for a local backend. The manifest's API host
// permission follows it, so a release build never asks for localhost; the job sites' (the pill, page.ts) stay.
function hostPermission(api: string): Plugin {
  return {
    name: "host-permission",
    writeBundle({ dir }) {
      const path = `${dir}/manifest.json`;
      const manifest = JSON.parse(readFileSync(path, "utf8"));
      manifest.host_permissions[0] = `${new URL(api).origin}/*`;
      writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
    },
  };
}

// popup.html and the service worker; public/manifest.json is copied to dist/. Load dist/ unpacked in the browser.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "VITE_"); // .env files, then the shell's VITE_ variables
  return {
    plugins: [react(), tailwindcss(), hostPermission(env.VITE_API_URL || "https://api.rayume.com")],
    build: {
      rollupOptions: {
        input: { popup: "popup.html", panel: "panel.html", background: "src/background.ts", page: "src/page.ts" },
        // the manifest names the worker and the content script by fixed paths
        output: { entryFileNames: (chunk) => (chunk.name === "background" || chunk.name === "page" ? `${chunk.name}.js` : "assets/[name]-[hash].js") },
      },
    },
    // the Rayume mark comes from frontend/app/[lang]/logo.tsx; dedupe keeps that file on this package's React
    resolve: { dedupe: ["react", "react-dom"] },
    server: { fs: { allow: [".."] } },
  };
});
