"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown, Download } from "lucide-react";
import dynamic from "next/dynamic";
import { Pdf, type Page } from "./pdf";
import { ApiError } from "@/lib/auth";
import { Reveal, ThemeMenu } from "./theme-menu";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    failed: (status: number) => `Render failed (${status}).`,
    busy: "Too many renders at once. Try again in a second.",
    bad: "The LaTeX didn't compile.",
    offline: "Couldn't reach the renderer.",
    view: "View",
    preview: "Preview",
    code: "Code",
    pdfTitle: (name: string) => `${name} resume PDF`,
    previewTitle: (name: string) => `${name} resume PDF preview`,
    source: (name: string) => `${name} LaTeX source`,
    line: "Line",
    sections: "Sections",
    downloadLabel: "Download the LaTeX",
    downloadTitle: "Download .tex",
    reset: "Reset",
    autoTitle: "Render after a pause in the typing",
    auto: "Auto",
    soon: "Rendering edits is coming soon.",
    renderTitle: "Render (⌘↵)",
    rendering: "Rendering…",
    render: "Render",
  },
  "pt-BR": {
    failed: (status: number) => `A renderização falhou (${status}).`,
    busy: "Muitas renderizações ao mesmo tempo. Tente de novo em um segundo.",
    bad: "O LaTeX não compilou.",
    offline: "Não conseguimos falar com o renderizador.",
    view: "Visualização",
    preview: "Prévia",
    code: "Código",
    pdfTitle: (name: string) => `PDF do currículo ${name}`,
    previewTitle: (name: string) => `Prévia do PDF do currículo ${name}`,
    source: (name: string) => `Código LaTeX de ${name}`,
    line: "Linha",
    sections: "Seções",
    downloadLabel: "Baixar o LaTeX",
    downloadTitle: "Baixar .tex",
    reset: "Desfazer",
    autoTitle: "Renderizar depois de uma pausa na digitação",
    auto: "Auto",
    soon: "Renderizar edições chega em breve.",
    renderTitle: "Renderizar (⌘↵)",
    rendering: "Renderizando…",
    render: "Renderizar",
  },
});

// CodeMirror is the heaviest part of the viewer and only the Code tab shows it: loaded when that tab opens
const Code = dynamic(() => import("./code").then((m) => m.Code), { ssr: false, loading: () => <div className="h-full bg-surface" /> });

// rendering edits needs a TeX engine: the dev server's, or the one a page passes in (compile: the resume editor's
// live preview, through the API); the public gallery has none in production
const devRender = process.env.NODE_ENV === "development";

// popular light code themes, from each theme's published palette, set as CSS variables on the editor;
// the first is the default. shortcut: light only for now, add dark ones once the site has dark mode
const themes = {
  "GitHub Light": { bg: "#ffffff", text: "#24292f", command: "#cf222e", brace: "#8250df", comment: "#6e7781", selection: "#0969da33" },
  "One Light": { bg: "#fafafa", text: "#383a42", command: "#a626a4", brace: "#4078f2", comment: "#a0a1a7", selection: "#e5e5e6" },
  "Solarized Light": { bg: "#fdf6e3", text: "#657b83", command: "#268bd2", brace: "#d33682", comment: "#93a1a1", selection: "#eee8d5" },
  "Catppuccin Latte": { bg: "#eff1f5", text: "#4c4f69", command: "#8839ef", brace: "#1e66f5", comment: "#7c7f93", selection: "#acb0be66" },
  "Gruvbox Light": { bg: "#fbf1c7", text: "#3c3836", command: "#9d0006", brace: "#8f3f71", comment: "#928374", selection: "#ebdbb2" },
};
type Theme = keyof typeof themes;
const vars = (t: Theme) => Object.fromEntries(Object.entries(themes[t]).map(([k, v]) => [`--c-${k}`, v])) as CSSProperties;

// Tectonic's "error: file.tex:LINE: what" lines; the line is where Code jumps when one is clicked
const located = /^error: .+?\.tex:(\d+): (.*)$/;
// headings in the outline: \section and the templates' own \...section commands
const heading = /\\[A-Za-z]*section\*?\{([^}]*)\}/;

