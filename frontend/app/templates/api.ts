import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";

// The public gallery's data (docs/backend/endpoints/templates.md). GET /templates returns every template;
// slug is the id in /templates/{slug} and, for the six the backend typesets, the basename in
// public/resumes/. The shape and credit fields are nullable: a template imported but not yet curated
// leaves them null, and the gallery treats a null as "not listed under that filter".
export type Template = {
  slug: string;
  name: string;
  preview_url: string | null;
  // the sample PDF the viewer opens; null when there's none yet
  pdf_url: string | null;
  tags: string[];
  author: string | null;
  license: string | null;
  abstract: string | null;
  source: string | null;
  layout: string | null;
  color: string | null;
  density: string | null;
  language: string | null;
  ats: boolean;
  popular: number;
  created_at: string;
  updated_at: string;
};

export type TemplateDetail = Template & { tex_source: string };

const api = process.env.NEXT_PUBLIC_API_URL;

// The gallery is cached for minutes, not baked in at build: templates are seeded in the database and the overleaf
// import writes to it outside of deploys. cacheLife("minutes") serves the cached list at once and refetches it
// in the background, so a new template shows within a few minutes without a rebuild, and no visitor waits on
// the API (it took ~1 s on every visit when this was fetched live).

export async function listTemplates(): Promise<Template[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${api}/templates`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

// one cached fetch per slug, shared by the page, its metadata and its preview image; null when there's none
export async function findTemplate(slug: string): Promise<TemplateDetail | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${api}/templates/${encodeURIComponent(slug)}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// One template with its LaTeX source, for the detail page. An unknown slug (or an API we can't reach)
// renders the 404 page.
export async function getTemplate(slug: string): Promise<TemplateDetail> {
  return (await findTemplate(slug)) ?? notFound();
}
