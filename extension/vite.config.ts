import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// popup.html is the only page; public/manifest.json is copied to dist/ as is. Load dist/ unpacked in the browser.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { rollupOptions: { input: "popup.html" } },
  // the manta mark comes from frontend/app/logo.tsx; dedupe keeps that file on this package's React
  resolve: { dedupe: ["react", "react-dom"] },
  server: { fs: { allow: [".."] } },
});
