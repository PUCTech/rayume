"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import { ApiError, typesetPdf } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import type { ResumeContent } from "@/lib/api";
import { buildBody } from "../resumes/model";
import { masterOf, useExperiences, useMe } from "../resumes/store";
import { inline, styled } from "../resumes/tex";
import { openPdf } from "./pdf";

// The gallery with your own Master Resume in it: each template Rayume fills, typeset with it for its card and the
// viewer. Nothing is saved; the PDFs live as long as the tab.

// each template's source, fetched once per visit: reopening a card shows it at once
const sources = new Map<string, Promise<string>>();
export function source(slug: string) {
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

export function useSignedIn() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    currentUser().then((u) => live && setOn(!!u), () => {});
    return () => {
      live = false;
    };
  }, []);
  return on;
}

// what a template is filled with, once there's an experience to show. Signed in only: the store's calls send
// anyone else to /login
export function useMyContent() {
  const me = useMe();
  const list = useExperiences();
  return useMemo(() => (me && list?.length ? masterOf(me, list).content : undefined), [me, list]);
}

type Render = { body: string; pdf: Promise<Blob>; picture?: string };
const renders = new Map<string, Render>();
export const myPicture = (slug: string) => renders.get(slug)?.picture;

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function typeset(slug: string, body: string, language?: string | null) {
  const tex = await source(slug);
  if (!tex) throw new ApiError(502, "preview_failed");
  for (let tries = 0; ; tries++) {
    try {
      return await typesetPdf(slug, inline(styled(tex, {}, language ?? undefined), body));
    } catch (e) {
      // busy: the person's rate or the sandbox's slots, free again in about a second
      if (!(e instanceof ApiError && e.status === 429) || tries === 3) throw e;
      await wait(1000);
    }
  }
}

function render(slug: string, content: ResumeContent) {
  const body = buildBody(content, false);
  let r = renders.get(slug);
  // typeset again only once the resume changed
  if (r?.body !== body) {
    r = { body, pdf: typeset(slug, body, content.language) };
    renders.set(slug, r);
    r.pdf.catch(() => renders.get(slug) === r && renders.delete(slug));
  }
  return r;
}
export const myPdf = (slug: string, content: ResumeContent) => render(slug, content).pdf;

// the first page as a picture, wide enough for a card on a sharp screen
async function draw(pdf: Blob) {
  const url = URL.createObjectURL(pdf);
  const task = await openPdf(url);
  try {
    const page = await (await task.promise).getPage(1);
    const viewport = page.getViewport({ scale: 800 / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return await new Promise<string>((ok, no) => canvas.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error("no picture")))));
  } finally {
    task.destroy();
    URL.revokeObjectURL(url);
  }
}

// Cards ask four at a time, as many as the sandbox compiles at once, the first in the grid first: the browser reports
// the cards on screen in no particular order.
const atOnce = 4;
type Ask = { card: HTMLElement; run: () => Promise<void> };
const asks = new Set<Ask>();
let running = 0;
function next() {
  while (running < atOnce && asks.size) {
    const first = [...asks].reduce((a, b) => (a.card.compareDocumentPosition(b.card) & Node.DOCUMENT_POSITION_PRECEDING ? b : a));
    asks.delete(first);
    running++;
    first.run().finally(() => {
      running--;
      next();
    });
  }
}

// A card's picture of your resume, typeset when the card is near the screen (busy while it is); until then, and if it
// can't be, the card keeps its sample. A card scrolled past before its turn gives it up, and asks again when it's back.
export function useMyPicture(slug: string, card: RefObject<HTMLElement | null>) {
  const content = useMyContent();
  const [picture, setPicture] = useState(() => myPicture(slug));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!content || !card.current) return;
    let live = true;
    const ask: Ask = {
      card: card.current,
      run: async () => {
        seen.disconnect();
        const r = render(slug, content);
        setBusy(!r.picture);
        try {
          r.picture ??= await draw(await r.pdf);
          if (live) setPicture(r.picture);
        } catch {
          // the sample stays
        } finally {
          if (live) setBusy(false);
        }
      },
    };
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return void asks.delete(ask);
        asks.add(ask);
        setTimeout(next); // once every card on screen has asked
      },
      { rootMargin: "300px" },
    );
    seen.observe(card.current);
    return () => {
      live = false;
      asks.delete(ask);
      seen.disconnect();
    };
  }, [slug, content, card]);
  return { picture, busy };
}
