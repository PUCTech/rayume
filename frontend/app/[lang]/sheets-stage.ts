import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from "three";

export type Shape = "hero" | "box" | "low" | "corner" | "right";
export type Look = { colors: string[]; night: boolean; dots?: boolean; count: number };
export type Sheets = { paint(look: Look): void; resize(): void; visible: boolean; destroy(): void };

const MAX = 150;

type Pose = { from: number[]; mid: number[]; to: number[]; turn: [number, number]; roll: [number, number]; lean: [number, number]; size: [number, number]; bend: number };
const poses: Record<Shape, Pose> = {
  hero: { from: [0.6, 4.6, -2.4], mid: [3.3, 1.5, 0.4], to: [4.6, -3.4, 0.4], turn: [-1.15, 1.0], roll: [-1.0, 0.1], lean: [0.45, -0.3], size: [2.3, 3.2], bend: 0.5 },
  box: { from: [-3.6, -1.1, -1.4], mid: [0.2, 0.5, 0.4], to: [3.3, 1.5, -0.8], turn: [-1.05, 1.0], roll: [-0.5, 0.45], lean: [0.3, -0.3], size: [1.8, 2.5], bend: 0.4 },
  low: { from: [-5.6, -1.0, -0.8], mid: [0, -2.5, 0.8], to: [5.6, -0.7, -0.8], turn: [-1.1, 1.1], roll: [0.5, -0.5], lean: [0.25, 0.25], size: [1.7, 2.3], bend: 0.36 },
  corner: { from: [0.4, -2.4, -0.8], mid: [2.0, -0.4, 0.8], to: [3.6, 1.9, -1.2], turn: [-0.95, 0.9], roll: [-0.7, 0.3], lean: [0.3, -0.2], size: [1.7, 2.3], bend: 0.4 },
  right: { from: [0.2, 2.6, -1.4], mid: [1.9, 0.9, 0.8], to: [4.4, -1.9, -0.4], turn: [-1.1, 0.95], roll: [-0.9, 0.35], lean: [0.4, -0.25], size: [1.8, 2.4], bend: 0.45 },
};

const vertexShader = `
attribute float index;
uniform vec3 uFrom, uMid, uTo;
uniform vec2 uTurn, uRoll, uLean, uSize, uPointer;
uniform float uBend, uTime, uCount, uGrow;
varying vec2 vUv; varying float vT; varying vec3 vN;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 place(vec2 uv, float t) {
  vec3 p = vec3((uv - .5) * uSize, 0.);
  float sway = sin(t * 5.2 - uTime * .55) * .5 + sin(t * 9.1 + uTime * .37) * .25;
  p.z += uBend * (sin(uv.x * 3.14159) + .35 * sway * uv.y);
  float e = smoothstep(0., 1., t);
  p.xy = rot(mix(uRoll.x, uRoll.y, e) + sway * .05) * p.xy;
  p.yz = rot(mix(uLean.x, uLean.y, e) + uPointer.y * .1) * p.yz;
  p.xz = rot(mix(uTurn.x, uTurn.y, t) + sway * .07 + uPointer.x * .16) * p.xz;
  vec3 a = mix(uFrom, uMid, t), b = mix(uMid, uTo, t);
  return p + mix(a, b, t) + vec3(0., sway * .07, 0.);
}
void main() {
  float t = index / max(1., uCount - 1.);
  t = mix(.5, t, uGrow);
  vUv = uv; vT = t;
  vec3 p = place(uv, t);
  vec3 dx = place(uv + vec2(.01, 0.), t) - p, dy = place(uv + vec2(0., .01), t) - p;
  vN = normalize(cross(dx, dy));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const fragmentShader = `
