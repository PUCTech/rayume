import {
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  NoColorSpace,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";

// The plush manta rays (the logo's animal) and the sewn world they live in, for the pricing hero (pricing/rays.ts) and
// the landing's boxes ((home)/sewn-stage.ts). Dithered softly: small cells, and each dot sits between two neighbouring
// steps of a long ramp instead of between two far colours (docs/design/SYSTEM.md, Dither).

// how each one looks and moves: flap speed, how far it bobs and tilts, how open its eyes are, its brows
export type Ray = { fur: string; trim: string; flap: number; bob: number; tilt: number; lids: number; brow: number; wear: "sprout" | "glasses" | "phones" | "band" | "flower" | "moustache" };
export const rays = {
  pipa: { fur: "#ffc04d", trim: "#3f9d63", flap: 7, bob: 1.5, tilt: 0.05, lids: 1.12, brow: 0, wear: "sprout" },
  nina: { fur: "#ae96ff", trim: "#2b2f55", flap: 3.2, bob: 0.8, tilt: 0.24, lids: 1.1, brow: 0, wear: "glasses" },
  teo: { fur: "#69a8ff", trim: "#f0564a", flap: 1.6, bob: 0.6, tilt: 0.1, lids: 0.5, brow: 0, wear: "phones" },
  zeca: { fur: "#ff7f69", trim: "#ffffff", flap: 4.6, bob: 0.7, tilt: 0.06, lids: 0.95, brow: 1, wear: "band" },
  luna: { fur: "#ff9cc4", trim: "#ffffff", flap: 2.2, bob: 1.9, tilt: 0.16, lids: 1, brow: 0, wear: "flower" },
  otto: { fur: "#58c49c", trim: "#6a4a3a", flap: 1.9, bob: 0.5, tilt: 0.05, lids: 0.78, brow: 0, wear: "moustache" },
} satisfies Record<string, Ray>;
export type Who = keyof typeof rays;

export const rgb = (c: string) => new Color().setStyle(c, NoColorSpace);
export const mix = (a: string, b: string, t: number) => rgb(a).lerp(rgb(b), t);
const ramp = (c: string) => ({ value: [mix(c, "#2a1fa8", 0.42), rgb(c), mix(c, "#ffffff", 0.55)] });

export const SHADE = /* glsl */ `
  float b2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
  float b4(vec2 a) { return b2(.5 * a) * .25 + b2(a); }
  float bayer(vec2 a) { return b4(.5 * a) * .25 + b2(a) + 1. / 128.; }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // s from 0 to 1 along a ramp of three colours, in n steps
  vec3 dots(vec3 r[3], float s, float n) {
    s = clamp(s, 0., .999) * n;
    s = (floor(s) + step(bayer(gl_FragCoord.xy), fract(s))) / n;
    return s < .5 ? mix(r[0], r[1], s * 2.) : mix(r[1], r[2], s * 2. - 1.);
  }`;

const vertex = /* glsl */ `
  uniform float flap;
  varying vec3 vN; varying vec3 vL;
  void main() {
    vec3 p = position; vL = p;
    #ifdef FACE
      // the wings beat from the shoulders
      float w = smoothstep(.3, 1.3, abs(p.x));
      p.y += flap * w * .42; p.z += abs(flap) * w * .3; p.x *= 1. - abs(flap) * w * .1;
    #endif
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

export const LIGHT = new Vector3(-0.4, 0.72, 0.6).normalize();
// felt: soft light, a pale fuzzy rim and a little noise in the pile
const felt = (color: string) =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { fur: ramp(color), light: { value: LIGHT }, flap: { value: 0 } },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      uniform vec3 fur[3]; uniform vec3 light; varying vec3 vN; varying vec3 vL;
      ${SHADE}
      void main() {
        vec3 n = normalize(vN);
        gl_FragColor = vec4(dots(fur, .5 + .42 * dot(n, light) + (hash(floor(vL.xy * 40.)) - .5) * .1, 8.), 1.);
      }`,
  });

