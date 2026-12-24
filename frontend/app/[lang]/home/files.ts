import type { AttachmentAdapter, CompleteAttachment, PendingAttachment } from "@assistant-ui/react";
import { pageLang } from "@/lib/i18n";
import { pdfPictures, pdfText } from "../onboarding/cv";
import { toast } from "../toast";
import { text } from "./text";

export const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf";
export const PICTURES = 3;
const FILES = 4;
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PDF = 5 * 1024 * 1024;
const SIDE = 1568;
const MAX_CHARS = 1_400_000;

const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
const isPicture = (f: File) => /^image\/(png|jpeg|webp|gif)$/.test(f.type);

export class Files implements AttachmentAdapter {
  accept = "*";
  private there: () => readonly { type: string }[] = () => [];
  follow(there: () => readonly { type: string }[]) {
    this.there = there;
  }
  async add({ file }: { file: File }): Promise<PendingAttachment> {
    const t = text[pageLang()];
    const picture = isPicture(file);
    const there = this.there();
    const wrong =
      !picture && !isPdf(file) ? t.wrongFile : file.size > (picture ? MAX_BYTES : MAX_PDF) ? t.bigFile : there.length >= FILES || (picture && there.filter((a) => a.type === "image").length >= PICTURES) ? t.manyFiles : undefined;
    if (wrong) {
      toast(wrong, { tone: "error" });
      throw new Error(wrong);
    }
    return { id: crypto.randomUUID(), type: picture ? "image" : "document", name: file.name.slice(0, 300) || "image.png", contentType: file.type, file, status: { type: "requires-action", reason: "composer-send" } };
  }
  async send(a: PendingAttachment): Promise<CompleteAttachment> {
    return { ...a, status: { type: "complete" }, content: [] };
  }
  async remove() {}
}

function toData(from: CanvasImageSource, width: number, height: number) {
  for (let side = SIDE, quality = 0.86; ; side *= 0.8, quality -= 0.08) {
    const scale = Math.min(1, side / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "white";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(from, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", quality);
    if (data.length <= MAX_CHARS || side < 500) return data;
  }
}

export async function pictureOf(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    return toData(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

export async function readPdf(file: File): Promise<{ text: string } | { pictures: string[] }> {
  try {
    return { text: await pdfText(file) };
  } catch (e) {
    const pages = await pdfPictures(file, PICTURES).catch(() => []);
    if (!pages.length) throw e;
    return { pictures: pages.map((c) => toData(c, c.width, c.height)) };
  }
}
