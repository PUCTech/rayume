import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// bundled, not from a CDN: MV3 runs no remote code
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// Page 1 of the PDF at `url`, sharp at the screen's density. Blurred until it's drawn, and while `busy`.
export function Thumb({ url, busy }: { url: string | null; busy: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const task = pdfjs.getDocument({ url });
    (async () => {
      const page = await (await task.promise).getPage(1);
      const el = canvas.current;
      if (cancelled || !el) return;
      const viewport = page.getViewport({ scale: (el.clientWidth / page.getViewport({ scale: 1 }).width) * devicePixelRatio });
      el.width = viewport.width;
      el.height = viewport.height;
      await page.render({ canvas: el, viewport }).promise;
      if (!cancelled) setDrawn(true);
    })().catch(() => {});
    return () => {
      cancelled = true;
      setDrawn(false);
      task.destroy();
    };
  }, [url]);

  return (
    <>
      {!drawn && <span aria-hidden className="absolute inset-0 animate-pulse bg-ink/[0.07] motion-reduce:animate-none" />}
      <canvas
        ref={canvas}
        aria-hidden
        className={`block w-full bg-white transition-[filter,opacity] duration-700 motion-reduce:transition-none ${!drawn ? "opacity-0" : busy ? "opacity-50 blur-[3px]" : ""}`}
      />
    </>
  );
}
