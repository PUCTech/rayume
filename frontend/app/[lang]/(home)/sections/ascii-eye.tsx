"use client";

import { useEffect, useState } from "react";

const COLS = 60;
const ROWS = 22;
const WIDE = (COLS * 0.6) / ROWS;
const hash = (a: number, b: number, c: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export type Mood = "reading" | "lost" | "rejects" | "passes";
const tones: Record<Mood, string> = { reading: "text-accent-text", lost: "text-warning-text", rejects: "text-error-text", passes: "text-success-text" };

function draw(mood: Mood, gx: number, gy: number, n: number) {
  const open = mood === "rejects" ? 0.8 : mood === "lost" ? 0.84 : 0.95;
  let shell = "";
  let iris = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = ((c + 0.5) / COLS) * 2 - 1;
      const y = ((r + 0.5) / ROWS) * 2 - 1;
      const arc = 1 - x * x;
      const up = -0.92 * open * arc;
      const low = 0.78 * open * Math.pow(arc, 1.15);
      const edge = Math.min(y - up, low - y);
      const dx = (x - gx) * WIDE;
      const dy = y - gy;
      const d = Math.hypot(dx, dy);
      let a = " ";
      let b = " ";
      if (edge < 0) {
        if (y < up && y > up - 0.16 && (c + r) % 3 === 0 && Math.abs(x) < 0.9) a = "'";
      } else if (edge < 0.13) a = y < 0 ? "#" : "=";
      else if (d < 0.6) {
        if (mood === "rejects" && d < 0.5) b = Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.13 ? "X" : " ";
        else if (Math.hypot(dx + 0.12, dy + 0.14) < 0.09) b = " ";
        else if (d < 0.25) b = "@";
        else if (d > 0.52) b = "#";
        else b = mood === "lost" && hash(r, c, n >> 1) < 0.3 ? "?" : "*+=%"[Math.floor(hash(Math.round(Math.atan2(dy, dx) * 5), Math.round(d * 8), n >> 3) * 4)];
      } else if (hash(r, c, mood === "lost" ? n >> 2 : 1) < 0.26) a = mood === "lost" && hash(c, r, n >> 2) < 0.2 ? "?" : ".";
      shell += a;
      iris += b;
    }
    shell += "\n";
    iris += "\n";
  }
  return [shell, iris];
}

export function AsciiEye({ mood, line, moving }: { mood: Mood; line: number; moving: boolean }) {
  const [frame, setFrame] = useState({ n: 0, at: 0.5 });
  useEffect(() => {
    if (!moving) return;
    const start = performance.now();
    const id = window.setInterval(() => setFrame((f) => ({ n: f.n + 1, at: Math.min(1, (performance.now() - start) / 360) })), 60);
    return () => window.clearInterval(id);
  }, [line, moving]);
  const ended = mood === "rejects" || mood === "passes";
  const shake = mood === "lost" ? (hash(frame.n, 1, 1) - 0.5) * 0.14 : 0;
  const [shell, iris] = draw(mood, ended ? 0 : (frame.at * 2 - 1) * 0.36 + shake, ended ? 0 : line * 0.3 - 0.16, frame.n);
  return (
    <div className="w-full max-w-[23rem] [container-type:inline-size]">
      <div className="relative whitespace-pre font-mono text-[2.77cqw] leading-none">
        <pre className="font-mono text-ink/75">{shell}</pre>
        <pre className={`absolute inset-0 font-mono transition-colors duration-200 ${tones[mood]}`}>{iris}</pre>
      </div>
    </div>
  );
}
