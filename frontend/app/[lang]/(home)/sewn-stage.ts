import { Color, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from "three";
import { LIGHT, SCENE, SHADE, animate, drop, mix, rays, rgb, sew, type Who } from "../plush";

// Draws every sewn view on the landing (sewn.tsx) with one WebGL context: each view is rendered in a corner of a hidden
// canvas and copied to its own, so ten of them cost one context, and those off screen cost nothing.

export type View = { visible: boolean; resize(): void; paint(colors: { hills: string; sky: string; dark: boolean }): void; destroy(): void };
type Drawn = View & { canvas: HTMLCanvasElement; scene: Scene; camera: OrthographicCamera; every: number; tick(clock: number, dt: number): void };

let renderer: WebGLRenderer | undefined;
const views = new Set<Drawn>();
let [frame, last, count, clock] = [0, 0, 0, 2];
const pointer = { x: 0, y: 0, on: false };
const move = (e: PointerEvent) => e.pointerType === "mouse" && Object.assign(pointer, { x: e.clientX, y: e.clientY, on: true });

// at most 1.5 CSS pixels a cell, and always whole device pixels
const cellSize = () => Math.max(1, Math.floor(devicePixelRatio * 1.5)) / devicePixelRatio;

function draw(v: Drawn) {
  const { width: w, height: h } = v.canvas;
  if (!renderer || !w || !h) return;
  const gl = renderer.domElement;
  if (gl.width < w || gl.height < h) renderer.setSize(Math.max(gl.width, w), Math.max(gl.height, h), false);
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  renderer.render(v.scene, v.camera);
  const to = v.canvas.getContext("2d")!;
  to.clearRect(0, 0, w, h);
  to.drawImage(gl, 0, gl.height - h, w, h, 0, 0, w, h);
}

function loop(now: number) {
  frame = requestAnimationFrame(loop);
  const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
  last = now;
  clock += dt;
  count++;
  for (const v of views)
    if (v.visible && count % v.every === 0) {
      v.tick(clock, dt * v.every);
      draw(v);
    }
}

function add(canvas: HTMLCanvasElement, still: boolean, view: Pick<Drawn, "scene" | "every" | "tick"> & { sized(w: number, h: number, cell: number): void; paint: View["paint"] }): View {
  if (!renderer) {
    renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
    renderer.setPixelRatio(1);
    renderer.setSize(1, 1, false);
    renderer.setScissorTest(true);
    renderer.setClearColor(0, 0);
    addEventListener("pointermove", move, { passive: true });
  }
  const camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 2000);
  camera.position.z = 1000;
  const now = () => {
    v.tick(clock, 0);
    draw(v);
  };
  const v: Drawn = {
    ...view,
    canvas,
    camera,
    visible: false,
    resize() {
      const cell = cellSize();
      const { clientWidth, clientHeight } = canvas.parentElement!;
      const [cols, rows] = [Math.ceil(clientWidth / cell), Math.ceil(clientHeight / cell)];
      if (!cols || !rows) return;
      [canvas.width, canvas.height] = [cols, rows];
      Object.assign(canvas.style, { width: `${cols * cell}px`, height: `${rows * cell}px` });
      Object.assign(camera, { right: cols * cell, top: rows * cell });
      camera.updateProjectionMatrix();
      view.sized(cols * cell, rows * cell, cell);
      now();
    },
    paint(c) {
      view.paint(c);
      if (still) now();
    },
    destroy() {
      views.delete(v);
      drop(view.scene);
      if (views.size) return;
      cancelAnimationFrame(frame);
      frame = 0;
      removeEventListener("pointermove", move);
      renderer?.dispose();
      renderer = undefined;
    },
  };
  views.add(v);
  if (!still && !frame) frame = requestAnimationFrame(loop);
  return v;
}

// a ray on its own, on nothing: it follows the pointer and somersaults when touched
export function mountRay(canvas: HTMLCanvasElement, who: Who, still: boolean) {
  const scene = new Scene();
  const ray = sew(rays[who]);
  const beat = Object.keys(rays).indexOf(who);
  scene.add(ray.root);
  let [size, w, h, near] = [1, 1, 1, false];
  return add(canvas, still, {
    scene,
    every: 1,
    sized(width, height) {
      [w, h, size] = [width, height, width / 2.95];
      ray.root.scale.setScalar(size);
    },
    paint() {},
    tick(t, dt) {
      const r = canvas.getBoundingClientRect();
      const [x, y] = [w / 2, h * 0.6 + Math.sin(t * (1 + ray.flap * 0.14) + beat) * ray.bob * 0.05 * size];
      ray.root.position.set(x, y, 0);
      const to: [number, number] = pointer.on && !still ? [pointer.x - r.left - x, r.bottom - pointer.y - y] : [Math.sin(t * 0.6 + beat) * 60, Math.cos(t * 0.45 + beat) * 40];
      const touched = pointer.on && Math.hypot(...to) < size * 0.8;
      if (touched && !near && !still && ray.roll < 0.05) ray.roll = 1;
      near = touched;
      animate(ray, t, dt, { to, beat, still, picked: 1 });
    },
  });
}

