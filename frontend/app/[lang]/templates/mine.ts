"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import { ApiError, typesetPdf } from "@/lib/api";
import { currentUser, onSwitch } from "@/lib/auth";
import type { ResumeContent } from "@/lib/api";
import { keep, readKept } from "@/lib/kept";
import { buildBody, startDoc } from "../resumes/model";
import { masterOf, useExperiences, useMasterFailed, useMe } from "../resumes/store";
import { inline, styled } from "../resumes/tex";
import type { Template } from "./api";
import { openPdf } from "./pdf";

// The gallery with your own Master Resume in it: each template Rayume fills, typeset with it for its card and the
// viewer. Nothing is saved on the server; the pages stay in this browser (lib/kept.ts) until the resume or the template changes.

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

// undefined until it's known
export function useSignedIn() {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    let live = true;
    currentUser().then((u) => live && setOn(!!u), () => live && setOn(false));
    return () => {
      live = false;
    };
  }, []);
  return on;
}

// what a template is filled with: undefined while it loads, null without an experience to show. Signed in only: the store's calls send
// anyone else to /login
export function useMyContent() {
  const me = useMe();
  const list = useExperiences();
  const failed = useMasterFailed();
  return useMemo(() => (me && list ? (list.length ? masterOf(me, list).content : null) : failed ? null : undefined), [me, list, failed]);
}

// body is everything the page says; edition is the template's updated_at, unset when the page asking doesn't know it
type Render = { body: string; edition?: string; pdf: Promise<Blob>; picture?: string };
const renders = new Map<string, Render>();
let unpacked: { body: string; done: Promise<void> } | undefined;
export const myPicture = (slug: string) => renders.get(slug)?.picture;
onSwitch(() => {
  for (const r of renders.values()) if (r.picture) URL.revokeObjectURL(r.picture);
  renders.clear();
  unpacked = undefined;
});

const bodyOf = (content: ResumeContent) => `${content.language}\n${content.setup ? JSON.stringify(content.setup) : ""}${buildBody(content, false)}`;

// the pages this browser kept from another visit, read once for each state of the resume
function unpack(account: string, body: string) {
  if (unpacked?.body !== body) {
    const mine = {
      body,
      done: readKept(account, body).then((pages) => {
        if (unpacked !== mine) return;
        for (const k of pages)
          if (renders.get(k.slug)?.body !== body)
            renders.set(k.slug, { body, edition: k.edition, pdf: Promise.resolve(k.pdf), picture: URL.createObjectURL(k.picture) });
      }),
    };
    unpacked = mine;
  }
  return unpacked!.done;
}

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function typeset(slug: string, content: ResumeContent) {
  const tex = await source(slug);
  if (!tex) throw new ApiError(502, "preview_failed");
  for (let tries = 0; ; tries++) {
    try {
      return await typesetPdf(slug, inline(styled(tex, startDoc(content).setup, content.language ?? undefined), buildBody(content, false)));
    } catch (e) {
      // busy: the person's rate or the sandbox's slots, free again in about a second
      if (!(e instanceof ApiError && e.status === 429) || tries === 3) throw e;
      await wait(1000);
    }
  }
}

// the page set with this text and this edition of the template, if there is one
function found(slug: string, body: string, edition?: string) {
  const r = renders.get(slug);
  if (r?.body !== body || (edition && r.edition && r.edition !== edition)) return;
  r.edition ??= edition;
  return r;
}

function render(slug: string, content: ResumeContent, edition?: string) {
  const body = bodyOf(content);
  let r = found(slug, body, edition);
  if (!r) {
    const made: Render = { body, edition, pdf: typeset(slug, content) };
    renders.set(slug, made);
    made.pdf.catch(() => renders.get(slug) === made && renders.delete(slug));
    r = made;
  }
  return r;
}

export async function myPdf(slug: string, content: ResumeContent, kept?: { account: string; edition: string }) {
  if (kept) await unpack(kept.account, bodyOf(content));
  return render(slug, content, kept?.edition).pdf;
}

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
    // smaller than a PNG, which a browser that can't write WebP gives
    return await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", 0.92));
  } finally {
    task.destroy();
    URL.revokeObjectURL(url);
  }
}

// Cards ask three at a time, as many as the API runs at once for one person, the first in the grid first: the browser reports
// the cards on screen in no particular order.
const atOnce = 3;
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

// A card's picture of your resume. One kept from before is there as soon as the account is known (waiting until then);
// otherwise it's typeset when the card is near the screen (busy while it is, fresh once it's in), and until then, or if
// it can't be, the card keeps its sample. A card scrolled past before its turn gives it up, and asks again when it's back.
export function useMyPicture({ slug, updated_at: edition }: Template, card: RefObject<HTMLElement | null>) {
  const account = useMe()?.public_id;
  const content = useMyContent();
  const [picture, setPicture] = useState(() => myPicture(slug));
  const [fresh, setFresh] = useState(false);
  const [looked, setLooked] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!content || !account) return;
    let live = true;
    const body = bodyOf(content);
    let seen: IntersectionObserver | undefined;
    const ask: Ask = {
      card: card.current!,
      run: async () => {
        seen?.disconnect();
        setBusy(true);
        try {
          const r = render(slug, content, edition);
          if (!r.picture) {
            const pdf = await r.pdf;
            const page = await draw(pdf);
            r.picture = URL.createObjectURL(page);
            void keep({ account, slug, edition, body, pdf, picture: page });
          }
          if (!live) return;
          setFresh(true);
          setPicture(r.picture);
        } catch {
          // the sample stays
        } finally {
          if (live) setBusy(false);
        }
      },
    };
    unpack(account, body).then(() => {
      if (!live) return;
      setLooked(true);
      const had = found(slug, body, edition)?.picture;
      if (had) return setPicture(had);
      seen = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return void asks.delete(ask);
          asks.add(ask);
          setTimeout(next); // once every card on screen has asked
        },
        { rootMargin: "300px" },
      );
      seen.observe(ask.card);
    });
    return () => {
      live = false;
      asks.delete(ask);
      seen?.disconnect();
    };
  }, [slug, edition, account, content, card]);
  return { picture, busy, fresh, waiting: !picture && (content === undefined || (!!content && !looked)) };
}