// overlay is drawn over the PDF view's pages (see Pdf), not over the preview under the code; src, when it
// changes, replaces the PDF shown (a render made outside the viewer); compile, when given, typesets Code's LaTeX
// into a PDF's blob URL instead of the dev server's /api/render (a LaTeX error is an ApiError 422 with its lines)
export function Viewer({
  file,
  name,
  tex,
  overlay,
  src,
  compile,
  rendered = true,
  plain = false,
  poster,
  developing,
}: {
  file: string;
  name: string;
  tex: string;
  overlay?: (page: Page) => ReactNode;
  src?: string;
  compile?: (tex: string) => Promise<string>;
  // false: there's no compiled PDF for this template (an imported one); show only the source
  rendered?: boolean;
  // the page alone, without PDF / Code (the resume editor outside its advanced mode)
  plain?: boolean;
  // a picture of the first page, shown while the PDF loads
  poster?: string;
  // set by the gallery: true while your own resume is typeset, which then wipes in over the page shown
  developing?: boolean;
}) {
  const canRender = devRender || !!compile;
  const t = text[useLang()];
  const [picked, setMode] = useState<"pdf" | "code">(rendered ? "pdf" : "code");
  const mode = plain ? "pdf" : picked;
  const [code, setCode] = useState(tex);
  // a new tex from outside (the resume editor's latest changes) replaces the code, unless you've edited it
  const [shownTex, setShownTex] = useState(tex);
  if (tex !== shownTex) {
    setShownTex(tex);
    if (code === shownTex) setCode(tex);
  }
  const [pdf, setPdf] = useState(src ?? `/resumes/${file}.pdf`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<Theme>("GitHub Light");
  // code mode only: split the editor with the PDF underneath
  const [preview, setPreview] = useState(false);
  // the line Code jumps to: an error's, or a heading's from the outline
  const [jump, setJump] = useState<{ line: number }>();
  // Overleaf's auto compile: a pause in the typing renders
  const [auto, setAuto] = useState(false);
  const outline = code.split("\n").flatMap((l, i) => (l.match(heading) ? [{ line: i + 1, title: l.match(heading)![1] }] : []));
  // a new src from outside swaps its PDF in, as Render does (set while rendering, React's pattern for props)
  const [shownSrc, setShownSrc] = useState(src);
  if (src !== shownSrc) {
    setShownSrc(src);
    if (src) setPdf(src);
  }

  // free each rendered PDF once a newer one replaces it or the viewer closes, a moment later: pdf.js may only
  // be starting to load it when typing has already typeset the next one
  useEffect(() => () => void (pdf.startsWith("blob:") && setTimeout(() => URL.revokeObjectURL(pdf), 2000)), [pdf]);

  useEffect(() => {
    if (!auto || !canRender || mode !== "code" || code === tex) return;
    const id = window.setTimeout(render, 1200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts with each keystroke
  }, [code, auto]);

  async function render() {
    setBusy(true);
    setError("");
    try {
      if (compile) {
        setPdf(await compile(code));
      } else {
        const res = await fetch("/api/render", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ file, tex: code }),
        });
        if (!res.ok) return setError((await res.text()) || t.failed(res.status));
        setPdf(URL.createObjectURL(await res.blob()));
      }
      // with the preview open the new PDF shows under the code, so stay there
      if (!preview) setMode("pdf");
    } catch (e) {
      const lines = e instanceof ApiError && Array.isArray(e.body?.lines) ? (e.body.lines as string[]) : [];
      setError(lines.length ? lines.join("\n") : e instanceof ApiError && e.status === 429 ? t.busy : e instanceof ApiError && e.status === 422 ? t.bad : t.offline);
    } finally {
      setBusy(false);
    }
  }

  // equal-width tabs, so one thumb can slide between them instead of two backgrounds crossfading
  const tab = (m: typeof mode, label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => setMode(m)}
      className={`relative w-14 rounded-full py-1.5 text-sm pointer-coarse:py-2.5 sm:w-16 font-medium transition-colors duration-300 ${mode === m ? "text-on-ink" : "text-ink/70 hover:text-ink"}`}
    >
      {label}
    </button>
  );

  // min-w-0: a page zoomed wider than the viewer scrolls inside it instead of pushing the side panel out
  return (
    <div className="relative flex min-h-[60vh] min-w-0 flex-1 sm:min-h-[75vh] flex-col bg-shallows lg:min-h-0">
      {/* anchored right with the extras on the left, so PDF/Code never move out from under the cursor */}
      <div role="group" hidden={plain} aria-label={t.view} className="glass absolute right-3 top-3 z-10 sm:right-4 sm:top-4 flex items-center rounded-full p-1 [&[hidden]]:hidden">
        <ThemeMenu themes={themes} value={theme} onChange={setTheme} hidden={mode !== "code"} />
        <Reveal show={mode === "code"}>
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => setPreview((p) => !p)}
            className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm pointer-coarse:py-2.5 sm:px-3.5 font-medium text-ink/70 transition hover:bg-ink/5 hover:text-ink aria-pressed:bg-ink/10 aria-pressed:text-ink"
          >
            {t.preview}
          </button>
        </Reveal>
        {rendered ? (
          <div className="relative grid grid-cols-2">
            <span
              aria-hidden
              className={`absolute inset-y-0 left-0 w-1/2 rounded-full bg-ink transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mode === "code" ? "translate-x-full" : ""}`}
            />
            {tab("pdf", "PDF")}
            {tab("code", t.code)}
          </div>
        ) : (
          <span className="px-3.5 py-1.5 text-sm font-medium text-ink/70">{t.code}</span>
        )}
      </div>

      {mode === "pdf" ? (
        <Pdf src={pdf} title={t.pdfTitle(name)} overlay={overlay} poster={poster} developing={developing} />
      ) : (
        <>
          {/* Preview splits the space: rows 1fr 0fr to 1fr 1fr opens the PDF under the code */}
          <div
            className={`grid min-h-0 flex-1 transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${preview ? "grid-rows-[1fr_1fr]" : "grid-rows-[1fr_0fr]"}`}
          >
            <div style={vars(theme)} className="relative min-h-0 bg-(--c-bg) transition-colors duration-300">
              <Code id="tpl-code" label={t.source(name)} value={code} onChange={setCode} onRun={() => canRender && !busy && render()} jump={jump} />
            </div>
            <div className={`flex min-h-0 flex-col overflow-hidden bg-surface ${preview ? "border-t border-ink/10" : ""}`}>
              {preview && <Pdf src={pdf} title={t.previewTitle(name)} />}
            </div>
          </div>
          {error && (
            <div role="alert" className="max-h-40 overflow-auto border-t border-accent/30 bg-accent/10 px-6 py-3 font-mono text-xs text-accent-text">
              {error.split("\n").map((l, i) => {
                const m = l.match(located);
                return m ? (
                  <button key={i} type="button" onClick={() => setJump({ line: +m[1] })} className="block text-left hover:underline">
                    <span className="font-semibold">{t.line} {m[1]}</span> · {m[2]}
                  </button>
                ) : (
                  <p key={i} className="whitespace-pre-wrap">{l}</p>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-ink/10 bg-paper px-4 py-3 text-sm">
            <div className="mr-auto flex items-center gap-1">
              {outline.length > 0 && (
                <Menu.Root>
                  <Menu.Trigger className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-ink/70 transition hover:bg-ink/5 hover:text-ink data-popup-open:bg-ink/5">
                    {t.sections}
                    <ChevronDown aria-hidden className="size-3.5 text-ink/40" />
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Positioner side="top" sideOffset={6} align="start" className="z-[70] outline-none">
                      <Menu.Popup className="max-h-72 min-w-48 origin-(--transform-origin) overflow-y-auto rounded-xl bg-surface p-1 shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
                        {outline.map((h) => (
                          <Menu.Item key={h.line} onClick={() => setJump({ line: h.line })} className="flex cursor-default items-center justify-between gap-6 rounded-lg px-2.5 py-1.5 text-[13px] outline-none select-none data-highlighted:bg-ink/5">
                            {h.title}
                            <span className="font-mono text-[11px] text-ink/40">{h.line}</span>
                          </Menu.Item>
                        ))}
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.Root>
              )}
              <a
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(code)}`}
                download={`${file}.tex`}
                aria-label={t.downloadLabel}
                title={t.downloadTitle}
                className="grid size-8 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink"
              >
                <Download aria-hidden className="size-4" />
              </a>
              {code !== tex && (
                <button type="button" onClick={() => setCode(tex)} className="px-2 text-ink/65 hover:text-ink">
                  {t.reset}
                </button>
              )}
            </div>
            {canRender && (
              <label className="flex items-center gap-1.5 text-ink/65" title={t.autoTitle}>
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-accent-deep" />
                {t.auto}
              </label>
            )}
            {!canRender && <span className="text-right text-ink/65">{t.soon}</span>}
            <button
              type="button"
              onClick={render}
              disabled={!canRender || busy}
              title={t.renderTitle}
              className="rounded-full bg-accent-deep px-5 py-2 font-medium text-white transition hover:bg-accent-text disabled:opacity-50"
            >
              {busy ? t.rendering : t.render}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
