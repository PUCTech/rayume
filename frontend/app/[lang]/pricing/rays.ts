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
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

// Six plush manta rays (the logo's animal), one per month, over a dithered sky. The same idea as the landing's world
// (hero/world.ts), made soft: the cells are half the size, and each dot sits between two neighbouring steps of a long
// ramp instead of between two far colours. World units are CSS pixels, so a ray lines up with its month's label.
// Nothing here carries information: the canvas is aria-hidden and the radios work without it.

// how each one looks and moves: flap speed, how far it bobs and tilts, how open its eyes are, its brows
type Ray = { fur: string; trim: string; flap: number; bob: number; tilt: number; lids: number; brow: number; wear: "sprout" | "glasses" | "phones" | "band" | "flower" | "moustache" };
const rays: Ray[] = [
  { fur: "#ffc04d", trim: "#3f9d63", flap: 7, bob: 1.5, tilt: 0.05, lids: 1.12, brow: 0, wear: "sprout" },
  { fur: "#ae96ff", trim: "#2b2f55", flap: 3.2, bob: 0.8, tilt: 0.24, lids: 1.1, brow: 0, wear: "glasses" },
  { fur: "#69a8ff", trim: "#f0564a", flap: 1.6, bob: 0.6, tilt: 0.1, lids: 0.5, brow: 0, wear: "phones" },
  { fur: "#ff7f69", trim: "#ffffff", flap: 4.6, bob: 0.7, tilt: 0.06, lids: 0.95, brow: 1, wear: "band" },
  { fur: "#ff9cc4", trim: "#ffffff", flap: 2.2, bob: 1.9, tilt: 0.16, lids: 1, brow: 0, wear: "flower" },
  { fur: "#58c49c", trim: "#6a4a3a", flap: 1.9, bob: 0.5, tilt: 0.05, lids: 0.78, brow: 0, wear: "moustache" },
];

const rgb = (c: string) => new Color().setStyle(c, NoColorSpace);
const mix = (a: string, b: string, t: number) => rgb(a).lerp(rgb(b), t);
const ramp = (c: string) => ({ value: [mix(c, "#2a1fa8", 0.42), rgb(c), mix(c, "#ffffff", 0.55)] });

const SHADE = /* glsl */ `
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

const LIGHT = new Vector3(-0.4, 0.72, 0.6).normalize();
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

// The world is sewn as well: hills are felt cushions with a seam, clouds are cotton, and the sun and moon are stuffed.
// Each is a ball or a cushion worked out per pixel, lit from the same side as the rays.
type Three = [string, string, string];
const day: Record<"sky" | "back" | "mid" | "cloud" | "orb", Three> = {
  sky: ["#b5d4fa", "#cfe2fb", "#f1f1f3"],
  back: ["#7f9dfb", "#a9c4fc", "#dbe8fd"],
  mid: ["#4a55f0", "#839cfb", "#c3d6fd"],
  cloud: ["#a9c8f5", "#f3f8ff", "#ffffff"],
  orb: ["#ffc04d", "#ffdf96", "#fff6dc"],
};
// the landing's night (hero/world.ts): the sky brightens towards the hills
const night: typeof day = {
  sky: ["#12183a", "#1f2a63", "#3a3fb4"],
  back: ["#17185c", "#2f2bb0", "#5a5fe6"],
  mid: ["#120f52", "#2a23c8", "#7f8dfb"],
  cloud: ["#262f72", "#434db0", "#7d88e6"],
  orb: ["#d9b871", "#ffecc0", "#ffffff"],
};
const SCENE = /* glsl */ `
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

export type Stage = {
  // the middle of each month, and the top of the near hill, in CSS pixels from the canvas's top left
  at: number[];
  ground: number;
  // half a ray's wingspan
  small: number;
  big: number;
};
type Colors = { dark: boolean; ground: string };
export type Rays = { set(o: { months: number; over: number }): void; resize(s: Stage, c: Colors): void; point(x: number, y: number, on: boolean): void; run(on: boolean): void; destroy(): void };

