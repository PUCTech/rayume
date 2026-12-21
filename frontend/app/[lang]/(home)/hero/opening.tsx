"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { Container, keepLast } from "@/components/site";
import { useLang } from "../../lang";
import { HeroField, softwareGL } from "../backdrop";
import { Versions, text as versionsText } from "../sections/versions";
import { person, story } from "../story";
import { pageWords } from "./demo";
import { Hero } from "./hero";
import { latex } from "./latex-font";
import type { Frame, Stage3D, StageLayout } from "./scene";
import { vtex, versions } from "./versions";

const text = copy({
  en: {
    title: ["Your facts stay.", "The words change."],
    layers: [
      ["The job's words", "The terms the posting asks for, set where you've done them."],
      ["Your facts", "What you built and what came of it. Nothing invented."],
      ["The page", "Typeset in LaTeX, so you never touch the layout."],
    ],
  },
  "pt-BR": {
    title: ["Os fatos ficam.", "As palavras mudam."],
    layers: [
      ["As palavras da vaga", "Os termos que a vaga pede, onde você já fez aquilo."],
      ["Os seus fatos", "O que você fez e no que deu. Nada inventado."],
      ["A página", "Diagramada em LaTeX, sem você mexer no layout."],
    ],
  },
});

// The 3D stage needs motion, a real graphics card and a window tall enough to hold a whole act. Everyone else, and
// the server's first frame, gets the page's own HTML: the hero with its demo, then the versions.
const TALL = "(min-width: 1024px) and (min-height: 640px), (max-width: 1023px) and (min-height: 600px)";
let gl: boolean | undefined;
const webgl2 = () => {
  if (gl === undefined) {
    const c = document.createElement("canvas").getContext("webgl2");
    gl = !!c && !softwareGL();
    c?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return gl;
};
const able = () => matchMedia(TALL).matches && !reducedMotion() && webgl2();
const onAble = (cb: () => void) => {
  const queries = [matchMedia(TALL), matchMedia("(prefers-reduced-motion: reduce)")];
  queries.forEach((q) => q.addEventListener("change", cb));
  return () => queries.forEach((q) => q.removeEventListener("change", cb));
};

// how far down the track (0 to 1) each act is reached and left; between them the page moves
const actAt = (p: number) => {
  const go = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  return go(0.03, 0.4) + go(0.54, 0.92);
};
const fade = (n: number, a: number, b: number) => Math.min(1, Math.max(0, (n - a) / (b - a)));

// where an element sits inside the stage, before any transform (its entrance may still be running)
function box(el: HTMLElement, root: HTMLElement) {
  let [x, y] = [0, 0];
  for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

// The landing's one big moment: a single sheet that is rewritten, taken apart and dealt out as the page scrolls
// (scene.ts draws it). The words of each act are real HTML over the canvas, which only illustrates them.
export function Opening() {
  const [broken, setBroken] = useState(false);
  const staged = useSyncExternalStore(onAble, able, () => false) && !broken;
  if (!staged)
    return (
      <>
        <div className="bg-[linear-gradient(to_bottom,var(--color-wash),var(--color-paper)_70%)]">
          <HeroField>
            <Hero />
          </HeroField>
        </div>
        <Versions />
      </>
    );
  return <Stage onBroken={() => setBroken(true)} />;
}

function Stage({ onBroken }: { onBroken: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const v = versionsText[lang];
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const names = useRef<(HTMLLIElement | null)[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const scene = useRef<Stage3D | undefined>(undefined);
  const shown = useRef(0);
  const [ready, setReady] = useState(false);
  const [away, setAway] = useState(false);

  // each act's words come and go with the sheet, and the named layers keep a line to where they are in 3D
  const paint = useEffectEvent(({ act, layers }: Frame) => {
    const seen = [1 - fade(act, 0.06, 0.34), Math.min(fade(act, 0.45, 0.8), 1 - fade(act, 1.05, 1.28)), fade(act, 1.28, 1.6)];
    const move = [act * -90, (act - 1) * -60, (act - 2) * -50];
    words.current.forEach((el, i) => {
      if (!el) return;
      el.style.opacity = String(seen[i]);
      el.style.transform = `translateY(${move[i].toFixed(1)}px)`;
    });
    // the first act holds links and buttons, which must not take focus once they're gone
    if (words.current[0]) words.current[0].inert = seen[0] === 0;
    setAway(act > 0.2);
    lines.current.forEach((line, i) => {
      const name = names.current[i];
      if (!line || !name || !stage.current) return;
      const from = box(name, stage.current);
      const [x, y] = [from.x + from.w + 14, from.y + 12 + move[1]];
      const elbow = x + (layers[i][0] - x) * 0.45;
      line.setAttribute("d", `M${x} ${y}H${elbow}L${layers[i][0]} ${layers[i][1]}`);
    });
  });

  useEffect(() => {
    const [root, rail, el] = [stage.current!, track.current!, canvas.current!];
    let gone = false;

    const measure = (): StageLayout => {
      const phone = innerWidth < 1024;
      const [width, height] = [root.clientWidth, root.clientHeight];
      const sheet = box(page.current!, root);
      const middle = box(words.current[1]!.querySelector<HTMLElement>("[data-words]")!, root);
      const last = box(words.current[2]!.querySelector<HTMLElement>("[data-words]")!, root);
      const w = phone ? sheet.w * 0.94 : sheet.w * 0.98;
      return {
        width,
        height,
        phone,
        hero: { x: sheet.x + sheet.w / 2, y: phone ? sheet.y + (w * 1.26) / 2 : sheet.y + sheet.h / 2 + 12, w },
        apart: phone
          ? { x: width / 2, y: (middle.y + middle.h + height) / 2, w: Math.min(width * 0.62, (height - middle.y - middle.h) * 0.62) }
          : { x: width * 0.69, y: height * 0.56, w: Math.min(width * 0.36, height * 0.62) },
        fan: { top: last.y + last.h, left: last.x, width: last.w },
      };
    };

    const progress = () => {
      const r = rail.getBoundingClientRect();
      return actAt(Math.min(1, Math.max(0, -r.top / (r.height - root.clientHeight))));
    };
    const onScroll = () => {
      const act = progress();
      if (scene.current) scene.current.scrollTo(act);
      else paint({ act, layers: [[0, 0], [0, 0], [0, 0]] });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") scene.current?.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    // the stage is taller than the page it replaces, so a link to a section below lands again
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    const sized = new ResizeObserver(() => (scene.current?.resize(measure()), onScroll()));
    const inView = new IntersectionObserver(([e]) => scene.current?.run(e.isIntersecting));

    const p = pageWords[lang];
    const s = story[lang];
    const face = latex.style.fontFamily;
    const all = versions[lang];
    Promise.all([import("./scene"), document.fonts.load(`400 30px ${face}`), document.fonts.load(`700 30px ${face}`), document.fonts.ready])
      .then(async ([{ mount }]) => {
        if (gone) return;
        const made = await mount(el, {
          face,
          text: { name: person.name, contact: `${person.email}  ·  ${person.github}`, experience: p.experience, employer: s.employer, skills: p.skills, education: p.education, degree: s.degree },
          versions: all,
          dealt: [...all.slice(1), vtex[lang]].map((version) => ({ version, label: version.company!.name })),
          master: v.master,
          layout: measure(),
          onFrame: paint,
          onLost: onBroken,
        });
        if (gone) return made.destroy();
        scene.current = made;
        made.pick(shown.current);
        made.scrollTo(progress(), true);
        sized.observe(root);
        inView.observe(root);
        setReady(true);
      })
      .catch(() => gone || onBroken());

    return () => {
      gone = true;
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
      sized.disconnect();
      inView.disconnect();
      scene.current?.destroy();
      scene.current = undefined;
    };
  }, [lang, v.master, onBroken]);

  const act = "absolute inset-0 pointer-events-none opacity-0";
  return (
    <div ref={track} className="relative h-[380svh]">
      {/* where the footer's "Job tailoring" lands: the last act, dealt */}
      <span id="tailoring" className="absolute top-[262svh]" />
      <div ref={stage} className="sticky top-0 h-[100svh] overflow-hidden bg-[linear-gradient(to_bottom,var(--color-wash),var(--color-paper)_70%)]">
        <HeroField>
          <div className="h-[100svh]">
            <canvas ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-500 ${ready ? "" : "opacity-0"}`} />

            <div ref={(el) => void (words.current[0] = el)} className="absolute inset-0">
              <Hero
                stage={{
                  ready,
                  away,
                  page,
                  onShow: (i) => {
                    shown.current = i;
                    scene.current?.pick(i);
                  },
                }}
              />
            </div>

            <div ref={(el) => void (words.current[1] = el)} className={act}>
              <svg aria-hidden className="absolute inset-0 size-full max-lg:hidden">
                {t.layers.map(([name], i) => (
                  <path key={name} ref={(el) => void (lines.current[i] = el)} fill="none" stroke="currentColor" strokeWidth={1} className="text-ink/35" />
                ))}
              </svg>
              <Container className="flex h-full flex-col pt-24 sm:pt-28 lg:justify-center lg:pt-16">
                <section data-words aria-labelledby="apart-title" className="relative lg:max-w-[25rem]">
                  <h2 id="apart-title" className="font-heading text-[clamp(2rem,3.8vw,3.4rem)] leading-[1.05] tracking-[-0.02em]">
                    {t.title.map((l) => (
                      <span key={l} className="block whitespace-nowrap">
                        {l}{" "}
                      </span>
                    ))}
                  </h2>
                  <ul className="mt-6 grid gap-3 sm:gap-4 lg:mt-10 lg:gap-7">
                    {t.layers.map(([name, body], i) => (
                      <li key={name} ref={(el) => void (names.current[i] = el)} className="lg:w-[19rem]">
                        <p className="text-[15px] font-medium lg:text-[16px]">{name}</p>
                        <p className="mt-0.5 text-[14px] leading-snug text-ink/70 lg:mt-1 lg:text-[15px] lg:leading-relaxed">{body}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              </Container>
            </div>

            <div ref={(el) => void (words.current[2] = el)} className={act}>
              <Container className="pt-24 sm:pt-28">
                <section data-words aria-labelledby="versions-title" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-8">
                  <h2 id="versions-title" className="max-w-[21ch] font-heading text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em] lg:col-span-7">
                    {keepLast(v.title)}
                  </h2>
                  <p className="relative max-w-[46ch] text-[15px] leading-[1.55] text-ink/70 before:absolute before:-inset-x-10 before:-inset-y-8 before:-z-10 before:bg-[radial-gradient(closest-side,var(--color-pool)_55%,transparent)] sm:text-[17px] lg:col-span-4 lg:col-start-9 lg:self-end">{keepLast(v.lead)}</p>
                </section>
              </Container>
            </div>
          </div>
        </HeroField>
      </div>
    </div>
  );
}
