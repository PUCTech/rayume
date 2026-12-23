import { BufferAttribute, BufferGeometry, Mesh, PlaneGeometry, Points, ShaderMaterial } from "three";
import { ramp, spectrum, templates, type Build } from "./stage";

const N = 30000;
const DUNE = 34000;
const names = [templates[1], templates[2], templates[0]];
const H = 3.7;

const vertexShader = `
attribute vec4 seed;
attribute vec3 p0, p1, p2;
attribute vec3 c0, c1, c2;
uniform float uTime, uIn, uWhich, uUnit, uWide, uFloor, uBank; uniform vec2 uPointer; uniform vec3 uOffset;
varying vec3 vC; varying float vA; varying float vPage;
${ramp}
void main() {
  vec3 at = uWhich < .5 ? p0 : uWhich < 1.5 ? p1 : p2;
  vec3 tone = uWhich < .5 ? c0 : uWhich < 1.5 ? c1 : c2;
  float x = (seed.x - .5) * uWide, z = 2.6 - seed.y * 9.5;
  float wave = sin(x * .55 + uTime * .35 + z * .4) * .42 + sin(x * 1.2 - uTime * .28 - z * .7) * .2 + sin(z * 1.1 + uTime * .3) * .2;
  float bank = x / uWide * 2.;
  vec3 dune = vec3(x, uFloor + wave - .1 * z + bank * bank * uBank, z);
  float local = seed.w > 1.5 ? 0. : smoothstep(0., 1., clamp(uIn * 1.9 - (at.y * -.1 + .35) - seed.z * .45, 0., 1.));
  vec3 page = vec3(at.xy, 0.) + uOffset;
  float mid = sin(local * 3.14159);
  vec3 p = mix(dune, page, local);
  p.xz += mid * vec2(sin(seed.z * 40. + local * 5.), cos(seed.x * 40. + local * 4.)) * (.35 + seed.y * .8);
  p.y += mid * (seed.y - .3) * 1.1;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  vec2 away = clip.xy / clip.w - uPointer;
  float push = exp(-dot(away, away) * 26.) * (1. - .55 * local);
  clip.xy += normalize(away + .0001) * push * .1 * clip.w;
  gl_Position = clip;
  float far = smoothstep(-8., 2., p.z);
  vC = mix(ramp(seed.x * 1.1 - .05 + wave * .12), tone, local);
  vA = mix((.3 + .7 * far) * (.6 + .4 * seed.z), at.z, local);
  vPage = local;
  gl_PointSize = uUnit * mix(.034 + .036 * seed.z * seed.z, .0122, local) / clip.w;
}`;
const fragmentShader = `
varying vec3 vC; varying float vA; varying float vPage;
void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vC, vA * mix(smoothstep(.5, .36, d), step(max(abs(gl_PointCoord.x - .5), abs(gl_PointCoord.y - .5)), .5), vPage));
}`;

