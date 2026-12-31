import type { MetadataRoute } from "next";
import { site, siteText } from "./[lang]/share";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site,
    short_name: site,
    description: siteText.en.description,
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
