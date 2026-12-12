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

// The gallery is read live, not cached at build: templates are seeded in the database and the overleaf
// import writes to it outside of deploys, so a static or ISR page would miss them until the next build.

export async function listTemplates(): Promise<Template[]> {
  try {
    const res = await fetch(`${api}/templates`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

// One template with its LaTeX source, for the detail page. An unknown slug (or an API we can't reach)
// renders the 404 page.
export async function getTemplate(slug: string): Promise<TemplateDetail> {
  let res: Response | null = null;
  try {
    res = await fetch(`${api}/templates/${slug}`, { cache: "no-store" });
  } catch {
    notFound();
  }
  if (!res || !res.ok) notFound();
  return res.json();
}
