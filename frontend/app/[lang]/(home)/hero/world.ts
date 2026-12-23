import {
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  NearestFilter,
  NoColorSpace,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

// The dithered world behind the hero and the close (docs/design/SYSTEM.md). It's a real 3D scene drawn very
// small: each cell stores which colour ramp it belongs to and how lit it is, then a second pass picks one of the
// ramp's three colours with a Bayer matrix, so only palette colours ever reach the screen. The canvas is then scaled
// up with square pixels (hero/world.tsx).
//
// Resumes live here. They watch the pointer, hop when it's over them, and fold into a paper plane when clicked; a
// click on the sky throws a plane from there. Nothing in it carries information: it's aria-hidden.

const ids = { sky: 0, hills: 1, paper: 2, ink: 3, rayume: 4, nubank: 5, ifood: 6, stripe: 7, vtex: 8, cloud: 9, sun: 10, line: 11, blush: 12 } as const;
type Id = keyof typeof ids;
export type Cast = "rayume" | "nubank" | "ifood" | "stripe" | "vtex";

// each ramp from shadow to light
type Ramp = [string, string, string];
const brands = {
  rayume: ["#180bea", "#4338f5", "#9a94ff"],
  nubank: ["#5f0a9c", "#820ad1", "#c07bf0"],
  ifood: ["#b3101f", "#ea1d2c", "#ff8a90"],
  stripe: ["#3f37c9", "#635bff", "#aaa6ff"],
  vtex: ["#bb0d49", "#f71963", "#ff8db4"],
} satisfies Record<Cast, Ramp>;
const day: Record<Id, Ramp> = {
  ...brands,
  sky: ["#b5d4fa", "#d3e5fb", "#f4f0ea"],
  hills: ["#5f7df2", "#8fabfa", "#cfe0fb"],
  paper: ["#a9bdf0", "#ffffff", "#ffffff"],
  ink: ["#161b22", "#161b22", "#3a4250"],
  cloud: ["#9cc3f7", "#ffffff", "#ffffff"],
  sun: ["#ffd98a", "#ffeab8", "#fff8e2"],
  line: ["#c3cbdb", "#c3cbdb", "#c3cbdb"],
  blush: ["#ffa9b8", "#ffa9b8", "#ffa9b8"],
};
const night: Record<Id, Ramp> = {
  ...day,
  sky: ["#12183a", "#1f2a63", "#3a3fb4"],
  hills: ["#0d1030", "#2a23c8", "#7f8dfb"],
  paper: ["#7f8fd6", "#eef1ff", "#ffffff"],
  cloud: ["#262f72", "#3a44a0", "#5b66cc"],
  sun: ["#ffe6ad", "#fff3d2", "#ffffff"],
};

const SHADE = /* glsl */ `
  float b2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
  float b4(vec2 a) { return b2(.5 * a) * .25 + b2(a); }
  float bayer(vec2 a) { return b4(.5 * a) * .25 + b2(a) + 1. / 128.; }`;

// writes (ramp, light): the first pass
const LIGHT = new Vector3(-0.45, 0.75, 0.55).normalize();
const vertex = /* glsl */ `
  varying vec3 vN; varying vec3 vP; varying vec3 vW; varying vec2 vUv;
  void main() {
    vec4 p = vec4(position, 1.); vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    vUv = uv; vN = normalize(normalMatrix * n); vW = (modelMatrix * p).xyz;
    vec4 v = modelViewMatrix * p; vP = v.xyz;
    gl_Position = projectionMatrix * v;
  }`;
function matter(id: Id, lo: number, hi: number, extra: { flat?: boolean; map?: CanvasTexture; ground?: { value: Vector3[] } } = {}) {
  return new ShaderMaterial({
    side: DoubleSide,
    defines: { ...(extra.flat && { FLAT: 1 }), ...(extra.map && { MAP: 1 }), ...(extra.ground && { GROUND: extra.ground.value.length }) },
    uniforms: { id: { value: ids[id] }, lo: { value: lo }, hi: { value: hi }, light: { value: LIGHT }, map: { value: extra.map ?? null }, feet: extra.ground ?? { value: [] } },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vW; varying vec2 vUv;
      uniform float id, lo, hi; uniform vec3 light; uniform sampler2D map;
      #ifdef GROUND
        uniform vec3 feet[GROUND];
      #endif
      void main() {
        #ifdef FLAT
          vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
        #else
          vec3 n = normalize(vN);
        #endif
        float s = mix(lo, hi, .5 + .5 * dot(n, light)); float i = id;
        #ifdef MAP
          vec4 m = texture2D(map, vUv); i = floor(m.r * 255. / 8. + .5); s = m.g;
        #endif
        #ifdef GROUND
          // paler with distance, and a soft shadow under everyone's feet
          s += smoothstep(3., -10., vW.z) * .62;
          for (int k = 0; k < GROUND; k++) s -= feet[k].z * .5 * smoothstep(.85, .1, length((vW.xz - feet[k].xy) * vec2(1., 1.5)));
        #endif
        gl_FragColor = vec4(i * 8. / 255., clamp(s, 0., .998), 0., 1.);
      }`,
  });
}

// the front of a resume, painted texel by texel so no edge is ever a blend of two ramps
const [TW, TH] = [104, 136];
function face(brand: Cast, lines: number[]) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [TW, TH];
  const g = c.getContext("2d")!;
  const box = (id: Id, shade: number, x: number, y: number, w: number, h: number) => {
    g.fillStyle = `rgb(${ids[id] * 8} ${Math.round(shade * 255)} 0)`;
    g.fillRect(x, y, w, h);
  };
  box("paper", 0.75, 0, 0, TW, TH);
  // the header, its colour thinning downwards, with the name on it
  for (let y = 0; y < 34; y++) box(brand, 0.42 + (y / 34) * 0.5, 0, y, TW, 1);
  box("paper", 0.75, 26, 14, 52, 7);
  // a smile and two cheeks
  for (let x = -9; x <= 9; x++) box("ink", 0, 52 + x, 73 + Math.round(5 * (1 - (x / 9) ** 2)), 1, 4);
  for (const x of [17, 77]) {
    box("blush", 0.5, x, 70, 10, 6);
    box("blush", 0.5, x + 2, 68, 6, 10);
  }
  lines.forEach((w, i) => {
    box(brand, 0.5, 18, 94 + i * 11, 5, 5);
    box("line", 0.5, 28, 94 + i * 11, w, 5);
  });
  const t = new CanvasTexture(c);
  t.colorSpace = NoColorSpace;
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  return t;
}

const [W, H, R] = [1, 1.3, 0.24]; // a resume: width, height, corner
const LEG = 0.26;
function rounded(w: number, h: number, r: number) {
  const s = new Shape();
  s.moveTo(-w / 2 + r, 0).lineTo(w / 2 - r, 0).absarc(w / 2 - r, r, r, -Math.PI / 2, 0, false);
  s.lineTo(w / 2, h - r).absarc(w / 2 - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w / 2 + r, h).absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w / 2, r).absarc(-w / 2 + r, r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// a paper plane, nose along +x
function planeGeometry() {
  const g = new BufferGeometry();
  const [nose, l, r, keel, il, ir] = [[0.62, 0, 0], [-0.5, 0.1, -0.44], [-0.5, 0.1, 0.44], [-0.42, -0.24, 0], [-0.46, 0.06, -0.08], [-0.46, 0.06, 0.08]];
  g.setAttribute("position", new Float32BufferAttribute([nose, l, il, nose, ir, r, nose, il, keel, nose, keel, ir].flat(), 3));
  g.computeVertexNormals();
  return g;
}

const ground = (x: number, z: number) => 0.2 * Math.sin(0.75 * x + 0.5 * z) + 0.16 * Math.sin(0.43 * x - 0.8 * z + 1.4) + Math.max(0, -z - 3) * 0.05 * (1.6 + Math.sin(0.55 * x + 2));

export type WorldOptions = {
  night: boolean;
  // who stands where: x from -1 (left edge) to 1, z towards the viewer
  cast: { who: Cast; x: number; z: number }[];
  // how tall a resume is, in CSS pixels, and how far down the canvas the ground sits (0 to 1)
  tall: number;
  floor: number;
  cell: number;
  // melt the bottom edge into whatever is behind the canvas
  melt: boolean;
  still: boolean;
};
export type World = { resize(o?: Partial<WorldOptions>): void; point(x: number, y: number, on: boolean): boolean; click(x: number, y: number): void; run(on: boolean): void; destroy(): void };

const DIST = 14;

export function mount(canvas: HTMLCanvasElement, options: WorldOptions, onLost: () => void): World {
  let o = options;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.5, 60);
  const target = new WebGLRenderTarget(1, 1, { minFilter: NearestFilter, magFilter: NearestFilter });
  target.texture.colorSpace = NoColorSpace;

  // ---- the second pass
  const ramps = () => Object.keys(ids).flatMap((k) => (o.night ? night : day)[k as Id].map((hex) => new Color().setStyle(hex, NoColorSpace)));
  const post = new ShaderMaterial({
    uniforms: {
      cells: { value: target.texture },
      ramps: { value: ramps() },
      size: { value: new Vector2(1, 1) },
      at: { value: new Vector3() }, // the pointer, in cells, and how strong its swell is
      time: { value: 0 },
      night: { value: o.night ? 1 : 0 },
      melt: { value: o.melt ? 1 : 0 },
      cell: { value: o.cell },
    },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D cells; uniform vec3 ramps[${Object.keys(ids).length * 3}]; uniform vec2 size; uniform vec3 at; uniform float time, night, melt, cell;
      ${SHADE}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 c = floor(gl_FragCoord.xy); vec4 t = texelFetch(cells, ivec2(c), 0);
        int id = int(t.r * 255. / 8. + .5); float s = t.g, y = c.y / size.y, th = bayer(c);
        if (id == 0) {
          // the sky: flat at the top (the browser's bars continue it), paler towards the hills
          s = smoothstep(.98, .28, y) * .9;
          float d = distance(c, at.xy) * cell / 3.;
          s += (night > .5 ? .5 : -.42) * at.z * smoothstep(46., 0., d) * (.72 + .28 * sin(d * .42 - time * 5.));
          if (night > .5 && hash(floor(c * cell / 3.)) > .9972 && y > .35 && abs(c.x / size.x - .5) > .37) { s = .5 + .5 * sin(time * 1.4 + hash(floor(c * cell / 3.).yx) * 40.); id = ${ids.sun}; }
        } else if (id == ${ids.hills}) s -= .3 * at.z * smoothstep(34., 0., distance(c, at.xy) * cell / 3.);
        if (id == ${ids.hills} || id == ${ids.cloud}) s += (hash(floor(c * cell / 3.)) - .5) * .07;
        s = clamp(s, 0., .998) * 12.;
        s = (floor(s) + step(th, fract(s))) / 6.;
        vec3 col = s < 1. ? mix(ramps[id * 3], ramps[id * 3 + 1], s) : mix(ramps[id * 3 + 1], ramps[id * 3 + 2], s - 1.);
        if (melt > .5 && smoothstep(0., .13, y) < th) discard;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const screen = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  screen.add(quad);
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- the land
  const feet = { value: o.cast.map(() => new Vector3(0, 0, 0)) };
  const land = new PlaneGeometry(44, 16, 110, 46).rotateX(-Math.PI / 2).translate(0, 0, -2);
  const pos = land.getAttribute("position");
  for (let i = 0; i < pos.count; i++) pos.setY(i, ground(pos.getX(i), pos.getZ(i)));
  land.computeVertexNormals();
  scene.add(new Mesh(land, matter("hills", -0.75, 0.52, { ground: feet })));

  // flowers, scattered but the same every visit
  const rand = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(1219);
  const ball = new IcosahedronGeometry(1, 1);
  const flowers = new InstancedMesh(ball, matter("paper", 0.5, 0.9), 90);
  const spot = new Object3D();
  for (let i = 0; i < 90; i++) {
    const [x, z] = [(rand() - 0.5) * 22, 3.4 - rand() * 11];
    spot.position.set(x, ground(x, z) + 0.06, z);
    spot.scale.setScalar(0.028 + rand() * 0.03);
    spot.updateMatrix();
    flowers.setMatrixAt(i, spot.matrix);
  }
  flowers.frustumCulled = false;
  scene.add(flowers);

  const sun = new Mesh(new IcosahedronGeometry(1, 4), matter("sun", 0.1, 1));
  scene.add(sun);

  const puff = new IcosahedronGeometry(1, 3);
  const cloudy = matter("cloud", -0.25, 1.15);
  const clouds = [
    { x: -0.92, y: 0.52, s: 1, z: -5 },
    { x: 0.98, y: 0.6, s: 1.15, z: -6 },
    { x: -0.55, y: 0.95, s: 0.6, z: -9 },
    { x: 0.6, y: 0.16, s: 0.62, z: -9 },
    { x: -0.42, y: 0.1, s: 0.5, z: -9.5 },
  ].map((c, k) => {
    const g = new Group();
    for (const [x, y, r] of [[-1.15, 0, 0.5], [-0.5, 0.26, 0.72], [0.3, 0.42, 0.85], [1, 0.08, 0.6], [0.1, -0.08, 0.6], [1.5, -0.08, 0.36]]) {
      const m = new Mesh(puff, cloudy);
      m.position.set(k % 2 ? -x : x, y, 0);
      m.scale.set(r, r * 0.86, r * 0.6);
      g.add(m);
    }
    scene.add(g);
    return { ...c, g, push: new Vector2(), drift: rand() * 6 };
  });

  // ---- the resumes
  const body = new ExtrudeGeometry(rounded(W, H, R), { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.05);
  const front = new ShapeGeometry(rounded(W, H, R), 12).translate(0, 0, 0.09);
  {
    const [p, uv] = [front.getAttribute("position"), front.getAttribute("uv")];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H);
  }
  const eye = new CircleGeometry(0.078, 14);
  const glint = new CircleGeometry(0.026, 8);
  const limb = new CapsuleGeometry(0.05, 0.26, 3, 8).translate(0, -0.13, 0);
  const [paperBody, inky, shiny] = [matter("paper", 0.05, 0.75), matter("ink", 0, 0.4), matter("paper", 0.7, 0.7)];
  const sheets = o.cast.map((who, i) => {
    const root = new Group(); // stands on the ground
    const sheet = new Group(); // squashes, leans and jumps
    const skin = face(who.who, [[56, 48, 60], [62, 52, 42], [48, 60, 54], [58, 44, 60], [52, 60, 46]][i % 5]);
    const page = new Mesh(front, matter("paper", 0, 1, { map: skin }));
    const hull = new Mesh(body, paperBody);
    hull.userData.i = i;
    const eyes = [-0.19, 0.19].map((x) => {
      const e = new Group();
      e.add(new Mesh(eye, inky));
      const g = new Mesh(glint, shiny);
      g.position.set(0.026, 0.034, 0.006);
      e.add(g);
      e.position.set(x, 0.74, 0.1);
      sheet.add(e);
      return e;
    });
    const arms = [-1, 1].map((side) => {
      const a = new Mesh(limb, inky);
      a.position.set(side * 0.53, 0.56, 0);
      sheet.add(a);
      return a;
    });
    const legs = [-0.2, 0.2].map((x) => {
      const l = new Mesh(limb, inky);
      l.position.set(x, 0.04, 0);
      sheet.add(l);
      return l;
    });
    sheet.add(hull, page);
    root.add(sheet);
    scene.add(root);
    return { ...who, root, sheet, hull, skin, page, eyes, arms, legs, y: 0, vy: 0, squash: 0, sv: 0, spin: 0, wave: 0, hover: false, fold: false, away: 0, blink: 1 + rand() * 4, next: 2.5 + i * 1.7 + rand() * 3, beat: rand() * 6, look: new Vector2() };
  });
  type Sheet = (typeof sheets)[number];

  // ---- the planes and the dashes they leave
  const wing = planeGeometry();
  const folded = matter(o.night ? "cloud" : "paper", -0.35, 0.8, { flat: true });
  const planes: { m: Mesh; a: number; dir: number; age: number; speed: number; dash: number; loop: number }[] = [];
  const DASHES = 120;
  const dashes = new InstancedMesh(ball, matter(o.night ? "cloud" : "rayume", 0.4, 0.6), DASHES);
  dashes.frustumCulled = false;
  scene.add(dashes);
  const trail = Array.from({ length: DASHES }, () => ({ p: new Vector3(), life: 0 }));
  let lastDash = 0;
  function throwPlane(from: Vector3, dir = from.x > half.x * 0.35 ? -1 : 1, size = 0.8) {
    if (planes.length > 14) return;
    const m = new Mesh(wing, folded);
    m.position.copy(from);
    m.scale.set(size, size * dir, size);
    scene.add(m);
    planes.push({ m, a: dir > 0 ? 0.7 : Math.PI - 0.7, dir, age: 0, speed: 4.4 + rand(), dash: 0, loop: 0.55 + rand() * 0.5 });
  }

  // ---- measuring
  const half = new Vector2(1, 1); // half the view at z = 0, in world units
  const reach = (z: number) => (DIST - z) / DIST; // how much wider the view is at depth z
  const place = () => {
    // measured on the parent, then rounded up to whole cells, so every cell is the same size on screen
    const [cols, rows] = [canvas.parentElement!.clientWidth, canvas.parentElement!.clientHeight].map((n) => Math.ceil(n / o.cell));
    if (!cols || !rows) return;
    const [w, h] = [cols * o.cell, rows * o.cell];
    Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
    renderer.setSize(cols, rows, false);
    target.setSize(cols, rows);
    post.uniforms.size.value.set(cols, rows);
    const unit = o.tall / (H + LEG);
    half.set(w / unit / 2, h / unit / 2);
    camera.fov = (Math.atan(half.y / DIST) * 360) / Math.PI;
    camera.aspect = w / h;
    camera.position.set(0, half.y * (o.floor * 2 - 1), DIST);
    camera.updateProjectionMatrix();
    for (const [i, s] of sheets.entries()) {
      const x = s.x * half.x * reach(s.z);
      s.root.position.set(x, ground(x, s.z) + LEG, s.z);
      s.root.rotation.y = -s.x * 0.28;
      feet.value[i].set(x, s.z, 1);
    }
    for (const c of clouds) {
      c.g.scale.setScalar(c.s * Math.min(1.25, 0.55 + half.x * 0.1));
      c.g.position.set(c.x * half.x * reach(c.z), camera.position.y + c.y * half.y * reach(c.z) * 0.8, c.z);
    }
    const wide = half.x > half.y;
    // at night the words are light, so nothing bright or busy sits behind them: no moon on phones, clouds at the edges
    sun.visible = wide || !o.night;
    clouds.forEach((c, i) => (c.g.visible = !o.night || i < 2));
    sun.position.set((wide ? (o.night ? 0.86 : 0.72) : 0.62) * half.x * reach(-11), camera.position.y + (wide ? 0.56 : 0.66) * half.y * reach(-11), -11);
    sun.scale.setScalar(wide && !o.night ? 1.15 : 0.8);
  };

  // ---- the pointer
  const ray = new Raycaster();
  const mouse = new Vector2(0, 0.2);
  const hand = new Vector3(0, 0, 0); // the pointer at z = 0
  let present = false;
  const aim = (x: number, y: number) => {
    mouse.set((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2);
    hand.set(mouse.x * half.x, camera.position.y + mouse.y * half.y, 0);
  };
  const under = (): Sheet | undefined => {
    camera.updateMatrixWorld();
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(sheets.filter((s) => !s.away).map((s) => s.hull), false)[0];
    return hit && sheets[hit.object.userData.i];
  };
  const hop = (s: Sheet, v = 3.4) => {
    if (s.y > 0 || s.away) return;
    s.vy = v;
    s.sv += 3;
    s.wave = 1;
  };

  // ---- time
  let [clock, ambient] = [0, 3];
  const swell = post.uniforms.at.value as Vector3;
  function tick(dt: number) {
    clock += dt;
    post.uniforms.time.value = clock;
    const [cx, cy] = [((mouse.x + 1) / 2) * post.uniforms.size.value.x, ((mouse.y + 1) / 2) * post.uniforms.size.value.y];
    if (swell.z < 0.02) swell.set(cx, cy, swell.z);
    swell.x += (cx - swell.x) * Math.min(1, dt * 9);
    swell.y += (cy - swell.y) * Math.min(1, dt * 9);
    swell.z += ((present ? 1 : 0) - swell.z) * Math.min(1, dt * 5);

    for (const s of sheets) {
      if (s.away > 0) {
        s.away -= dt;
        if (s.away <= 0) {
          // a fresh copy drops in from the sky
          Object.assign(s, { away: 0, y: half.y * 2.1, vy: 0, wave: 2, spin: 0 });
          s.root.visible = true;
        }
        continue;
      }
      if (s.y > 0 || s.vy > 0) {
        s.vy -= 11 * dt;
        s.y += s.vy * dt;
        if (s.fold) s.spin += dt * 13;
        if (s.fold && s.vy < 0.4) {
          s.fold = false;
          s.root.visible = false;
          s.away = 1.9;
          throwPlane(new Vector3(s.root.position.x, s.root.position.y + s.y + 0.6, s.z), undefined, 0.95);
          continue;
        }
        if (s.y <= 0) {
          s.sv = Math.max(-9, s.vy * 0.9);
          [s.y, s.vy] = [0, s.vy < -6 ? -s.vy * 0.28 : 0];
        }
      }
      s.next -= dt;
      if (s.next < 0) [s.next] = [5 + rand() * 7, hop(s, 2.6)];
      if (s.hover) s.wave = Math.max(s.wave, 0.6);
      s.wave = Math.max(0, s.wave - dt);
      s.sv += (-150 * s.squash - 11 * s.sv) * dt;
      s.squash = Math.max(-0.32, Math.min(0.3, s.squash + s.sv * dt));
      const breath = Math.sin(clock * 2.2 + s.beat) * 0.012;
      const tallness = 1 + s.squash + breath;
      s.sheet.scale.set(1 / Math.sqrt(tallness), tallness, 1);
      s.sheet.position.y = s.y;
      s.sheet.rotation.z = Math.sin(clock * 1.3 + s.beat) * 0.035;

      // eyes and body turn to the pointer, or drift when there isn't one
      const [px, py] = present ? [hand.x - s.root.position.x, hand.y - s.root.position.y - s.y - 0.7] : [Math.sin(clock * 0.5 + s.beat) * 3, 0.6 + Math.cos(clock * 0.37 + s.beat)];
      const far = Math.max(1.4, Math.hypot(px, py));
      s.look.x += (px / far - s.look.x) * Math.min(1, dt * 9);
      s.look.y += (py / far - s.look.y) * Math.min(1, dt * 9);
      s.sheet.rotation.y = s.spin + s.look.x * 0.42;
      s.sheet.rotation.x = -s.look.y * 0.12;
      s.blink -= dt;
      if (s.blink < -0.13) s.blink = 2 + rand() * 4;
      s.eyes.forEach((e, i) => {
        e.position.set((i ? 0.19 : -0.19) + s.look.x * 0.065, 0.74 + s.look.y * 0.055, 0.1);
        e.scale.set(1, s.blink < 0 ? 0.12 : 1.28, 1);
      });
      const up = Math.min(1, s.wave * 2.4);
      s.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.45 + up * (2 + Math.sin(clock * 15 + i) * 0.28))));
      s.legs.forEach((l, i) => (l.rotation.z = s.y > 0 ? (i ? 1 : -1) * 0.5 : 0));
    }
    sheets.forEach((s, i) => (feet.value[i].z = s.away ? 0 : Math.max(0.15, 1 - s.y * 0.5)));

    for (const c of clouds) {
      const x = c.x * half.x * reach(c.z) + Math.sin(clock * 0.07 + c.drift) * 0.9;
      // clouds slide out of the pointer's way
      const [dx, dy] = [x - hand.x * reach(c.z), c.g.position.y - (camera.position.y + mouse.y * half.y * reach(c.z))];
      const near = present ? Math.max(0, 1 - Math.hypot(dx, dy) / 3.4) : 0;
      c.push.x += (Math.sign(dx || 1) * near * 1.5 - c.push.x) * Math.min(1, dt * 3);
      c.g.position.x = x + c.push.x;
    }

    ambient -= dt;
    if (ambient < 0) {
      ambient = 6 + rand() * 5;
      const dir = rand() > 0.5 ? 1 : -1;
      throwPlane(new Vector3(-dir * half.x * 1.25, camera.position.y - half.y * (0.15 + rand() * 0.25), -2), dir, 0.62);
    }
    for (let i = planes.length - 1; i >= 0; i--) {
      const p = planes[i];
      p.age += dt;
      const looping = p.age > p.loop && p.age < p.loop + 1;
      p.a += p.dir * (looping ? Math.PI * 2 : Math.sin(p.age * 2.4) * 0.5 - 0.12) * dt;
      p.m.position.x += Math.cos(p.a) * p.speed * dt;
      p.m.position.y += Math.sin(p.a) * p.speed * dt;
      p.m.rotation.set(0.75, 0, p.a);
      p.dash -= dt;
      if (p.dash < 0) {
        p.dash = 0.085;
        trail[lastDash].p.copy(p.m.position);
        trail[lastDash].life = 1;
        lastDash = (lastDash + 1) % DASHES;
      }
      if (p.age > 9 || Math.abs(p.m.position.x) > half.x * 1.4 + 1 || p.m.position.y > camera.position.y + half.y * 1.3) {
        scene.remove(p.m);
        planes.splice(i, 1);
      }
    }
    trail.forEach((d, i) => {
      d.life = Math.max(0, d.life - dt * 0.62);
      spot.position.copy(d.p);
      spot.scale.setScalar(0.034 * Math.min(1, d.life * 2));
      spot.updateMatrix();
      dashes.setMatrixAt(i, spot.matrix);
    });
    dashes.instanceMatrix.needsUpdate = true;
  }

  const draw = () => {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, flat);
  };
  let [frame, last] = [0, 0];
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    tick(Math.min(0.04, (now - last) / 1000 || 0.016));
    last = now;
    draw();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  place();
  tick(0.016);
  draw();
  return {
    resize(next) {
      if (next) o = { ...o, ...next };
      post.uniforms.ramps.value = ramps();
      post.uniforms.night.value = o.night ? 1 : 0;
      place();
      tick(0);
      draw();
    },
    // returns whether a resume is under the pointer
    point(x, y, on) {
      present = on;
      if (!on) return sheets.forEach((s) => (s.hover = false)), false;
      aim(x, y);
      const hit = under();
      for (const s of sheets) {
        if (s === hit && !s.hover) hop(s);
        s.hover = s === hit;
      }
      return !!hit;
    },
    click(x, y) {
      aim(x, y);
      const hit = under();
      if (!hit) return throwPlane(hand.clone());
      if (hit.fold) return;
      hit.fold = true;
      hit.y = Math.max(hit.y, 0.01);
      hit.vy = 5.2;
      hit.wave = 1;
    },
    run(on) {
      cancelAnimationFrame(frame);
      last = 0;
      if (on && !o.still) frame = requestAnimationFrame(loop);
    },
    destroy() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onLost);
      const drop = (m: Object3D) => {
        if (!(m instanceof Mesh)) return;
        m.geometry.dispose();
        (m.material as ShaderMaterial).dispose();
      };
      scene.traverse(drop);
      screen.traverse(drop);
      sheets.forEach((s) => s.skin.dispose());
      target.dispose();
      renderer.dispose();
    },
  };
}