uniform vec3 uColors[4]; uniform float uNight, uDots;
varying vec2 vUv; varying float vT; varying vec3 vN;
vec3 ramp(float t) {
  float s = clamp(t, 0., 1.) * 3.;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(0., 1., s));
  c = mix(c, uColors[2], smoothstep(1., 2., s));
  return mix(c, uColors[3], smoothstep(2., 3., s));
}
void main() {
  vec3 tone = ramp(vT + (vUv.y - .5) * .28);
  float face = abs(vN.z);
  float light = clamp(dot(normalize(vN * sign(vN.z)), normalize(vec3(-.45, .65, .6))), 0., 1.);
  vec3 paper = mix(vec3(1.), tone, uNight * .8);
  float body = smoothstep(1.05, .1, vUv.y + (vUv.x - .5) * .4);
  vec3 c = mix(tone, mix(tone, paper, .66), body * (1. - uNight * .6));
  c = mix(c * mix(tone, vec3(1.), .55), c, smoothstep(.1, .8, light));
  c += pow(1. - face, 3.) * .20 * mix(vec3(1.), tone, .4);
  float edge = min(min(vUv.x, 1. - vUv.x) / fwidth(vUv.x), min(vUv.y, 1. - vUv.y) / fwidth(vUv.y));
  float thin = smoothstep(.35, .06, fwidth(vUv.x) + fwidth(vUv.y));
  c = mix(mix(c, vec3(1.), .55 * thin), c, smoothstep(.4, 1.6, edge));
  if (uDots > 0.) {
    vec2 cell = fract(gl_FragCoord.xy / uDots) - .5;
    if (length(cell) > mix(.46, .16, body * .8) ) discard;
    c = mix(tone, c, .25);
  }
  gl_FragColor = vec4(c, 1.);
}`;

let renderer: WebGLRenderer | undefined;
let geometry: InstancedBufferGeometry | undefined;
const live = new Set<{ visible: boolean; draw: (time: number) => void }>();
let frame = 0;

function tick(time: number) {
  let moving = false;
  for (const v of live) if (v.visible) (moving = true), v.draw(time / 1000);
  frame = moving ? requestAnimationFrame(tick) : 0;
}

export function mount(canvas: HTMLCanvasElement, shape: Shape, still: boolean): Sheets {
  if (!renderer) {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0, 0);
    geometry = new InstancedBufferGeometry();
    const page = new PlaneGeometry(1, 1, 14, 4);
    geometry.index = page.index;
    geometry.setAttribute("position", page.attributes.position);
    geometry.setAttribute("uv", page.attributes.uv);
    geometry.setAttribute("index", new InstancedBufferAttribute(Float32Array.from({ length: MAX }, (_, i) => i), 1));
  }
  const pose = poses[shape];
  const uniforms = {
    uFrom: { value: pose.from },
    uMid: { value: pose.mid },
    uTo: { value: pose.to },
    uTurn: { value: pose.turn },
    uRoll: { value: pose.roll },
    uLean: { value: pose.lean },
    uSize: { value: pose.size },
    uBend: { value: pose.bend },
    uPointer: { value: [0, 0] },
    uTime: { value: 2 },
    uCount: { value: 100 },
    uGrow: { value: 1 },
    uNight: { value: 0 },
    uDots: { value: 0 },
    uColors: { value: ["#fff", "#fff", "#fff", "#fff"].map((c) => new Color(c)) },
  };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene().add(mesh);
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.z = 9;
  const target = canvas.getContext("2d")!;
  const pointer = { x: 0, y: 0 };
  let [w, h, count, want] = [0, 0, 0, 100];

  const draw = (time: number) => {
    if (!renderer || !w || !h) return;
    if (!still) {
      uniforms.uTime.value = time;
      const at = uniforms.uPointer.value;
      at[0] += (pointer.x - at[0]) * 0.05;
      at[1] += (pointer.y - at[1]) * 0.05;
    }
    count = still || !count ? want : count + (want - count) * 0.1;
    uniforms.uCount.value = count;
    geometry!.instanceCount = Math.min(MAX, Math.ceil(count));
    const dpr = Math.min(2, devicePixelRatio);
    const [cw, ch] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (canvas.width !== cw || canvas.height !== ch) [canvas.width, canvas.height] = [cw, ch];
    const gl = renderer.domElement;
    if (gl.width < cw || gl.height < ch) renderer.setSize(Math.max(gl.width, cw), Math.max(gl.height, ch), false);
    renderer.setViewport(0, 0, cw, ch);
    renderer.setScissor(0, 0, cw, ch);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    target.clearRect(0, 0, cw, ch);
    target.drawImage(gl, 0, gl.height - ch, cw, ch, 0, 0, cw, ch);
  };
  const view = { visible: false, draw };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  };
  if (!still) {
    live.add(view);
    addEventListener("pointermove", move, { passive: true });
  }

  return {
    get visible() {
      return view.visible;
    },
    set visible(on) {
      view.visible = on;
      if (on && !still && !frame) frame = requestAnimationFrame(tick);
    },
    paint({ colors, night, dots, count: n }) {
      uniforms.uDots.value = dots ? 4.5 * Math.min(2, devicePixelRatio) : 0;
      colors.forEach((c, i) => uniforms.uColors.value[i].setStyle(c, "srgb-linear"));
      uniforms.uNight.value = night ? 1 : 0;
      want = Math.min(MAX, n);
      if (still || !view.visible) draw(uniforms.uTime.value);
    },
    resize() {
      const host = canvas.parentElement!;
      [w, h] = [host.clientWidth, host.clientHeight];
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.position.z = shape === "hero" ? 9 : Math.max(7, 11.5 / Math.max(0.8, w / h));
      const tall = w < h * 1.15;
      camera.position.x = tall && shape !== "low" ? 0.6 : 0;
      camera.position.y = tall && shape !== "low" ? (shape === "right" ? 4.9 : 4.1) : 0;
      uniforms.uSize.value = shape === "low" ? [pose.size[0], pose.size[1] + (tall ? 3.4 : 1)] : pose.size;
      if (shape === "low") camera.position.y = tall ? 1.7 : 0.5;
      camera.updateProjectionMatrix();
      draw(uniforms.uTime.value);
    },
    destroy() {
      live.delete(view);
      removeEventListener("pointermove", move);
      material.dispose();
    },
  };
}
