// The first page of a PDF (a blob URL) drawn at a width in CSS pixels, as a PNG blob URL: a card's picture, and how many pages it has
export async function firstPage(url: string, width: number): Promise<{ pic: string; pages: number }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ url });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: (width * devicePixelRatio) / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    const pic = await new Promise<string>((ok, fail) => canvas.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : fail(new Error("no image"))), "image/png"));
    return { pic, pages: doc.numPages };
  } finally {
    void task.destroy();
  }
}
