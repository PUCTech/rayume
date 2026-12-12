"use client";

import { useEffect, useState } from "react";
import { Detail } from "./panel";
import type { Template } from "./api";

// The drawer's detail: fetches the template's source on open, so the grid never pays for 300 sources it
// doesn't show. The full page (app/templates/[id]/page.tsx) fetches it server-side instead.
export function OpenDetail({ t }: { t: Template }) {
  const [tex, setTex] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/templates/${t.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setTex(d?.tex_source ?? ""))
      .catch(() => live && setTex(""));
    return () => {
      live = false;
    };
  }, [t.slug]);

  if (tex === null) return <div className="min-h-[75vh] animate-pulse bg-mist lg:h-full" />;
  return <Detail t={t} tex={tex} />;
}
