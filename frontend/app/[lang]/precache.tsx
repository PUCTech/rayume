"use client";

import { useEffect } from "react";
import { getImageProps, type StaticImageData } from "next/image";
import { templates } from "./templates/data";

// the sizes each page shows a resume's picture at, shared with those pages so the images warmed here are the
// very URLs (same /_next/image width) they'll ask for
export const sheetSizes = {
  gallery: "(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw",
};

// Warms the browser's cache with every resume picture once a page has loaded and the browser
// is idle (not on a slow or metered connection), so /resumes and /templates draw them at once. Plain image requests, no API: the browser picks the
// same srcset candidate the page's <Image> would.
function warmImage(src: string | StaticImageData, sizes: string) {
  const { props } = getImageProps({ src, alt: "", fill: true, sizes });
  const img = new Image();
  img.sizes = props.sizes ?? "";
  img.srcset = props.srcSet ?? "";
  img.src = props.src;
}

export function Precache() {
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData: boolean; effectiveType: string } };
    if (connection?.saveData || (connection && connection.effectiveType !== "4g")) return;
    const warm = () => {
      for (const t of templates) for (const sizes of Object.values(sheetSizes)) warmImage(`/resumes/${t.file}.png`, sizes);
    };
    // Safari has no requestIdleCallback
    const idle = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f) : setTimeout(f, 1500));
    if (document.readyState === "complete") idle(warm);
    else addEventListener("load", () => idle(warm), { once: true });
  }, []);
  return null;
}
