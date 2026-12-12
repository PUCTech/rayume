import { ImageResponse } from "next/og";
import { Frame, Sheet, contentType, fonts, picture, size } from "../../banner";
import type { TemplateDetail } from "../api";

const api = process.env.NEXT_PUBLIC_API_URL;
const faces = await fonts();

// The image route is evaluated during build (to collect its metadata), when the API may not be
// reachable; fetch with a null fallback so that never fails the build. At request time the API is up,
// so a real slug returns its template.
async function fetchTemplate(slug: string): Promise<TemplateDetail | null> {
  try {
    const res = await fetch(`${api}/templates/${slug}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function generateImageMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await fetchTemplate(id);
  if (!t) return [];
  return [{ id: "card", size, contentType, alt: `The ${t.name} resume template, filled in with a real resume, on Rayume` }];
}

// A template's own preview: its name, what it is, and (for the six with a render) its real page, upright
// like a sheet on a desk. An imported template has no render yet, so it shows only its name and credit.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await fetchTemplate(id);
  if (!t) {
    return new ImageResponse(<Frame eyebrow="templates" picture={null}>{null}</Frame>, { width: 1200, height: 630, fonts: faces });
  }

  const facts = [t.layout, t.color, t.density, t.ats ? "ATS-friendly" : null].filter(Boolean).join(" · ");
  // the license by its short name, so the credit stays on one line
  const license = (t.license ?? "").replace("LaTeX Project Public License", "LPPL");
  const credit = t.source === "Rayume"
    ? `By Rayume${license ? ` · ${license}` : ""}`
    : [t.author ? `By ${t.author}` : "", t.source ? `on ${t.source}` : "", license].filter(Boolean).join(" · ");
  // only a same-origin path is a file under public/; anything else gets no picture
  const src = t.preview_url?.startsWith("/") ? await picture(t.preview_url).catch(() => null) : null;

  return new ImageResponse(
    (
      <Frame eyebrow="templates" picture={src ? <Sheet src={src} width={440} style={{ right: 80, top: 64 }} /> : null}>
        <div style={{ display: "flex", fontFamily: "Geist Serif", fontSize: 88, lineHeight: 1.02, letterSpacing: -2.8 }}>{t.name}</div>
        {facts && <div style={{ display: "flex", marginTop: 22, fontSize: 26, color: "rgba(22, 27, 34, 0.7)" }}>{facts}</div>}
        {credit && <div style={{ display: "flex", marginTop: 14, fontSize: 22, color: "rgba(22, 27, 34, 0.5)" }}>{credit}</div>}
      </Frame>
    ),
    { width: 1200, height: 630, fonts: faces },
  );
}
