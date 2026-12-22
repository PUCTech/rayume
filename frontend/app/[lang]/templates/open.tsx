"use client";

import { useEffect, useState } from "react";
import { Detail } from "./panel";
import type { Template } from "./api";
import { source } from "./mine";
import { useLang } from "../lang";

// The drawer's detail: fetches the template's source on open, so the grid never pays for 300 sources it
// doesn't show; its page and details are there meanwhile. The full page (app/templates/[id]/page.tsx) fetches it server-side instead.
export function OpenDetail({ t }: { t: Template }) {
  const [tex, setTex] = useState("");
  const lang = useLang();
  useEffect(() => {
    let live = true;
    source(t.slug).then((s) => live && setTex(s));
    return () => {
      live = false;
    };
  }, [t.slug]);

  return <Detail t={t} tex={tex} lang={lang} />;
}