export function mount(canvas: HTMLCanvasElement, stage: Stage, colors: Colors, still: boolean, onLost: () => void): Rays {
  let s = stage;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 2000);
  camera.position.z = 1000;

  const world = colors.dark ? night : day;
  const cloth = (c: string[]) => ({ value: c.map(rgb) });
  const land = {
    size: { value: new Vector2() }, lean: { value: new Vector2() }, cell: { value: 2 }, crest: { value: 0 }, time: { value: 0 }, dark: { value: colors.dark ? 1 : 0 }, light: { value: LIGHT },
    sky: cloth(world.sky), back: cloth(world.back), mid: cloth(world.mid), cloud: cloth(world.cloud), orb: cloth(world.orb),
    near: { value: (colors.dark ? ["#6a70ee", "#2f2f9c"] : ["#e4edff", "#d3e2fb"]).map(rgb).concat(rgb(colors.ground)) },
  };
  const sheet = (order: number, body: string) => {
    const m = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: land, vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `${SHADE}${SCENE} void main() { vec2 p = gl_FragCoord.xy * cell; ${body} }` }),
    );
    m.frustumCulled = false;
    m.renderOrder = order;
    scene.add(m);
  };
  sheet(-1, /* glsl */ `
    float wide = step(700., size.x), far = min(1., size.x / 1440.);
    vec3 col = dots(sky, smoothstep(size.y * .94, crest + 40., p.y), 16.);
    if (dark > .5) {
      // stars, kept away from the words
      vec2 g = floor(p / 5.); float h = hash(g);
      if (h > .9965 && p.y > crest + 60. && abs(p.x / size.x - .5) > mix(.475, .27, wide) && length(fract(p / 5.) - .5) < .42) col = mix(col, vec3(1., .97, .88), .55 + .45 * sin(time * 1.6 + h * 9000.));
    }
    // the sun or the moon, with a glow
    vec2 o = vec2(size.x * mix(.84, .86, wide), crest + mix(150., 262., wide)) + lean * 5.;
    float r = mix(20., 40., wide), d;
    float halo = smoothstep(r * 4., r * .8, length(p - o));
    col = mix(col, orb[1], floor(halo * halo * 9. + bayer(gl_FragCoord.xy)) / 9. * .3);
    float s = ball(p, o, vec2(r), d);
    if (s >= 0.) {
      if (dark > .5 && min(length(p - o - r * vec2(-.3, .25)) - r * .2, length(p - o - r * vec2(.32, -.2)) - r * .27) < 0.) s -= .2;
      col = dots(orb, s, 8.);
    }
    if (wide > .5) {
      cotton(col, p, vec2(size.x * .13 + sin(time * .09) * 22., crest + 205.) + lean * 9., 1.);
      cotton(col, p, vec2(size.x * .9 + sin(time * .07 + 2.) * 22., crest + 165.) + lean * 13., .82);
    }
    vec2 u = vec2(size.x, 1.);
    hill(col, back, p, vec2(.1, crest - 50.) * u + lean * 4., vec2(.27 * size.x + 60., 175. * mix(.75, 1., far)));
    hill(col, back, p, vec2(.62, crest - 90.) * u + lean * 4., vec2(.24 * size.x + 60., 150.));
    hill(col, back, p, vec2(.95, crest - 40.) * u + lean * 4., vec2(.2 * size.x + 60., 170. * mix(.75, 1., far)));
    hill(col, mid, p, vec2(.33, crest - 80.) * u + lean * 8., vec2(.27 * size.x + 40., 138.));
    hill(col, mid, p, vec2(-.02, crest - 70.) * u + lean * 8., vec2(.2 * size.x + 40., 128.));
    hill(col, mid, p, vec2(.8, crest - 80.) * u + lean * 8., vec2(.3 * size.x + 40., 150.));
    gl_FragColor = vec4(col, 1.);`);
  // the hill in front of the ones asleep; it ends in the ground the plans stand on
  sheet(9, /* glsl */ `
    float c = p.x / size.x - .5, h = crest - c * c * min(size.x * .11, 150.) - p.y;
    if (h < 0.) discard;
    float s = h / (crest * .8) + pile(p) * .6 * smoothstep(crest * .7, 0., h);
    if (abs(h - 11.) < 1.3 && fract(p.x / 15.) > .42) s = -1.;
    vec3 seam = dark > .5 ? cloud[2] : back[1];
    gl_FragColor = vec4(h > crest * .8 ? near[2] : s < -.5 ? seam : dots(near, s, 14.), 1.);`);

  const pillow = plush();
  const horn = new CapsuleGeometry(0.075, 0.16, 4, 10);
  const tail = new TubeGeometry(new CatmullRomCurve3([[0, 0, 0], [0.05, -0.3, -0.05], [-0.06, -0.6, 0], [0.08, -0.92, 0.04]].map((p) => new Vector3(...(p as [number, number, number])))), 20, 0.034, 8);
  const cast = rays.map((ray, i) => {
    const root = new Group();
    const face: Face = { flap: { value: 0 }, open: { value: 0 }, brow: { value: ray.brow }, smile: { value: 1 }, look: { value: new Vector2() } };
    const fur = felt(ray.fur);
    root.add(new Mesh(pillow, hide(ray.fur, ray.wear === "band", face)));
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
    scene.add(root);
    // awake, picked and peek ease between 0 and 1; roll is the somersault of being picked
    return { ...ray, i, root, face, tail: t, awake: 0, picked: 0, peek: 0, roll: 0, blink: 1 + i * 0.7 };
  });

  let want = { months: 3, over: 0 };
  let first = true;
  const hand = new Vector2();
  let present = false;
  let clock = 2;

  function tick(dt: number, jump = false) {
    clock += dt;
    land.time.value = clock;
    // the hills and clouds lean a little against the pointer, the near ones more
    const side = present && !still ? new Vector2(0.5 - hand.x / land.size.value.x, 0.5 - hand.y / land.size.value.y) : new Vector2();
    land.lean.value.lerp(side, Math.min(1, dt * 3));
    const ease = (from: number, to: number, speed: number) => (jump ? to : from + (to - from) * Math.min(1, dt * speed));
    for (const c of cast) {
      const n = c.i + 1;
      c.awake = ease(c.awake, n <= want.months ? 1 : 0, 5 - c.i * 0.3);
      c.picked = ease(c.picked, n === want.months ? 1 : 0, 6);
      c.peek = ease(c.peek, n === want.over && n > want.months ? 1 : 0, 9);
      c.roll = ease(c.roll, 0, 3.4);

      const size = s.small + (s.big - s.small) * c.picked;
      const wide = s.big * 1.3 + 4;
      const x = s.at[c.i] + (Math.max(wide, Math.min(land.size.value.x - wide, s.at[c.i])) - s.at[c.i]) * c.picked;
      const off = x / land.size.value.x - 0.5;
      const ground = land.crest.value - off * off * Math.min(land.size.value.x * 0.11, 150);
      const bob = Math.sin(clock * (1 + c.flap * 0.14) + c.i * 1.3) * c.bob * 0.07 * size;
      const asleep = ground - size * (0.02 - c.peek * 0.3) + Math.sin(clock * 1.4 + c.i) * size * 0.02;
      const afloat = ground + size * (1.12 + 0.2 * Math.sin(c.i * 2.4 + 1) + c.picked * 0.42) + bob;
      c.root.position.set(x, asleep + (afloat - asleep) * c.awake, c.picked > 0.5 ? 300 : c.i * 8);
      c.root.scale.setScalar(size);

      // eyes and body follow the pointer, or wander
      const [dx, dy] = present ? [hand.x - x, hand.y - c.root.position.y] : [Math.sin(clock * 0.6 + c.i * 2) * 60, Math.cos(clock * 0.45 + c.i) * 40];
      const far = Math.max(90, Math.hypot(dx, dy));
      const look = c.face.look.value;
      look.set(ease(look.x, (dx / far) * c.awake, 7), ease(look.y, (dy / far) * c.awake, 7));
      c.root.rotation.set(-look.y * 0.22, look.x * 0.4 + c.roll * Math.PI * 2, Math.sin(clock * 1.1 + c.i * 1.9) * c.tilt * c.awake);

      c.blink -= dt;
      if (c.blink < -0.13) c.blink = 2 + ((c.i * 1.7 + clock) % 3);
      const awake = Math.max(c.awake, c.peek);
      c.face.open.value = awake < 0.5 || (c.blink < 0 && !still) ? 0 : c.lids;
      c.face.flap.value = Math.sin(clock * c.flap + c.i) * (0.42 + c.picked * 0.18) * c.awake - 0.75 * (1 - c.awake);
      c.tail.rotation.z = Math.sin(clock * (0.8 + c.flap * 0.2) + c.i) * 0.32;
    }
  }
  const draw = () => renderer.render(scene, camera);

  const place = (next: Stage, c: Colors) => {
    s = next;
    const host = canvas.parentElement!;
    // at most 1.5 CSS pixels a cell, and always whole device pixels, so every cell is the same size on screen
    const cell = Math.max(1, Math.floor(devicePixelRatio * 1.5)) / devicePixelRatio;
    const [cols, rows] = [host.clientWidth, host.clientHeight].map((n) => Math.ceil(n / cell));
    if (!cols || !rows) return;
    Object.assign(canvas.style, { width: `${cols * cell}px`, height: `${rows * cell}px` });
    renderer.setSize(cols, rows, false);
    land.cell.value = cell;
    land.size.value.set(cols * cell, rows * cell);
    land.crest.value = rows * cell - s.ground;
    Object.assign(camera, { right: cols * cell, top: rows * cell });
    camera.updateProjectionMatrix();
    land.near.value[2] = rgb(c.ground);
  };

  let [frame, last] = [0, 0];
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    tick(Math.min(0.04, (now - last) / 1000 || 0.016));
    last = now;
    draw();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  place(stage, colors);
  return {
    set(o) {
      if (!first && o.months !== want.months) cast[o.months - 1].roll = 1;
      want = o;
      if (first || still) {
        tick(0, true);
        draw();
      }
      first = false;
    },
    resize(next, c) {
      place(next, c);
      tick(0, still);
      draw();
    },
    point(x, y, on) {
      present = on;
      hand.set(x, land.size.value.y - y);
    },
    run(on) {
      cancelAnimationFrame(frame);
      last = 0;
      if (on && !still) frame = requestAnimationFrame(loop);
    },
    destroy() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onLost);
      scene.traverse((m: Object3D) => {
        if (!(m instanceof Mesh)) return;
        m.geometry.dispose();
        (m.material as ShaderMaterial).dispose();
      });
      renderer.dispose();
    },
  };
}
