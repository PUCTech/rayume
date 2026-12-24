import { Color, PerspectiveCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer, NoColorSpace, LinearFilter, type Texture } from "three";

export const spectrum = ["#ff8a3d", "#ff4f8b", "#8a4dff", "#2b3cff"].map((c) => new Color().setStyle(c, NoColorSpace));
export const templates = ["jake", "awesome", "modern", "altacv", "moderncv", "classic"];
const srcOf = (name: string) => `/_next/image?url=${encodeURIComponent(`/resumes/${name}.png`)}&w=1080&q=75`;

export const ramp = `
uniform vec3 uColors[4];
vec3 ramp(float t) {
  float s = clamp(t, 0., 1.) * 3.;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(0., 1., s));
  c = mix(c, uColors[2], smoothstep(1., 2., s));
  return mix(c, uColors[3], smoothstep(2., 3., s));
}`;

export type Set = { scene: Scene; camera: PerspectiveCamera; renderer: WebGLRenderer; still: boolean; redraw: () => void; page: (name: string) => Promise<Texture> };
export type Piece = { resize(w: number, h: number): void; frame(time: number, dt: number, pointer: { x: number; y: number }): void; tap?(): void; drag?(dx: number): void };
export type Build = (set: Set) => Piece;

export function stage(canvas: HTMLCanvasElement, area: HTMLElement, still: boolean, build: Build) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 80);
  const loader = new TextureLoader();
  const made: Texture[] = [];
  const pointer = { x: 0, y: 0 };
  const aim = { x: 0, y: 0 };
  let [frame, last, time, gone, down] = [0, 0, 0, false, null as null | { x: number; moved: number }];

  const paint = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    pointer.x += (aim.x - pointer.x) * Math.min(1, dt * 4);
    pointer.y += (aim.y - pointer.y) * Math.min(1, dt * 4);
    piece.frame(time, dt, pointer);
    renderer.render(scene, camera);
  };
  const tick = (now: number) => {
    paint(now);
    frame = requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (!gone && still) paint(0);
  };
  const page = async (name: string) => {
    const t = await loader.loadAsync(srcOf(name));
    t.colorSpace = NoColorSpace;
    t.minFilter = LinearFilter;
    t.generateMipmaps = false;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (gone) t.dispose();
    made.push(t);
    return t;
  };
  const piece = build({ scene, camera, renderer, still, redraw, page });

  const sized = new ResizeObserver(() => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    piece.resize(w, h);
    camera.updateProjectionMatrix();
    paint(last);
  });
  sized.observe(canvas);
  const seen = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (e.isIntersecting && !still) frame = requestAnimationFrame(tick);
  });
  seen.observe(canvas);

  const off = new AbortController();
  const on = <K extends keyof WindowEventMap>(to: EventTarget, type: K, fn: (e: WindowEventMap[K]) => void) => to.addEventListener(type, fn as EventListener, { signal: off.signal, passive: true });
  on(window, "pointermove", (e) => {
    if (e.pointerType === "mouse") [aim.x, aim.y] = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
    if (!down) return;
    const dx = e.clientX - down.x;
    down = { x: e.clientX, moved: down.moved + Math.abs(dx) };
    piece.drag?.(dx);
    redraw();
  });
  on(area, "pointerdown", (e) => {
    if (!(e.target as Element).closest("a, button, h1, p")) down = { x: e.clientX, moved: 0 };
  });
  on(window, "pointerup", () => {
    if (down && down.moved < 6) piece.tap?.(), redraw();
    down = null;
  });
  on(window, "pointercancel", () => (down = null));
  canvas.addEventListener("mood", redraw, { signal: off.signal });

  return () => {
    gone = true;
    cancelAnimationFrame(frame);
    off.abort();
    sized.disconnect();
    seen.disconnect();
    made.forEach((t) => t.dispose());
    renderer.dispose();
  };
}