type Face = Record<"flap" | "open" | "brow" | "smile", { value: number }> & { look: { value: Vector2 } };
const hide = (color: string, band: boolean, face: Face) =>
  new ShaderMaterial({
    side: DoubleSide,
    defines: { FACE: 1, ...(band && { BAND: 1 }) },
    uniforms: { fur: ramp(color), belly: { value: [rgb("#e3c9c6"), rgb("#fff3e6"), rgb("#ffffff")] }, light: { value: LIGHT }, ...face },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      uniform vec3 fur[3]; uniform vec3 belly[3]; uniform vec3 light; uniform vec2 look; uniform float open, brow, smile;
      varying vec3 vN; varying vec3 vL;
      ${SHADE}
      const vec3 ink = vec3(.086, .106, .133);
      void main() {
        vec3 n = normalize(vN); vec2 p = vL.xy;
        float s = .5 + .42 * dot(n, light) + (1. - abs(n.z)) * .1 + (hash(floor(p * 40.)) - .5) * .1;
        vec3 col = dots(fur, s, 8.);
        #ifdef BAND
          float knot = p.y - .53 + p.x * p.x * .3;
          if (abs(knot) < .055 && abs(p.x) < .64) col = dots(belly, s, 8.);
        #endif
        if (vL.z > 0.) {
          // the pale tummy, sewn on
          float t = length((p - vec2(0., -.27)) / vec2(.42, .37));
          if (t < 1.) col = dots(belly, s + .06, 8.);
          if (abs(t - 1.) < .045 && fract(atan(p.y + .27, p.x) * 5.) > .4) col = dots(fur, s - .3, 8.);
          vec2 f = p - look * vec2(.06, .045);
          vec2 e = vec2(abs(f.x) - .235, f.y - .3);
          // cheeks
          if (length((e - vec2(.13, -.17)) / vec2(.1, .065)) < 1.) col = mix(col, vec3(1., .42, .5), .55);
          if (open > .16) {
            float lid = e.y / (.125 * open);
            if (length(vec2(e.x / .092, lid)) < 1.) col = ink;
            vec2 g = vec2(f.x - sign(f.x) * .235 + .03, e.y - .045 * open);
            if (length(g) < .036 || length(g + vec2(-.05, .075)) < .018) col = vec3(1.);
          } else if (abs(e.y + .03 - e.x * e.x * 5.) < .02 && abs(e.x) < .1) col = ink;
          if (brow > .5 && abs(e.y - .175 - e.x * .5) < .024 && abs(e.x) < .11) col = ink;
          // the smile
          float m = f.y - .06 - f.x * f.x * 6. * smile;
          if (abs(f.x) < .105 && abs(m) < .021) col = ink;
        }
        gl_FragColor = vec4(col, 1.);
      }`,
  });

// a pillow in the shape of a manta: rings from the middle of the front, over the seam, to the middle of the back
function plush() {
  const half = [[0, 0.66], [0.2, 0.7], [0.42, 0.62], [0.78, 0.44], [1.14, 0.12], [1.3, -0.16], [1.2, -0.22], [0.92, -0.14], [0.62, -0.3], [0.4, -0.6], [0.18, -0.76]];
  const points = [...half, [0, -0.8], ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new Vector3(x, y, 0));
  const edge = new CatmullRomCurve3(points, true, "centripetal").getPoints(120);
  const RINGS = 36;
  const [pos, index]: [number[], number[]] = [[], []];
  for (let r = 0; r <= RINGS; r++) {
    const a = (r / RINGS) * Math.PI;
    for (const e of edge) {
      const [x, y] = [e.x * Math.sin(a), e.y * Math.sin(a)];
      pos.push(x, y, Math.cos(a) * (0.13 + 0.33 * Math.exp(-((x / 0.62) ** 2))));
    }
  }
  const n = edge.length;
  for (let r = 0; r < RINGS; r++)
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [r * n + i, (r + 1) * n + i];
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function wear(ray: Ray, on: Group) {
  const trim = felt(ray.trim);
  const add = (g: BufferGeometry, x: number, y: number, z: number, set?: (m: Mesh) => void, m = trim) => {
    const mesh = new Mesh(g, m);
    mesh.position.set(x, y, z);
    set?.(mesh);
    on.add(mesh);
  };
  const ball = new SphereGeometry(1, 16, 12);
  if (ray.wear === "sprout") {
    add(new CapsuleGeometry(0.025, 0.2, 3, 8), 0, 0.78, 0);
    for (const s of [-1, 1]) add(ball, s * 0.12, 0.94, 0, (m) => (m.scale.set(0.15, 0.075, 0.05), (m.rotation.z = s * 0.5)));
  } else if (ray.wear === "glasses") {
    for (const s of [-1, 1]) add(new TorusGeometry(0.175, 0.026, 8, 28), s * 0.225, 0.3, 0.5);
    add(new CapsuleGeometry(0.022, 0.08, 3, 6), 0, 0.33, 0.52, (m) => (m.rotation.z = Math.PI / 2));
  } else if (ray.wear === "phones") {
    add(new TorusGeometry(0.56, 0.045, 8, 32, Math.PI), 0, 0.32, 0.12);
    for (const s of [-1, 1]) add(ball, s * 0.56, 0.3, 0.2, (m) => m.scale.set(0.12, 0.17, 0.17));
  } else if (ray.wear === "band") {
    // the band itself is part of the hide; these are the ends of its knot
    for (const a of [0.7, 1.4]) add(new CapsuleGeometry(0.045, 0.2, 3, 8), 0.68, 0.62 - a * 0.1, 0.12, (m) => (m.rotation.z = -a));
  } else if (ray.wear === "flower") {
    for (let i = 0; i < 5; i++) add(ball, 0.36 + Math.cos(i * 1.257) * 0.11, 0.62 + Math.sin(i * 1.257) * 0.11, 0.22, (m) => m.scale.set(0.085, 0.085, 0.05));
    add(ball, 0.36, 0.62, 0.27, (m) => m.scale.setScalar(0.065), felt("#ffc04d"));
  } else {
    for (const s of [-1, 1]) add(ball, s * 0.105, 0.125, 0.47, (m) => (m.scale.set(0.135, 0.055, 0.05), (m.rotation.z = s * 0.28)));
  }
}

// needs SHADE before it and the uniforms it names. Hills, clouds and the sun are balls and cushions worked out per pixel,
// lit from the same side as the rays: the dither only shades them
export const SCENE = /* glsl */ `
  uniform vec2 size, lean; uniform float cell, crest, time, dark; uniform vec3 light;
  uniform vec3 sky[3]; uniform vec3 back[3]; uniform vec3 mid[3]; uniform vec3 cloud[3]; uniform vec3 orb[3]; uniform vec3 near[3];
  float pile(vec2 p) { return (hash(floor(p / 3.)) - .5) * .09; }
  // light on a ball at c with radii r; below 0 outside it
  float ball(vec2 p, vec2 c, vec2 r, out float d) {
    vec2 q = (p - c) / r; d = dot(q, q);
    return d > 1. ? -1. : .5 + .46 * dot(vec3(q, sqrt(1. - d)), light) + pile(p);
  }
  // a felt cushion: a ball with running stitches along its edge
  void hill(inout vec3 col, vec3 felt[3], vec2 p, vec2 c, vec2 r) {
    float d, s = ball(p, c, r, d);
    if (s < 0.) return;
    vec2 q = (p - c) / r;
    // a soft shade where a hill meets the ones in front
    s -= .3 * smoothstep(120., -10., p.y - crest);
    float inset = (1. - sqrt(d)) * r.y;
    if (abs(inset - 11.) < 1.3 && fract(atan(q.y * r.y, q.x * r.x) * r.x / 15.) > .42) s += .34;
    col = dots(felt, s, 9.);
  }
  void cotton(inout vec3 col, vec2 p, vec2 c, float k) {
    float top = -1., lit = 0., d;
    for (int i = 0; i < 6; i++) {
      float j = float(i);
      vec2 r = vec2(30. + 16. * sin(j * 2.3 + 1.), 27. + 15. * sin(j * 2.3 + 1.)) * k;
      vec2 at = c + vec2((j - 2.5) * 27., 15. * sin(j * 1.25)) * k;
      float s = ball(p, at, r, d);
      float z = s < 0. ? -1. : sqrt(1. - d) * r.y;
      if (z > top) { top = z; lit = s; }
    }
    if (top >= 0.) col = dots(cloud, lit + .1, 9.);
  }`;

// one ray, ready to add to a scene; animate() moves it
export function sew(ray: Ray) {
  const horn = new CapsuleGeometry(0.075, 0.16, 4, 10);
  const tail = new TubeGeometry(new CatmullRomCurve3([[0, 0, 0], [0.05, -0.3, -0.05], [-0.06, -0.6, 0], [0.08, -0.92, 0.04]].map((p) => new Vector3(...(p as [number, number, number])))), 20, 0.034, 8);
  const root = new Group();
  const face: Face = { flap: { value: 0 }, open: { value: 0 }, brow: { value: ray.brow }, smile: { value: 1 }, look: { value: new Vector2() } };
  const fur = felt(ray.fur);
  root.add(new Mesh(plush(), hide(ray.fur, ray.wear === "band", face)));
  for (const side of [-1, 1]) {
    const h = new Mesh(horn, fur);
    h.position.set(side * 0.25, 0.72, 0.06);
    h.rotation.z = side * -0.16;
    root.add(h);
  }
  const t = new Mesh(tail, fur);
  t.position.y = -0.72;
  root.add(t);
  wear(ray, root);
  return { ...ray, root, face, tail: t, roll: 0, blink: 1 + Math.random() * 3 };
}
export type Sewn = ReturnType<typeof sew>;

// one frame of a ray's own manner. `to` is what it looks at, from its middle; beat is its place in the rhythm; awake
// runs from 0 to 1, and picked beats the wings harder
export function animate(c: Sewn, clock: number, dt: number, o: { to: [number, number]; beat: number; awake?: number; peek?: number; picked?: number; still?: boolean }) {
  const { awake = 1, peek = 0, picked = 0, still = false, beat } = o;
  const step = (from: number, to: number, speed: number) => (still ? to : from + (to - from) * Math.min(1, dt * speed));
  const far = Math.max(90, Math.hypot(...o.to));
  const look = c.face.look.value;
  look.set(step(look.x, (o.to[0] / far) * awake, 7), step(look.y, (o.to[1] / far) * awake, 7));
  c.roll = step(c.roll, 0, 3.4);
  c.root.rotation.set(-look.y * 0.22, look.x * 0.4 + c.roll * Math.PI * 2, Math.sin(clock * 1.1 + beat * 1.9) * c.tilt * awake);
  c.blink -= dt;
  if (c.blink < -0.13) c.blink = 2 + ((beat * 1.7 + clock) % 3);
  c.face.open.value = Math.max(awake, peek) < 0.5 || (c.blink < 0 && !still) ? 0 : c.lids;
  c.face.flap.value = Math.sin(clock * c.flap + beat) * (0.42 + picked * 0.18) * awake - 0.75 * (1 - awake);
  c.tail.rotation.z = Math.sin(clock * (0.8 + c.flap * 0.2) + beat) * 0.32;
}

export function drop(scene: Object3D) {
  scene.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    m.geometry.dispose();
    (m.material as ShaderMaterial).dispose();
  });
}
