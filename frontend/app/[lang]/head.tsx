import { Geist, Geist_Mono } from "next/font/google";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { darkMode } from "@/lib/flags";
import { signedInKey } from "@/lib/auth";
import { keptKey } from "@/lib/kept";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const fontClass = `${geistSans.variable} ${geistMono.variable} ${GeistSerifRegular.variable} h-full antialiased`;

// Appearance (behind the dark mode flag): sets <html data-theme, data-contrast, data-links, data-motion, data-colors> before the first paint
// and follows the device. A fixed string, no user text in it. The person's choice (Settings → Appearance, in
// localStorage) wins over the device; the theme is light unless "dark" was chosen (the device's dark mode no longer
// switches it): theme "light" | "dark", contrast, links, motion and colors "on" | "off"; nothing follows it.
// Links and colour-blind colours have no device setting, so they're off until turned on. "rayume:theme" is fired when a choice changes.
const themeScript = `(function(){var d=document.documentElement,c=matchMedia("(prefers-contrast: more)"),r=matchMedia("(prefers-reduced-motion: reduce)");function g(k){try{return localStorage.getItem("rayume:"+k)}catch(e){}}function a(){var p=g("theme"),q=g("contrast"),s=g("motion");d.dataset.theme=p==="dark"?"dark":"light";d.dataset.contrast=(q?q==="on":c.matches)?"more":"normal";d.dataset.links=g("links")==="on"?"underline":"auto";d.dataset.motion=(s?s==="on":r.matches)?"reduce":"full";d.dataset.colors=g("colors")==="on"?"colorblind":"default";document.querySelectorAll("meta[name=theme-color]").forEach(function(e){e.content=p==="dark"?"#15161b":"#ffffff"})}a();addEventListener("DOMContentLoaded",a);c.addEventListener("change",a);r.addEventListener("change",a);addEventListener("rayume:theme",a)})()`;

// headRan tells RunLate that the browser ran these
const signedInScript = `window.headRan=1;try{if(localStorage.getItem("${signedInKey}"))document.documentElement.dataset.signedIn="";if(localStorage.getItem("${keptKey}"))document.documentElement.dataset.kept=""}catch(e){}`;

export const headScript = darkMode ? `${signedInScript};${themeScript}` : signedInScript;
