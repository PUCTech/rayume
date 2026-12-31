import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import type { ImageResponse } from "next/og";
import sharp from "sharp";
import { MARK_D } from "./[lang]/logo";

// What the link previews of a guide, a post (app/og) and a template (/templates/[id]) are drawn with: the site's sky
// (assets/sky.jpg), its ink, Geist and Geist Serif (TTFs in assets/fonts, since the image renderer reads
// neither woff2 nor next/font), and the manta. Every other page shows public/og, taken from the landing's hero.
// scripts/previews.mjs takes both pictures again: run it when the hero or the sky changes.
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
export const fonts = async () => [
  { name: "Geist Serif", data: await font("GeistSerif-Regular.ttf"), weight: 400 as const, style: "normal" as const },
  { name: "Geist", data: await font("Geist-Regular.ttf"), weight: 400 as const, style: "normal" as const },
  { name: "Geist", data: await font("Geist-Medium.ttf"), weight: 500 as const, style: "normal" as const },
];
// any image under public/ (a template's preview_url), as a data URL; PNGs and the Overleaf JPEGs
export const picture = async (path: string) =>
  `data:image/${path.endsWith(".png") ? "png" : "jpeg"};base64,${await readFile(join(process.cwd(), "public", path), "base64")}`;

const sky = `data:image/jpeg;base64,${await readFile(join(process.cwd(), "assets/sky.jpg"), "base64")}`;

export const ink = "#0c0e14";
export const accent = "#271bf4";

export const jpeg = async (image: ImageResponse) =>
  (await sharp(await image.arrayBuffer()).jpeg({ quality: 86 }).toBuffer()).toString("base64");

export const served = (picture: string) =>
  new Response(Buffer.from(picture, "base64"), {
    headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });

export function Mark({ height, color = ink }: { height: number; color?: string }) {
  return (
    <svg width={(height * 182) / 243} height={height} viewBox="0 0 182 243">
      <path d={MARK_D} fill={color} fillRule="evenodd" />
    </svg>
  );
}

// The frame every preview shares: the sky, the wordmark top left, and the picture on the right
export function Frame({ children, picture = null }: { children: ReactNode; picture?: ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", color: ink, fontFamily: "Geist", backgroundColor: "#fff" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the image renderer draws plain <img> */}
      <img src={sky} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", width: picture ? 640 : 1060, padding: "48px 0 0 64px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Mark height={42} />
          <span style={{ fontFamily: "Geist Serif", fontSize: 38, letterSpacing: -0.4 }}>Rayume</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 78 }}>{children}</div>
      </div>
      {picture}
    </div>
  );
}

const oneRun = (s: string) => s.replaceAll(" ", "\u00a0");

export function balance(title: string, most: number) {
  const words = title.split(" ");
  const count = Math.ceil(title.length / most);
  for (let width = Math.ceil(title.length / count); ; width++) {
    const lines = [""];
    for (const word of words) {
      const last = lines[lines.length - 1];
      if (last && last.length + 1 + word.length > width) lines.push(word);
      else lines[lines.length - 1] = last ? `${last} ${word}` : word;
    }
    if (lines.length <= count || width >= most) return lines;
  }
}

export function Title({ children, room = 1060 }: { children: string; room?: number }) {
  const fontSize = children.length > 60 ? 66 : children.length > 36 ? 76 : 86;
  return (
    <div style={{ display: "flex", flexDirection: "column", fontWeight: 500, fontSize, lineHeight: 1.02, letterSpacing: fontSize * -0.05 }}>
      {balance(children, Math.floor(room / (fontSize * 0.48))).map((line) => (
        <div key={line} style={{ display: "flex" }}>
          {oneRun(line)}
        </div>
      ))}
    </div>
  );
}

export const Note = ({ children }: { children: string }) => (
  <div style={{ display: "flex", marginTop: 28, fontSize: 24, lineHeight: 1.4, whiteSpace: "nowrap", color: "rgba(12, 14, 20, 0.75)" }}>{oneRun(children)}</div>
);

// a page of a resume as a sheet of paper, cut off by the bottom edge of the preview
export function Sheet({ src, width, rotate = 0, style }: { src: string; width: number; rotate?: number; style?: object }) {
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        width,
        transform: `rotate(${rotate}deg)`,
        borderRadius: 6,
        backgroundColor: "#fff",
        boxShadow: "0 2px 6px rgba(12, 14, 20, 0.08), 0 40px 80px -24px rgba(12, 14, 20, 0.35)",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the image renderer draws plain <img> */}
      <img src={src} width={width} height={(width * 2589) / 2000} alt="" />
    </div>
  );
}
