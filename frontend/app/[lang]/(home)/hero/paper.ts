// Lucas's page, laid out and drawn for the 3D stage (scene.ts): every version is a header that never changes and five
// slips (three bullets, skills, education) whose words, order and place do. All measures are in page pixels, 1000 wide.
import { job } from "../story";
import type { Version } from "./versions";

export const W = 1000;
export const H = 1260;
export const MARGIN = 84;
const BODY = 36;
const LINE = 50;
const BASE = 36; // from the top of a line to its baseline
const INK = "#161b22";
const SCALE = 2; // texture pixels per page pixel

export type PageText = { name: string; contact: string; experience: string; employer: string; skills: string; education: string; degree: string };
export type Chip = { text: string; x: number; y: number; w: number; h: number };
export type Slip = { id: string; key: string; y: number; h: number; draw: (c: CanvasRenderingContext2D) => void; chips: Chip[] };

// a slip is wider than its text, so lifted off the page it reads as a strip of paper
export const SLIP_X = MARGIN - 28;
export const SLIP_W = W - SLIP_X * 2;
const PAD = 10;

let ruler: CanvasRenderingContext2D | undefined;
const measure = (font: string, s: string) => {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  ruler.font = font;
  return ruler.measureText(s).width;
};

export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, scale = SCALE) {
  const el = document.createElement("canvas");
  el.width = Math.ceil(w * scale);
  el.height = Math.ceil(h * scale);
  const c = el.getContext("2d")!;
  c.scale(scale, scale);
  c.textBaseline = "alphabetic";
  draw(c);
  return el;
}

const heading = (c: CanvasRenderingContext2D, face: string, text: string, y: number) => {
  c.fillStyle = INK;
  c.font = `700 40px ${face}`;
  c.fillText(text, MARGIN, y);
  c.fillRect(MARGIN, y + 14, W - MARGIN * 2, 1.5);
};

// the parts of the page no version touches
export const drawHeader = (face: string, t: PageText) => (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  c.fillStyle = INK;
  c.textAlign = "center";
  c.font = `400 74px ${face}`;
  c.fillText(t.name, W / 2, 144);
  c.font = `400 29px ${face}`;
  c.fillText(t.contact, W / 2, 196);
  c.textAlign = "left";
  heading(c, face, t.experience, 292);
  c.font = `700 ${BODY}px ${face}`;
  c.fillText(t.employer, MARGIN, 362);
};

type Word = { text: string; x: number; line: number; key?: { text: string; x: number; w: number } };

// breaks text into lines; a key (one of the job's words) is never split across two
function wrap(font: string, text: string, keys: string[], width: number) {
  const glued = keys.reduce((s, k) => s.replaceAll(k, k.replaceAll(" ", "\u00a0")), text);
  const space = measure(font, " ");
  const words: Word[] = [];
  let x = 0;
  let line = 0;
  for (const text of glued.split(" ")) {
    const w = measure(font, text);
    if (x && x + w > width) {
      x = 0;
      line++;
    }
    const key = keys.map((k) => k.replaceAll(" ", "\u00a0")).find((k) => text.includes(k));
    words.push({ text, x, line, key: key ? { text: key, x: x + measure(font, text.slice(0, text.indexOf(key))), w: measure(font, key) } : undefined });
    x += w + space;
  }
  return { words, lines: line + 1 };
}

const CHIP_H = 46;
const chipAt = (key: NonNullable<Word["key"]>, left: number, baseline: number): Chip => ({ text: key.text, x: left + key.x - 5, y: baseline - 35, w: key.w + 10, h: CHIP_H });

export function layout(v: Version, face: string, t: PageText, marked: boolean): Slip[] {
  const font = `400 ${BODY}px ${face}`;
  const indent = 36;
  let y = 384;
  const slips: Slip[] = v.bullets.map((b) => {
    const { words, lines } = wrap(font, b.text, v.keys, W - MARGIN * 2 - indent);
    const top = y;
    const h = lines * LINE + PAD * 2;
    y += h;
    const base = (line: number) => top + PAD + BASE + line * LINE;
    return {
      id: b.id,
      key: b.text,
      y: top,
      h,
      chips: marked ? words.flatMap((w) => (w.key ? [chipAt(w.key, MARGIN + indent, base(w.line))] : [])) : [],
      draw: (c) => {
        c.fillStyle = INK;
        c.beginPath();
        c.arc(MARGIN + 10, PAD + 24, 4.5, 0, Math.PI * 2);
        c.fill();
        c.font = font;
        for (const w of words) c.fillText(w.text, MARGIN + indent + w.x, PAD + BASE + w.line * LINE);
      },
    };
  });

  const block = (id: string, title: string, body: string, keys: string[]): Slip => {
    y += 30;
    const top = y;
    const { words, lines } = wrap(font, body, keys, W - MARGIN * 2);
    const h = 82 + lines * LINE;
    y += h - 6;
    return {
      id,
      key: title + body,
      y: top,
      h,
      chips: words.flatMap((w) => (w.key ? [chipAt(w.key, MARGIN, top + 112 + w.line * LINE)] : [])),
      draw: (c) => {
        heading(c, face, title, 44);
        c.font = font;
        for (const w of words) c.fillText(w.text, MARGIN + w.x, 112 + w.line * LINE);
      },
    };
  };
  // the job's own skills first
  const wanted = marked ? v.keys.filter((k) => job.keywords.includes(k)) : [];
  const skills = [...wanted, ...job.keywords.filter((k) => !wanted.includes(k))].join(", ");
  slips.push(block("skills", t.skills, skills, wanted), block("education", t.education, t.degree, []));
  return slips;
}

export const drawSlip = (s: Slip) =>
  canvas(SLIP_W, s.h, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, SLIP_W, s.h);
    c.translate(-SLIP_X, 0);
    s.draw(c);
  });

export const drawChip = (chip: Chip, face: string) =>
  canvas(chip.w, chip.h, (c) => {
    c.fillStyle = "#fff";
    c.font = `400 ${BODY}px ${face}`;
    c.fillText(chip.text, 5, 35);
  }, 3);