// a box's own place: hills in one colour under a sky in another
export function mountPlace(canvas: HTMLCanvasElement, sun: [number, number], words: boolean, still: boolean) {
  const three = () => ({ value: [new Color(), new Color(), new Color()] });
  const u = {
    size: { value: new Vector2(1, 1) }, lean: { value: new Vector2() }, cell: { value: 1 }, crest: { value: 0 }, time: { value: 0 }, dark: { value: 0 }, light: { value: LIGHT }, sun: { value: new Vector2(...sun) },
    sky: three(), back: three(), mid: three(), cloud: three(), orb: three(), near: three(),
  };
  const goal: Partial<Record<"sky" | "back" | "mid" | "cloud" | "orb", Color[]>> = {};
  let first = true;
  const settle = (t: number) => {
    for (const [k, to] of Object.entries(goal)) to.forEach((c, i) => u[k as keyof typeof goal].value[i].lerp(c, t));
  };
  const scene = new Scene();
  const sheet = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      uniforms: u,
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: /* glsl */ `
        ${SHADE}${SCENE}
        uniform vec2 sun;
        void main() {
          vec2 p = gl_FragCoord.xy * cell, z = size;
          vec3 col = dots(sky, 1. - (p.y / z.y - .3) / .7, 14.);
          vec2 o = sun * z + lean * 6.;
          float r = clamp(z.x * .045, 16., 34.), d;
          float halo = smoothstep(r * 4., r * .8, length(p - o));
          col = mix(col, orb[1], floor(halo * halo * 9. + bayer(gl_FragCoord.xy)) / 9. * .4);
          float s = ball(p, o, vec2(r), d);
          if (s >= 0.) col = dots(orb, s, 8.);
          float k = clamp(z.x / 900., .5, .9);
          ${words ? "" : "cotton(col, p, vec2(.06 * z.x + sin(time * .09) * 14., .8 * z.y) + lean * 12., k);"}
          ${words ? "if (z.x > 600.) " : ""}cotton(col, p, vec2(.97 * z.x + sin(time * .07 + 2.) * 14., .66 * z.y) + lean * 16., k * .85);
          hill(col, back, p, vec2(.02, .12) * z + lean * 5., vec2(.42 * z.x, .42 * z.y));
          hill(col, back, p, vec2(.98, .1) * z + lean * 5., vec2(.46 * z.x, .38 * z.y));
          hill(col, mid, p, vec2(.86, -.04) * z + lean * 10., vec2(.5 * z.x, .36 * z.y));
          hill(col, mid, p, vec2(.12, -.08) * z + lean * 10., vec2(.56 * z.x, .32 * z.y));
          gl_FragColor = vec4(col, 1.);
        }`,
    }),
  );
  sheet.frustumCulled = false;
  scene.add(sheet);
  return add(canvas, still, {
    scene,
    every: 3, // only clouds drift here, 20 frames a second is plenty
    sized(w, h, cell) {
      u.size.value.set(w, h);
      const [x, y] = words && w < 600 ? [9, 9] : sun;
      u.sun.value.set(x, y);
      u.cell.value = cell;
      u.crest.value = h * 0.06;
    },
    paint({ hills: h, sky, dark }) {
      u.dark.value = dark ? 1 : 0;
      const deep = "#10122a"; // every box shares one night, and keeps its own hills, darker under words
      Object.assign(goal, dark
        ? { sky: ["#12183a", "#33305f", "#8d6088"].map(rgb), back: [mix(h, deep, 0.74), mix(h, deep, 0.56), words ? mix(h, deep, 0.48) : mix(h, "#ffffff", 0.08)], mid: [mix(h, deep, 0.84), mix(h, deep, 0.68), mix(h, deep, words ? 0.5 : 0.3)], cloud: ["#3b3560", "#64568a", "#a78cb0"].map(rgb), orb: ["#d9b871", "#ffecc0", "#ffffff"].map(rgb) }
        : { sky: [mix(sky, "#ffffff", 0.12), mix(sky, "#ffffff", 0.42), mix(sky, "#ffffff", 0.78)], back: [mix(h, "#ffffff", 0.45), mix(h, "#ffffff", 0.62), mix(h, "#ffffff", 0.82)], mid: [mix(h, "#ffffff", 0.18), mix(h, "#ffffff", 0.4), mix(h, "#ffffff", 0.68)], cloud: [mix(sky, "#ffffff", 0.35), mix(sky, "#ffffff", 0.88), rgb("#ffffff")], orb: ["#ffb84d", "#ffd98a", "#fff3d2"].map(rgb) });
      if (first || still) settle(1);
      first = false;
    },
    tick(t, dt) {
      settle(Math.min(1, dt * 6));
      u.time.value = t;
      if (still || !pointer.on) return;
      const r = canvas.getBoundingClientRect();
      const side = new Vector2(0.5 - (pointer.x - r.left) / r.width, (pointer.y - r.top) / r.height - 0.5).clampScalar(-1, 1);
      u.lean.value.lerp(side, Math.min(1, dt * 3));
    },
  });
}
