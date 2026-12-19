"use client";

import { useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { useStill } from "@/components/site";

// One ultramarine silk ribbon, the landing's single piece of background art (the way Stripe and Raycast each have
// one bold brand shape behind the hero, and nothing tiled across the page). A small WebGL shader: a few folded
// bands of the accent sweep diagonally and run off the edge, with fine grain inside them only. It moves slowly,
// stops off screen, and draws one still frame for reduced motion or when WebGL is missing (then it's just paper).

const vert = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const frag = `
precision highp float;
uniform vec2 res;
uniform float t;
uniform vec3 deep;
uniform vec3 mid;
uniform vec3 pale;
uniform float angle;
uniform vec2 shift;

float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }

// one folded band: where it is (alpha) and how lit its fold is (light)
vec2 band(vec2 p, float off, float w, float speed, float freq){
  float d = p.y - off
    + 0.22 * sin(p.x * 1.1 + t * speed)
    + 0.07 * sin(p.x * 2.9 - t * speed * 1.7);
  float a = smoothstep(w, w * 0.72, abs(d));
  float fold = 0.5 + 0.5 * sin(d * freq + 1.6 * sin(p.x * 2.2 + t * speed * 1.3));
  return vec2(a, fold);
}

void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / res.y;
  p -= shift;
  float c = cos(angle), s = sin(angle);
  p = mat2(c, -s, s, c) * p;

  vec2 b1 = band(p, 0.10, 0.30, 0.16, 15.0);
  vec2 b2 = band(p + vec2(0.4, 0.0), -0.20, 0.16, 0.12, 22.0);
  vec2 b3 = band(p - vec2(0.3, 0.0), 0.36, 0.10, 0.20, 30.0);

  vec3 col = vec3(0.0);
  float a = 0.0;
  // back to front: the pale thin band, the deep wide one, the mid one over it
  vec3 c3 = mix(pale, mid, b3.y * 0.6);
  col = mix(col, c3, b3.x); a = max(a, b3.x * 0.85);
  vec3 c1 = mix(deep, mix(mid, pale, 0.55), pow(b1.y, 2.0));
  col = mix(col, c1, b1.x); a = max(a, b1.x);
  vec3 c2 = mix(mid, pale, b2.y);
  col = mix(col, c2, b2.x * 0.9); a = max(a, b2.x * 0.9);

  // grain inside the ribbon only
  float g = hash(gl_FragCoord.xy + fract(t) * 13.0) - 0.5;
  col += g * 0.07 * a;
  a *= 0.92 + 0.08 * hash(gl_FragCoord.xy * 0.73);

  gl_FragColor = vec4(col * a, a);
}`;

// reads a token's colour from CSS as 0..1 RGB: painted on a 1px canvas, so oklab mixes resolve too
function rgb(el: Element, token: string): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  el.parentElement?.appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return [0.26, 0.22, 0.96];
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

// `pale` is the light of the folds: the soft sky tint on paper, a brighter accent on ink (sky reads grey there)
export function Ribbon({ angle = -0.5, x = 0.25, y = 0.05, pale = "--color-sky", className = "" }: { angle?: number; x?: number; y?: number; pale?: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useStill();
  const seen = useInView(canvas, { margin: "100px" });

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!el || !gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform3fv(u("deep"), rgb(el, "--color-accent-deep"));
    gl.uniform3fv(u("mid"), rgb(el, "--color-accent"));
    gl.uniform3fv(u("pale"), rgb(el, pale));
    gl.uniform1f(u("angle"), angle);
    gl.uniform2f(u("shift"), x, y);

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(u("res"), el.width, el.height);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let raf = 0;
    const start = performance.now() - 40_000; // start mid-flow, not at the shader's symmetric first frame
    const draw = () => {
      gl.uniform1f(u("t"), (performance.now() - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && seen) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [still, seen, angle, x, y, pale]);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none block size-full ${className}`} />;
}
