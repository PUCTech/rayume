import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { Frame, Note, Sheet, Title, contentType, fonts, jpeg, picture, served, size } from "@/app/banner";
import { findTemplate } from "../api";

// The image route is evaluated during build (to collect its metadata), when the API may not be
// reachable; null then, so that never fails the build.
const fetchTemplate = (id: string) => findTemplate(id).catch(() => null);

export async function generateImageMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await fetchTemplate(id);
  if (!t) return [];
  return [{ id: "card", size, contentType, alt: `The ${t.name} resume template, filled in with a real resume, on Rayume` }];
}

// A template's own preview: its name, what it is, and (for the ones with a render) its real page, upright
// like a sheet on a desk. An imported template has no render yet, so it shows only its name and credit.
// Cached, because the built site answers 500 to an image that reads a file uncached (next dev doesn't).
async function card(id: string) {
  "use cache";
  cacheLife("minutes");
  const t = await fetchTemplate(id);
  if (!t) return jpeg(new ImageResponse(<Frame>{null}</Frame>, { ...size, fonts: await fonts() }));

  const facts = [t.layout, t.color, t.density, t.ats ? "ATS-friendly" : null].filter(Boolean).join(" · ");
  // the license by its short name, so the credit stays on one line
  const license = (t.license ?? "").replace("LaTeX Project Public License", "LPPL");
  const credit = t.source === "Rayume"
    ? `By Rayume${license ? ` · ${license}` : ""}`
    : [t.author ? `By ${t.author}` : "", t.source ? `on ${t.source}` : "", license].filter(Boolean).join(" · ");
  // only a same-origin path is a file under public/; anything else gets no picture
  const src = t.preview_url?.startsWith("/") ? await picture(t.preview_url).catch(() => null) : null;

  return jpeg(new ImageResponse(
    (
      <Frame picture={src && <Sheet src={src} width={440} style={{ right: 80, top: 64 }} />}>
        <Title room={src ? 560 : undefined}>{t.name}</Title>
        {facts && <Note>{facts}</Note>}
        {credit && <div style={{ display: "flex", marginTop: 12, fontSize: 22, color: "rgba(12, 14, 20, 0.65)" }}>{credit}</div>}
      </Frame>
    ),
    { ...size, fonts: await fonts() },
  ));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  return served(await card((await params).id));
}