export const dots: Build = ({ scene, camera, renderer, still, redraw, page }) => {
  const geometry = new BufferGeometry();
  const total = N + DUNE;
  let r = 7;
  const random = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(total * 3), 3));
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: total * 4 }, (_, i) => (i % 4 < 3 ? random() : i / 4 < N ? 1 : 2)), 4));
  const points = names.map((_, k) => geometry.setAttribute(`p${k}`, new BufferAttribute(new Float32Array(total * 3), 3)).getAttribute(`p${k}`) as BufferAttribute);
  const tones = names.map((_, k) => geometry.setAttribute(`c${k}`, new BufferAttribute(new Uint8Array(total * 3), 3, true)).getAttribute(`c${k}`) as BufferAttribute);
  const uniforms = {
    uTime: { value: 3 },
    uIn: { value: 0 },
    uWhich: { value: 0 },
    uUnit: { value: 1 },
    uWide: { value: 18 },
    uFloor: { value: -2 },
    uBank: { value: 3.4 },
    uPointer: { value: [9, 9] },
    uOffset: { value: [0, 0, 0.9] },
    uColors: { value: spectrum },
  };
  const cloud = new Points(geometry, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false }));
  cloud.frustumCulled = false;
  cloud.renderOrder = 1;
  const glow = { uIn: uniforms.uIn, uHalf: { value: [1.4, H / 2] } };
  const card = new Mesh(
    new PlaneGeometry(8, 8),
    new ShaderMaterial({
      uniforms: glow,
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform float uIn; uniform vec2 uHalf; varying vec2 p;
        float box(vec2 q) { q = abs(q) - uHalf; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
        void main() { float d = box(p), s = box(p + vec2(0., .3)); float on = smoothstep(.45, .95, uIn);
          float a = smoothstep(.012, 0., d); gl_FragColor = vec4(mix(vec3(.05, .06, .16), vec3(1.), a), on * mix(.2 * smoothstep(.55, -.35, s), .97, a)); }`,
    }),
  );
  scene.add(card, cloud);

  const ready = names.map(() => false);
  const halves = names.map(() => 1.4);
  names.forEach((name, k) =>
    page(name).then((t) => {
      const img = t.image as HTMLImageElement;
      const gw = 330;
      const gh = Math.round((gw * img.height) / img.width);
      const c = document.createElement("canvas");
      [c.width, c.height] = [gw, gh];
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, gw, gh);
      const px = g.getImageData(0, 0, gw, gh).data;
      const cells: number[] = [];
      for (let i = 0; i < gw * gh; i++) if (Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) < 224) cells.push(i);
      for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
      }
      halves[k] = (H * gw) / gh / 2;
      for (let i = 0; i < N; i++) {
        const cell = cells[i % cells.length];
        const [r, gr, b] = [px[cell * 4], px[cell * 4 + 1], px[cell * 4 + 2]];
        const dark = 1 - Math.min(r, gr, b) / 255;
        points[k].setXYZ(i, (((cell % gw) + 0.5) / gw - 0.5) * halves[k] * 2, (0.5 - (Math.floor(cell / gw) + 0.5) / gh) * H, i < cells.length ? Math.min(1, dark * 1.5) : 0);
        const fix = (v: number) => Math.max(0, 255 - (255 - v) / Math.max(dark, 0.35));
        (tones[k].array as Uint8Array).set([fix(r), fix(gr), fix(b)], i * 3);
      }
      points[k].needsUpdate = tones[k].needsUpdate = true;
      ready[k] = true;
      if (still && k === 0) uniforms.uIn.value = 1;
      redraw();
    }),
  );

  let clock = 0;
  return {
    resize(w, h) {
      const tan = Math.tan((16 * Math.PI) / 180);
      const phone = w < 768;
      camera.position.set(0, 0, h / (2 * tan * (phone ? 92 : 138)));
      const y = -tan * camera.position.z + H / 2 + 0.25;
      uniforms.uOffset.value = [0, y, 0.9];
      card.position.set(0, y, 0.88);
      uniforms.uFloor.value = y - (phone ? 2.1 : 1.75);
      uniforms.uBank.value = phone ? 1.4 : 3.4;
      const half = tan * camera.position.z * (w / h);
      uniforms.uWide.value = Math.max(7, half * 3.3);
      uniforms.uUnit.value = (h * renderer.getPixelRatio()) / (2 * tan);
    },
    frame(t, dt, pointer) {
      const which = uniforms.uWhich.value;
      glow.uHalf.value = [halves[which], H / 2];
      if (still) return;
      uniforms.uTime.value = t + 3;
      uniforms.uPointer.value = [pointer.x, 9];
      if (!ready[which]) return;
      clock += dt;
      const [up, hold, fall] = [2.6, 4.4, 1.9];
      uniforms.uIn.value = clock < up ? clock / up : clock < up + hold ? 1 : Math.max(0, 1 - (clock - up - hold) / fall);
      if (clock > up + hold + fall + 0.5) {
        clock = 0;
        uniforms.uWhich.value = (which + 1) % names.length;
      }
    },
    tap() {
      if (still) uniforms.uWhich.value = (uniforms.uWhich.value + 1) % names.length;
      else if (clock > 2.6 && clock < 7) clock = 7;
    },
  };
};
