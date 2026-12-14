import type { Metadata } from "next";
import { share } from "../../share";
import Link from "next/link";
import { TemplateDetail } from "../detail";
import { getTemplate } from "../api";

// metadata reads the slug, which only exists at request time, so this page blocks (its fetch is cached for minutes)
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/templates/[id]">): Promise<Metadata> {
  const t = await getTemplate((await params).id);
  // a sentence for whoever the link is sent to; the page itself shows the template's own abstract
  const kind = t.layout ? `a ${t.layout.toLowerCase()} ` : "a ";
  const by = t.source === "Rayume" ? "" : t.author ? ` by ${t.author}` : "";
  return share(`${t.name} · Rayume templates`, `${t.name}, ${kind}LaTeX resume template${by}, shown filled in with a real resume. Make yours with Rayume.`, {
    // its own banner (opengraph-image.tsx here, the "card" its generateImageMetadata names)
    og: `/templates/${t.slug}/opengraph-image/card`,
    x: `/templates/${t.slug}/twitter-image/card`,
    alt: `The ${t.name} resume template, filled in with a real resume, on Rayume`,
  });
}

export default function TemplatePage({ params }: PageProps<"/[lang]/templates/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <Link href="/templates" className="text-sm font-medium text-ink/60 transition hover:text-ink">
        ← All templates
      </Link>
      <div className="mt-6 overflow-hidden rounded-[28px] bg-paper shadow-[0_24px_80px_-32px_rgb(22_27_34/0.35)] ring-1 ring-ink/10 lg:h-[calc(100vh-10rem)]">
        <TemplateDetail params={params} />
      </div>
    </div>
  );
}
