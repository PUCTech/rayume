import localFont from "next/font/local";

// Latin Modern, the face LaTeX sets by default and one of the editor's five: what the landing's typeset pages are drawn in
export const latex = localFont({
  src: [
    { path: "./fonts/lm-roman-regular.woff2", weight: "400" },
    { path: "./fonts/lm-roman-bold.woff2", weight: "700" },
  ],
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
