// ---- paper: a PDF's pages drawn by pdf.js, their words selectable, and the changed ones marked --------------------
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build";
let pdfjs = null;
async function openPdf(b64) {
  pdfjs ??= await import(`${PDFJS}/pdf.min.mjs`);
  pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS}/pdf.worker.min.mjs`;
  const doc = await pdfjs.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), isEvalSupported: false }).promise;
  const { width, height } = (await doc.getPage(1)).getViewport({ scale: 1 });
  return { doc, pages: doc.numPages, ratio: height / width };
}

// one page at a width in CSS pixels: a new sheet, or the same one redrawn sharp in place, so nothing blinks
async function drawPage({ doc, pages }, n, width, { words = true, into = null, lands = false } = {}) {
  const page = await doc.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const scale = width / base.width;
  const viewport = page.getViewport({ scale: scale * Math.min(window.devicePixelRatio || 1, 3) });
  const canvas = el("canvas", { width: Math.floor(viewport.width), height: Math.floor(viewport.height), role: "img", "aria-label": t.page(n, pages) });
  await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
  let layer = null;
  if (words) {
    layer = el("div.textLayer");
    await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: layer, viewport: page.getViewport({ scale }) }).render().catch(() => {});
  }
  const sheet = into ?? el(lands ? "div.sheet.lands" : "div.sheet");
  sheet.style.cssText = `width:${width}px;aspect-ratio:${base.width}/${base.height};--total-scale-factor:${scale};--scale-round-x:1px;--scale-round-y:1px;${lands ? `animation-delay:${(n - 1) * 80}ms` : ""}`;
  sheet.querySelector("canvas")?.remove();
  sheet.querySelector(".textLayer")?.remove();
  sheet.prepend(canvas);
  if (layer) sheet.append(layer);
  return sheet;
}

// the page while it's being typeset
const LINES = [["h", 46], ["", 62], ["t", 24], ["", 96], ["", 90], ["", 71], ["t", 30], ["", 93], ["", 84], ["", 97], ["", 58], ["t", 27], ["", 88], ["", 95], ["", 64], ["t", 21], ["", 91], ["", 77]];
function settingPage(width, ratio = 11 / 8.5) {
  return el("div.sheet.setting", { style: `width:${width}px;aspect-ratio:1/${ratio}`, role: "img", "aria-label": t.trying }, LINES.map(([kind, w], n) => el(kind ? `i.${kind}` : "i", { style: `width:${w}%;--n:${n}` })));
}

// ---- which words changed, and where they are on the paper ----
const bare = (text) => text.replace(/<\/?[biu]>/g, ""); // bold, italic and underline, the only tags a line can hold
const plain = (word) => bare(word).normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const wordsOf = (text) => bare(text ?? "").split(/\s+/).filter(Boolean);
// the longest run of words both have, as GitHub's diff finds it: [kind, words], kind "same" | "gone" | "new"
function wordDiff(before, after) {
  const a = wordsOf(before), b = wordsOf(after), ka = a.map((w) => plain(w) || w), kb = b.map((w) => plain(w) || w);
  const len = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = ka[i] === kb[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const out = [];
  const add = (kind, word) => { if (out.at(-1)?.[0] === kind) out.at(-1)[1].push(word); else out.push([kind, [word]]); };
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && ka[i] === kb[j]) { add("same", b[j]); i++; j++; }
    else if (i < a.length && (j === b.length || len[i + 1][j] >= len[i][j + 1])) add("gone", a[i++]);
    else add("new", b[j++]);
  }
  return out;
}

// pdf.js lays its words out in a stand-in font, so their edges are a little off: each end of a stroke moves to the nearest
// gap between the words actually drawn
const read = (canvas) => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
function snap({ data, width: W, height: H }, b) {
  const top = Math.max(0, Math.round(b.y * H)), high = Math.max(1, Math.min(H - top, Math.round(b.h * H))), reach = Math.round(high * .7), gap = Math.max(2, Math.round(high * .11));
  const inked = (x) => { for (let y = 0; y < high; y++) { const p = ((top + y) * W + x) * 4; if (data[p] + data[p + 1] + data[p + 2] < 600) return true; } return false; };
  const edge = (at, left) => {
    let best = null;
    for (let x = Math.max(0, at - reach), from = null; x <= Math.min(W - 1, at + reach); x++) {
      const blank = !inked(x);
      if (blank && from == null) from = x;
      if ((!blank || x === Math.min(W - 1, at + reach)) && from != null) {
        const to = blank ? x : x - 1, off = at < from ? from - at : at > to ? at - to : 0;
        if (to - from + 1 >= gap && (!best || off < best.off)) best = { off, x: left ? to + 1 : from };
        from = null;
      }
    }
    return best?.x ?? at;
  };
  const x = edge(Math.round(b.x * W), true), right = edge(Math.round((b.x + b.w) * W), false), pad = high * .12;
  return right > x ? { ...b, x: (x - pad) / W, w: (right - x + pad * 2) / W } : b;
}

// marks the new words of each change on the sheets. The page's letters are read as one long run without spaces, accents or
// hyphens, so a word the typesetting broke in two is still found
function mark(sheets, changes) {
  for (const old of sheets.flatMap((s) => [...s.querySelectorAll(".marks")])) old.remove();
  let run = "";
  const at = [];
  for (const sheet of sheets) for (const span of sheet.querySelectorAll(".textLayer span")) {
    const node = span.firstChild;
    if (!node || node.nodeType !== 3) continue;
    for (let i = 0; i < node.data.length; i++) for (const c of plain(node.data[i])) { run += c; at.push([node, i, sheet]); }
  }
  let from = 0;
  const found = new Set(), drawn = new Map();
  changes.forEach((change, index) => {
    if (!change.after || change.where === "skills") return;
    const diff = wordDiff(change.before, change.after).filter(([kind]) => kind !== "gone");
    const line = diff.flatMap(([, words]) => words).map(plain).join("");
    if (line.length < 3) return;
    let start = run.indexOf(line, from);
    if (start < 0) start = run.indexOf(line);
    if (start < 0) return;
    if (change.entry != null) from = start;
    const boxes = new Map(sheets.map((s) => [s, []]));
    let k = start;
    for (const [kind, words] of diff) for (const word of words) {
      const size = plain(word).length;
      if (kind === "new" && size) {
        const first = at[k], last = at[k + size - 1];
        const range = document.createRange();
        range.setStart(first[0], first[1]);
        range.setEnd(last[0], last[1] + 1);
        const box = first[2].getBoundingClientRect();
        for (const r of range.getClientRects()) if (r.width > .5) boxes.get(first[2]).push({ x: (r.left - box.left) / box.width, y: (r.top - box.top) / box.height, w: r.width / box.width, h: r.height / box.height });
      }
      k += size;
    }
    let turn = 0;
    for (const [sheet, list] of boxes) {
      // neighbours on a line are one stroke of the marker
      const strokes = [];
      for (const b of list) {
        const last = strokes.at(-1);
        if (last && Math.abs(last.y - b.y) < b.h * .5 && b.x - (last.x + last.w) < .02 && b.x >= last.x) last.w = b.x + b.w - last.x;
        else strokes.push({ ...b });
      }
      if (!strokes.length) continue;
      found.add(index);
      const canvas = sheet.querySelector("canvas");
      if (!drawn.has(canvas)) drawn.set(canvas, read(canvas));
      canvas.after(el("div.marks", { "data-change": index }, strokes.map((b) => snap(drawn.get(canvas), b)).map((s) => el("i", { style: `left:${(s.x * 100).toFixed(3)}%;top:${(s.y * 100 - .12).toFixed(3)}%;width:${(s.w * 100).toFixed(3)}%;height:${(s.h * 100 + .24).toFixed(3)}%;--n:${turn++}` }))));
    }
  });
  return found;
}
const pdfName = (title) => `${title.replace(/[^\p{L}\p{N}\- ]+/gu, "").replace(/\s+/g, " ").trim() || "resume"}.pdf`;
// the app saves the file; where it can't, the signed link does
const download = async (card, b64) => { if (!(b64 && (await host.save(pdfName(card.title), "application/pdf", { blob: b64 })))) host.open(card.url); };
