"use client";

import { useEffect, useState } from "react";
import { Detail } from "./panel";
import type { Template } from "./api";
import { useLang } from "../lang";

// each template's source, fetched once per visit: reopening a card shows it at once
const sources = new Map<string, Promise<string>>();
function source(slug: string) {
  let tex = sources.get(slug);
  if (!tex) {
    tex = fetch(`${process.env.NEXT_PUBLIC_API_URL}/templates/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.tex_source ?? "")
      .catch(() => "");
    tex.then((s) => s || sources.delete(slug)); // a failure is retried on the next open
    sources.set(slug, tex);
  }
  return tex;
}

// The drawer's detail: fetches the template's source on open, so the grid never pays for 300 sources it
// doesn't show. The full page (app/templates/[id]/page.tsx) fetches it server-side instead.
export function OpenDetail({ t }: { t: Template }) {
  const [tex, setTex] = useState<string | null>(null);
  const lang = useLang();
  useEffect(() => {
    let live = true;
    source(t.slug).then((s) => live && setTex(s));
    return () => {
      live = false;
    };
  }, [t.slug]);

  if (tex === null) return <div className="min-h-[60vh] animate-pulse bg-mist sm:min-h-[75vh] lg:h-full" />;
  return <Detail t={t} tex={tex} lang={lang} />;
}
